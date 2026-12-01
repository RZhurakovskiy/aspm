import axios from 'axios';
import { httpServer, httpServerBlob, httpServerMaitanence } from '@/api/httpClient';
import { BASE_LOCATION } from '@/config/appEnv';
import { createAndonDemoData, DEMO_DATA_VERSION, getDemoDate } from './andonDemoData';
import { administrationHandlers, dayOpen, initialStopDirectory } from './demoAdministration';
import { downtimeHandlers, getDowntimeContext } from './demoDowntime';
import { legacyArea, legacyDowntime, legacyLayout, legacyModel, legacyQuality, legacyShift, reportTotals } from './demoLegacyData';
import { DEMO_USER_ID, equalId, failure, find, nextId, success, toAxiosResponse } from './demoResponse';
import { qualityDirectory, workplaceHandlers } from './demoWorkplace';

const STORAGE_KEY = 'andon.demo.state';
function initial() {
  const result = structuredClone(createAndonDemoData(getDemoDate()));
  result.schedules = [{ id: 1, title: 'Две смены по 12 часов', items: [
    { id: 1, shift: 1, time_start: '08:00', time_end: '20:00', days_of_week: null },
    { id: 2, shift: 2, time_start: '20:00', time_end: '08:00', days_of_week: null },
  ], areas: result.workstations.map((station) => ({ id_area: station.id, area_title: station.title })),
  created_at: result.now, created_by: DEMO_USER_ID, updated_at: null, updated_by: null }];
  result.stopDirectory = initialStopDirectory(result);
  return result;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.version === DEMO_DATA_VERSION && saved.date === getDemoDate() && saved.schedules && saved.stopDirectory) return saved;
  } catch {
    // A blocked or invalid storage entry still allows an in-memory demo.
  }
  return initial();
}

let data = loadState();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Keep the current state for this tab when storage is unavailable.
  }
}

export function resetDemoData() {
  data = initial();
  persist();
}

const runsFor = (shifts) => data.modelRuns.filter((run) => shifts.some((shift) => shift.id === run.shiftId));
const areaShifts = (areaId) => data.shifts.filter((shift) => equalId(shift.workstationId, areaId));
const areaStations = (layoutId) => data.workstations.filter((station) => equalId(station.layoutId, layoutId));
const openShifts = (areaId) => areaShifts(areaId).filter((shift) => shift.status === 'open');
const modelRow = (run) => legacyModel(data, run, BASE_LOCATION);
const shiftRow = (shift) => legacyShift(data, shift);
const qualityRow = (event) => legacyQuality(data, event);
const stopRow = (event) => legacyDowntime(data, event, BASE_LOCATION);
const areaRow = (station) => legacyArea(data, station);
const layoutRow = (layout) => legacyLayout(data, layout);
const shiftId = (body) => body.id_shift ?? body.shift_id ?? body.id;
const areaId = (body) => body.id_area ?? body.area_id ?? body.point_id ?? body.prod_area_id ?? body.id;
const modelId = (body) => body.id_model ?? body.id_model_work ?? body.model_id ?? body.id;
const dayId = (date) => Number(date.replaceAll('-', ''));
const periodId = (area, period) => Number(area) * 100_000_000 + period;

function weekId(date) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
  const year = day.getUTCFullYear();
  const week = Math.ceil((((day - Date.UTC(year, 0, 1)) / 86_400_000) + 1) / 7);
  return year * 100 + week;
}

function aggregate(shifts) {
  const runs = runsFor(shifts);
  const totals = reportTotals(data, runs, shifts);
  return { ...totals, Seriya: totals, seriya: totals, Razvitie: {}, Vospolnenie: {}, SBS: {} };
}

function daysResponse(shifts) {
  return [...new Set(shifts.map((shift) => shift.date))].sort().reverse().map((date) => ({
    id: periodId(shifts[0].workstationId, dayId(date)), date: `${date}T00:00:00+03:00`,
    ...aggregate(shifts.filter((shift) => shift.date === date)),
  }));
}

function weeksResponse(body) {
  const shifts = areaShifts(areaId(body)).filter((shift) => !body.year || shift.date.startsWith(String(body.year)));
  const week = [...new Set(shifts.map((shift) => weekId(shift.date)))].sort((a, b) => b - a).map((id) => ({
    id: periodId(areaId(body), id), week: id % 100, year: Math.floor(id / 100),
    ...aggregate(shifts.filter((shift) => weekId(shift.date) === id)),
  }));
  return { week, day: {} };
}

function shiftDetails(shift) {
  const runs = runsFor([shift]);
  const totals = reportTotals(data, runs, [shift]);
  return {
    message: 'Успешно', shift_data: shiftRow(shift), result_refract: runs.map(modelRow),
    total_result_refract: [{ type: 'Серия', Series_Development: 'Серия', ...totals }],
    fin_table: [],
  };
}

function reportEvents(path, body) {
  const area = body.area_id ?? body.id_area;
  const shifts = data.shifts.filter((shift) => {
    if (area != null && !equalId(area, shift.workstationId)) return false;
    if (path.endsWith('_shift')) return equalId(shift.id, shiftId(body));
    const daily = path.endsWith('_day');
    const period = daily ? dayId(shift.date) : weekId(shift.date);
    const requested = body.id ?? (daily ? body.id_day : body.id_week);
    return equalId(periodId(shift.workstationId, period), requested) ||
      (area != null && equalId(period, requested));
  });
  const ids = new Set(runsFor(shifts).map((run) => run.id));
  if (path.includes('/get_down_time')) {
    const planned = path.includes('_plan_');
    const shiftIds = new Set(shifts.map((shift) => shift.id));
    return { dt: data.downtimeEvents.filter((event) =>
      shiftIds.has(getDowntimeContext(data, event).shift?.id) && (event.type === 'planned') === planned)
      .map(stopRow).map((row) => ({ ...row, data: row.date_shift })) };
  }
  const kind = path.includes('/get_scrap') ? 'scrap' : 'nrft';
  return { defects: data.qualityEvents.filter((event) => ids.has(event.runId) && event.kind === kind)
    .map(qualityRow).map((row) => ({
      ...row, data: row.date_shift, shift_n: row.shift, defect_1lvl_title: 'Дефекты качества',
      defect_1lvl_id: row.new_id_defect_1lvl, defect_2lvl_title: row.title,
      defect_2lvl_id: row.new_id_defect_2lvl,
    })) };
}

function reportSelection(body) {
  const start = body.date_start || body.time_start || body.date;
  const end = body.date_end || body.time_end || body.data_end;
  const layout = body.layout_id || body.depart_id;
  const area = body.area_id || body.id_area;
  const shifts = data.shifts.filter((shift) => (
    (!layout || layout === 'all' || equalId(shift.layoutId, layout)) &&
    (!area || area === 'all' || equalId(shift.workstationId, area)) &&
    (!start || shift.date >= String(start).slice(0, 10)) &&
    (!end || shift.date <= String(end).slice(0, 10))
  ));
  return runsFor(shifts).filter((run) => !body.article || equalId(find(data.vehicleModels, run.modelId).article, body.article));
}

function qualityReport(body) {
  const ids = new Set(reportSelection(body).map((run) => run.id));
  return data.qualityEvents.filter((event) => ids.has(event.runId)).map(qualityRow);
}

function qualityBatches(body) {
  const events = qualityReport(body);
  return reportSelection(body).map((run) => {
    const shift = find(data.shifts, run.shiftId);
    return {
      id: run.id, batch_id: run.id, line_title: find(data.layouts, shift.layoutId).title,
      area_title: find(data.workstations, shift.workstationId).title,
      time_start: run.start, time_end: run.end || data.now, defect_qty: run.input,
      defect: events.filter((event) => equalId(event.id_model_work, run.id))
        .map((event) => ({ defect_title: event.title, qty: event.quantity })),
    };
  });
}

function revisionJournal(body) {
  const days = new Map();
  const runs = reportSelection({ ...body, date_start: body.startDate, date_end: body.endDate });
  const showReviewed = body.flag_revision_check === 'ПЕРЕСМОТРЕНО';
  for (const run of runs) {
    const defects = data.qualityEvents.filter((event) => event.runId === run.id && event.kind === 'nrft' && Boolean(event.reviewed) === showReviewed);
    if (!defects.length) continue;
    const shift = find(data.shifts, run.shiftId);
    if (!days.has(shift.date)) days.set(shift.date, { date: shift.date, shift: [] });
    const day = days.get(shift.date);
    let row = day.shift.find((item) => equalId(item.id, shift.id));
    if (!row) {
      row = { ...shiftRow(shift), model: [] };
      day.shift.push(row);
    }
    const model = modelRow(run);
    row.model.push({ ...model, where: row.title_area, flag_manual: false, defects: defects.map(qualityRow) });
  }
  const ordered = [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
  const limit = Number(body.limit) || 10;
  const page = Number(body.page) || 1;
  return { dataModel: ordered.slice((page - 1) * limit, page * limit), count_page: Math.ceil(ordered.length / limit), page };
}

function stopsReport(body) {
  const ids = new Set(reportSelection(body).map((run) => run.id));
  return data.downtimeEvents.filter((event) => {
    if (event.runId != null) return ids.has(event.runId);
    const { shift, workstationId } = getDowntimeContext(data, event);
    const date = shift?.date ?? event.start.slice(0, 10);
    const start = body.date_start || body.time_start || body.date;
    const end = body.date_end || body.time_end || body.data_end;
    return !body.article && (!body.area_id || equalId(body.area_id, workstationId)) &&
      (!start || date >= String(start).slice(0, 10)) && (!end || date <= String(end).slice(0, 10));
  }).map(stopRow);
}

function logs(body) {
  const events = qualityReport(body).map((event) => ({ ...event, type: event.type_defect === 'scrap' ? 'Брак' : 'Доработка' }));
  const page = Number(body.page) || 1;
  const limit = Number(body.limit) || 20;
  return {
    data: events.slice((page - 1) * limit, page * limit),
    pagination: { total: events.length, page, limit, totalPages: Math.ceil(events.length / limit) },
    filters: { area_ids: data.workstations.map(areaRow), layout_ids: data.layouts.map(layoutRow) },
  };
}

async function saveLayout(body, editing = false) {
  const layout = editing ? find(data.layouts, body.id) : null;
  const title = String(body.title || '').trim();
  if (!title) return failure(400, 'Введите название лейаута.');
  if (editing && !layout) return failure(404, 'Лейаут не найден.');
  let image = body.image;
  if (body.file instanceof Blob) {
    const upload = await uploadLayoutImage(body);
    if (!upload.file) return upload;
    image = upload.file;
  }
  if (layout) {
    layout.title = title;
    if (typeof image === 'string') layout.image = image;
    persist();
    return { message: 'Layout успешно отредактирован', image: layoutRow(layout).image };
  } else {
    data.layouts.push({ id: nextId(data.layouts), title, image });
  }
  persist();
  return success('Лейаут сохранён');
}

function uploadLayoutImage(body) {
  if (!(body.file instanceof Blob) || !body.file.type.startsWith('image/')) return failure(400, 'Выберите изображение лейаута.');
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ file: reader.result });
    reader.onerror = () => resolve(failure(400, 'Не удалось прочитать изображение.'));
    reader.readAsDataURL(body.file);
  });
}

function savePositions(body) {
  const station = find(data.workstations, body.id ?? body.area_id);
  if (!station) return failure(404, 'Участок не найден.');
  station.x = Number(body.x_percent);
  station.y = Number(body.y_percent);
  persist();
  return success();
}

const auth = () => ({
  id: DEMO_USER_ID, role: 'администратор', fullname: 'Андрей Берестов', expiresIn: Date.now() + 86_400_000,
  interfaces_access: { flag_defects_admin: true }, missedReleases: 0,
});

const handlers = {
  ...administrationHandlers(() => data, persist),
  ...downtimeHandlers(() => data, persist, stopRow),
  ...workplaceHandlers(() => data, persist),
  '/auth/checkauth': auth,
  '/auth/login': auth,
  '/auth/login_guest': auth,
  '/auth/logout': () => success('Демосессия завершена'),
  '/auth/release_notes': () => [],
  '/auth/getappsusers': () => data.people.map((person) => ({ ...person, login: `demo${person.id}`, interfaces_access: {} })),
  '/sidebar': () => ({ data: [] }),
  '/v1/sidebar': () => ({ data: [] }),
  '/andon/getlayoutlist': () => data.layouts.map(layoutRow),
  '/andon/getlayoutbyid': (body) => {
    const layout = find(data.layouts, body.id);
    return layout ? layoutRow(layout) : failure(404, 'Лейаут не найден.');
  },
  '/andon/getcontrolpoinslist': (body) => {
    const layout = find(data.layouts, body.id);
    return layout ? [{ ...layoutRow(layout), areas: [areaStations(layout.id).map(areaRow)] }] : [];
  },
  '/andon/getcontrolpoinsbylayoutidwithcolor': (body) => areaStations(body.id).map(areaRow),
  '/andon/getcontrolpoinsbylayoutid': (body) => areaStations(body.id).map(areaRow),
  '/andon/getimagegroup': (body) => {
    const layout = find(data.layouts, body.id ?? body.parentLayoutId);
    return layout ? { title: layout.title, path: layoutRow(layout).image } : failure(404, 'Лейаут не найден.');
  },
  '/andon/getparent_layouts': () => data.layouts.map((layout) => ({ ...layoutRow(layout), path: layoutRow(layout).image })),
  '/andon/getchildren_layouts': (body) => data.layouts
    .filter((layout) => !body.parent_id || equalId(body.parent_id, layout.id)).map(layoutRow),
  '/andon/getchildren_areas': (body) => areaStations(body.parent_id).map((station) => ({
    ...areaRow(station), area_id: station.id, titleee: find(data.layouts, station.layoutId).title,
  })),
  '/andon/get_area_2_id_title': (body) => {
    const station = find(data.workstations, areaId(body));
    return station ? areaRow(station) : failure(404, 'Участок не найден.');
  },
  '/andon/updatenewlayout': (body) => saveLayout(body, true),
  '/andon/savenewlayout': saveLayout,
  '/andon/saveimagelayout': uploadLayoutImage,
  '/andon/updatecontrolpointposition': savePositions,
  '/andon/update_status_activity_area': () => success(),
  '/andon/maint_problem': () => ({ message: null }),
  '/andon/getdatadowntimes': (body) => stopsReport({ ...body, area_id: areaId(body) }).filter((item) => item.time_end),
  '/andon/getalltimersbypointidbydate': (body) => stopsReport({ ...body.date, area_id: body.id }),
  '/master_workplace/status_array_shift_batch': (body) => {
    const shifts = openShifts(areaId(body));
    return { status: !shifts.length, shift: shifts.map(shiftRow), is_snap_area: false };
  },
  '/master_workplace/getshift2area_week': weeksResponse,
  '/master_workplace/getshift2area_day': (body) => ({ day: daysResponse(areaShifts(areaId(body))
    .filter((shift) => !body.id_week || equalId(periodId(shift.workstationId, weekId(shift.date)), body.id_week))) }),
  '/master_workplace/getshift2area_shift': (body) => ({ shift: areaShifts(areaId(body))
    .filter((shift) => (!body.day || shift.date === String(body.day).slice(0, 10)) &&
      (!body.id_day || equalId(periodId(shift.workstationId, dayId(shift.date)), body.id_day)))
    .map((shift) => ({ ...shiftRow(shift), ...aggregate([shift]) })).reverse() }),
  '/master_workplace/getmodel2shift': (body) => {
    const shift = find(data.shifts, shiftId(body));
    return shift ? shiftDetails(shift) : failure(404, 'Смена не найдена.');
  },
  '/master_workplace/getmodel2shift_lite': (body) => data.modelRuns.filter((run) => equalId(run.shiftId, shiftId(body))).map(modelRow),
  '/master_workplace/getmodel2id': (body) => {
    const run = find(data.modelRuns, modelId(body));
    return run ? { model: modelRow(run) } : failure(404, 'Модель не найдена.');
  },
  '/master_workplace/send_email_work_group': () => failure(503, 'Отправка отчёта по почте недоступна в деморежиме'),
  '/master_workplace/calc_model_shift_day_week': () => success('Ok'),
  '/master_workplace/getsettingsformspeed': () => [],
  '/master_workplace/getarticlebudgetdefaults': () => ({ data: { yeld: 96, ku: 88, speed: 26 } }),
  '/master_workplace/get_previos_model_shift': () => ({ f_r: [], data_h: [] }),
  '/master_workplace/list_defects_area': (body) => ({ defects: qualityDirectory(data, areaId(body), 1) }),
  '/controllist/getworkers': () => data.people.map((person) => ({
    ...person, full_name: person.fullname, name: person.fullname.split(' ')[0],
    surname: person.fullname.split(' ')[1], title: person.fullname,
  })),
  '/controllist/getmaterialname2articlelike': (body) => data.vehicleModels
    .filter((model) => !body.article || model.article.toLowerCase().includes(String(body.article).toLowerCase()))
    .map((model) => ({ ...model, model: model.title, materialname: model.title, materialoldid: model.article,
      type_article: 'Серия', acceptable_marriage: 2, production_rate: 26 })),
  '/controllist/list_defects': (body) => ({ defects: qualityDirectory(data, areaId(body)), final_total: { nrft: 0, scrap: 0 } }),
  '/controllist/datafordefectstable': qualityBatches,
  '/controllist/gettopdefectbyarticle': qualityReport,
  '/controllist/reportchecklistsbyarea': (body) => data.workstations.map((station) => ({
    ...areaRow(station), ...reportTotals(data, reportSelection({ ...body, area_id: station.id })),
  })),
  '/controllist/getchartdefectsbyarticle': qualityReport,
  '/controllist/openchartbyareaui': qualityReport,
  '/controllist/getdefectsbychecklist': (body) => qualityReport(body).filter((event) => equalId(event.id, body.checklist_id)),
  '/defects/defects_1lvl_get': () => qualityDirectory(data, null, 1),
  '/defects/defects_2lvl_get': () => qualityDirectory(data),
  '/defects/defects_2lvl_get2id_1lvl': (body) => qualityDirectory(data)
    .filter((defect) => body.id1lvl == null || equalId(defect.id_1lvl, body.id1lvl)),
  '/defects/defects_get_area_2lvl': (body) => qualityDirectory(data, areaId(body))
    .filter((defect) => body.id_defects_1lvl == null || equalId(defect.id_1lvl, body.id_defects_1lvl)),
  '/documentation/get_file_instruction_name_search': () => ({ result: [] }),
  '/auto_downtime/get_interval_work_area': (body) => ({
    interval_dt: [], intervals: [], status: false,
    model_work: runsFor(openShifts(areaId(body))).filter((run) => run.status !== 'planned').map((run) => {
      const model = find(data.vehicleModels, run.modelId);
      return { id: run.id, model_name: model.title, article: model.article, time_start: run.start, time_end: run.end };
    }),
  }),
  '/get/maitanence/getworkersbyposition': () => [],
  '/post/maitanence/getequipmentsliststruct': () => [],
  '/sap_ep6/readarticlemodel': () => ({ list: data.vehicleModels.map((model) => ({ ...model, model: model.title })) }),
  '/setting/current_info': () => ({ project: { name: 'Андон', version: DEMO_DATA_VERSION, description: 'Демонстрационный стенд' },
    database: 'Демонстрационные данные', environment: { name: 'demo' } }),
  '/software': () => [],
  '/maitanence/get_sip_external': () => ({ data: [] }),
  '/andon_monitoring/logs_scrap_nrft': logs,
  '/revision_np_full/revision_np_ok_sum_get': () => ({ sum: 0, qty_ok_sum: 0 }),
  '/revision_np_full/revision_np_shift_defects': () => ({ data: [] }),
  '/revision_np/revision_np_get': revisionJournal,
  '/revision_np/revision_np_history_get': () => ({ history: null, tries: [] }),
};

function requestBody(raw) {
  if (raw instanceof FormData) return Object.fromEntries(raw.entries());
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) || {};
    } catch {
      return Object.fromEntries(new URLSearchParams(raw));
    }
  }
  return raw || {};
}

function resolveRequest(config) {
  const url = new URL(config.url.trim().replace(/^\//, ''), `${(config.baseURL || window.location.origin).replace(/\/$/, '')}/`);
  const path = url.pathname.replace(/^\/api(?:\/proxy\/maitanence)?/i, '').replace(/\/$/, '').toLowerCase();
  const body = { ...Object.fromEntries(url.searchParams), ...config.params, ...requestBody(config.data) };
  if (handlers[path]) return handlers[path](body);
  const dayOpenMatch = path.match(/^\/shift-schedule\/day-open\/([^/]+)$/);
  if (dayOpenMatch && config.method === 'get') return dayOpen(data, dayOpenMatch[1]);
  if (/^\/master_workplace\/get_(scrap|nrft|down_time(?:_plan)?)_(shift|day|week)$/.test(path)) return reportEvents(path, body);
  if (process.env.NODE_ENV === 'development') console.warn(`[Андон демо] ${config.method.toUpperCase()} ${path}`);
  return failure(501, `В деморежиме нет сценария для ${config.method.toUpperCase()} ${path}`);
}

async function demoAdapter(config) {
  return toAxiosResponse(await resolveRequest(config), config);
}

export function installDemoApi(Vue) {
  for (const client of [axios, httpServer, httpServerBlob, httpServerMaitanence]) client.defaults.adapter = demoAdapter;
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) data = loadState();
  });
  const listeners = new Set();
  Vue.mixin({
    created() {
      if (this.$options.sockets?.onmessage) listeners.add(this);
    },
    beforeDestroy() {
      listeners.delete(this);
    },
  });
  Vue.prototype.$socket = {
    readyState: WebSocket.OPEN,
    sendObj({ action, event, data: filter }) {
      if (action !== 'subscribe') return;
      const result = {
        customLayoutControlPoints: () => areaStations(filter.parentLayoutId).map(areaRow),
        controlPointConfirmations: () => [],
        controlPointAudit: () => ({ confirmations: [], total: 0 }),
      }[event];
      if (!result) return;
      queueMicrotask(() => {
        const message = { data: JSON.stringify({ event, filter, data: result() }) };
        for (const vm of listeners) vm.$options.sockets.onmessage.call(vm, message);
      });
    },
  };
}
