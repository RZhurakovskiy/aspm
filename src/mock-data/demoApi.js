import axios from 'axios';
import { httpServer, httpServerBlob, httpServerMaitanence } from '@/api/httpClient';
import { BASE_LOCATION } from '@/config/appEnv';
import { createAndonDemoData, DEMO_DATA_VERSION, getDemoDate } from './andonDemoData';
import { legacyArea, legacyDowntime, legacyLayout, legacyModel, legacyQuality, legacyShift, reportTotals } from './demoLegacyData';

const STORAGE_KEY = 'andon.demo.state';
function initial() {
  const result = structuredClone(createAndonDemoData(getDemoDate()));
  result.schedules = [{ id: 1, title: 'Две смены по 12 часов', items: [
    { id: 1, shift: 1, time_start: '08:00', time_end: '20:00', days_of_week: null },
    { id: 2, shift: 2, time_start: '20:00', time_end: '08:00', days_of_week: null },
  ], areas: result.workstations.map((station) => ({ id_area: station.id, area_title: station.title })) }];
  result.stopDirectory = result.downtimeTypes.map((type, index) => ({
    id: index + 1, code: `DEMO-${index + 1}`, title: type.title, classification_downtime: type.mgcType,
    sound_delay_minutes: 0, melody: null, call_duty: false, id_duty_sip_external: null, points: [],
  }));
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

const equalId = (left, right) => String(left) === String(right);
const find = (items, id) => items.find((item) => equalId(item.id, id));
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
const success = (message = 'Успешно') => ({ message });
const shiftId = (body) => body.id_shift ?? body.shift_id ?? body.id;
const areaId = (body) => body.id_area ?? body.area_id ?? body.point_id ?? body.prod_area_id ?? body.id;
const modelId = (body) => body.id_model ?? body.id_model_work ?? body.model_id ?? body.id;
const dayId = (date) => Number(date.replaceAll('-', ''));

function weekId(date) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
  const year = day.getUTCFullYear();
  const week = Math.ceil((((day - Date.UTC(year, 0, 1)) / 86_400_000) + 1) / 7);
  return year * 100 + week;
}

function aggregate(shifts) {
  const totals = reportTotals(data, runsFor(shifts));
  return { ...totals, Seriya: totals, seriya: totals, Razvitie: {}, Vospolnenie: {}, SBS: {} };
}

function daysResponse(shifts) {
  return [...new Set(shifts.map((shift) => shift.date))].sort().reverse().map((date) => ({
    id: dayId(date), date: `${date}T00:00:00+03:00`, ...aggregate(shifts.filter((shift) => shift.date === date)),
  }));
}

function weeksResponse(body) {
  const shifts = areaShifts(areaId(body)).filter((shift) => !body.year || shift.date.startsWith(String(body.year)));
  const week = [...new Set(shifts.map((shift) => weekId(shift.date)))].map((id) => ({
    id, week: id % 100, year: Math.floor(id / 100), ...aggregate(shifts.filter((shift) => weekId(shift.date) === id)),
  }));
  return { week, day: {} };
}

function shiftDetails(shift) {
  const runs = runsFor([shift]);
  const totals = reportTotals(data, runs);
  return {
    message: 'Успешно', shift_data: shiftRow(shift), result_refract: runs.map(modelRow),
    total_result_refract: [{ type: 'Серия', Series_Development: 'Серия', ...totals }],
    fin_table: [],
  };
}

function workplaceStatus(id) {
  const shifts = openShifts(id);
  const runs = runsFor(shifts);
  const models = runs.map(modelRow);
  const batches = runs.map((run, index) => ({
    id: String(run.id), model_work_id: String(run.id), shift_id: String(run.shiftId), area_id: String(id),
    status: run.end ? 'closed' : 'В_работе', data_in: run.input, data_out: run.good,
    data_model: models[index],
  }));
  const current = batches.filter((batch) => batch.status === 'В_работе');
  const totals = reportTotals(data, runs);
  return {
    shift_data: shifts.length ? shifts.map(shiftRow) : null, all_model_list: batches, inNextModel: [], inWorkModel: current,
    statusinWork: current.length > 0, statusinNext: false, in_out_model: batches, model_data: models,
    defects: { defects_nrft_count: totals.nrft, defects_scrap_count: totals.scrap, defects_first: [], defects_another: [] },
    down_time: { down_time: models.flatMap((model) => model.down_timers) },
  };
}

function reportEvents(path, body) {
  const area = areaId(body);
  let shifts = data.shifts.filter((shift) => area == null || equalId(area, shift.workstationId));
  if (path.endsWith('_shift')) shifts = shifts.filter((shift) => equalId(shift.id, shiftId(body)));
  if (path.endsWith('_day') && body.id_day) shifts = shifts.filter((shift) => equalId(dayId(shift.date), body.id_day));
  if (path.endsWith('_week') && body.id_week) shifts = shifts.filter((shift) => equalId(weekId(shift.date), body.id_week));
  const ids = new Set(runsFor(shifts).map((run) => run.id));
  if (path.includes('/get_down_time')) {
    const planned = path.includes('_plan_');
    return { result: data.downtimeEvents.filter((event) => ids.has(event.runId) && (event.type === 'planned') === planned).map(stopRow) };
  }
  const kind = path.includes('/get_scrap') ? 'scrap' : 'nrft';
  return { defects: data.qualityEvents.filter((event) => ids.has(event.runId) && event.kind === kind).map(qualityRow) };
}

function qualityDirectory(id) {
  const station = find(data.workstations, id);
  return data.qualityReasons.filter((reason) => !station || reason.layoutId === station.layoutId)
    .flatMap((reason) => [reason.scrap, reason.rework].map((title, index) => ({
      id: String(reason.id * 10 + index), id_defect: String(reason.id * 10 + index), title,
      area_id: String(id || ''), lvl: 1, id_lvl_1: null, status: 'active', status_first_visible: true,
      scrap: 0, nrft: 0,
    })));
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
  return data.downtimeEvents.filter((event) => ids.has(event.runId)).map(stopRow);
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

function scheduleAreas() {
  return data.workstations.map((station) => {
    const schedule = data.schedules.find((item) => item.areas.some((area) => equalId(area.id_area, station.id)));
    return { id: station.id, area_title: station.title, id_schedule: schedule?.id ?? null, schedule_title: schedule?.title ?? null };
  });
}

function saveSchedule(body) {
  const schedule = find(data.schedules, body.id);
  if (!body.title?.trim() || !body.items?.length) return failure(400, 'Укажите название и смены графика.');
  const ids = new Set((body.area_ids || []).map(String));
  const areas = data.workstations.filter((station) => ids.has(String(station.id)))
    .map((station) => ({ id_area: station.id, area_title: station.title }));
  const next = { id: schedule?.id ?? nextId(data.schedules), title: body.title, items: body.items, areas };
  const otherSchedules = data.schedules.filter((item) => item.id !== next.id);
  const conflicts = otherSchedules.filter((item) => item.areas.some((area) => ids.has(String(area.id_area))));
  if (conflicts.length && !body.move_areas) return failure(409, 'Выбранные участки уже назначены другому графику.');
  for (const other of conflicts) other.areas = other.areas.filter((area) => !ids.has(String(area.id_area)));
  data.schedules = [...otherSchedules, next];
  persist();
  return next;
}

function deleteSchedule(body) {
  const schedule = find(data.schedules, body.id);
  if (!schedule) return failure(404, 'График не найден.');
  if (schedule.areas.length && !body.unassign_areas) return failure(409, 'У графика есть назначенные участки.');
  data.schedules = data.schedules.filter((item) => item.id !== schedule.id);
  persist();
  return success('График удалён');
}

function saveLayout(body) {
  const layout = find(data.layouts, body.id);
  const title = String(body.title || '').trim();
  if (!title) return failure(400, 'Введите название лейаута.');
  if (layout) {
    layout.title = title;
    if (typeof body.image === 'string') layout.image = body.image;
  } else {
    data.layouts.push({ id: nextId(data.layouts), title, image: body.image });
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

function nextId(items) {
  return Math.max(0, ...items.map((item) => Number(item.id))) + 1;
}

function addModel(body) {
  const shift = find(data.shifts, body.shiftId ?? shiftId(body));
  if (!shift || shift.status !== 'open') return failure(404, 'Открытая смена не найдена.');
  const title = body.modelName || body.model || body.model_title;
  const article = String(body.article || '').trim();
  if (!title || !article) return failure(400, 'Укажите модель и артикул.');
  let model = data.vehicleModels.find((item) => item.article === article);
  if (!model) {
    model = { id: nextId(data.vehicleModels), title, article, color: '#5579b4' };
    data.vehicleModels.push(model);
  }
  const run = { id: nextId(data.modelRuns), shiftId: shift.id, modelId: model.id,
    start: data.now, end: data.now, planned: 0, good: 0, input: 0 };
  data.modelRuns.push(run);
  persist();
  return { id: run.id, message: 'Модель добавлена' };
}

function deleteModel(body) {
  const run = find(data.modelRuns, modelId(body));
  if (!run) return failure(404, 'Модель не найдена.');
  data.modelRuns = data.modelRuns.filter((item) => item.id !== run.id);
  data.qualityEvents = data.qualityEvents.filter((event) => event.runId !== run.id);
  data.downtimeEvents = data.downtimeEvents.filter((event) => event.runId !== run.id);
  persist();
  return success('Модель удалена');
}

function saveQuantities(body) {
  const run = find(data.modelRuns, modelId(body));
  if (!run) return failure(404, 'Модель не найдена.');
  const input = Number(body.in_value);
  const good = Number(body.out_value);
  if (!Number.isInteger(input) || !Number.isInteger(good) || input < 0 || good < 0 || good > input) {
    return failure(400, 'Проверьте количество на входе и выходе.');
  }
  run.input = input;
  run.good = good;
  persist();
  return success('Вход и выход сохранены');
}

function saveDefect(body) {
  const run = find(data.modelRuns, modelId(body));
  const kind = body.type_defect;
  if (!run || !['scrap', 'nrft'].includes(kind)) return failure(400, 'Укажите модель и тип дефекта.');
  const shift = find(data.shifts, run.shiftId);
  const reason = data.qualityReasons.find((item) => item.layoutId === shift.layoutId);
  const title = find(qualityDirectory(shift.workstationId), body.id_defect)?.title || (kind === 'scrap' ? reason.scrap : reason.rework);
  const quantity = Number(body.quant ?? body.quantity ?? 1);
  if (!Number.isInteger(quantity) || quantity < 1) return failure(400, 'Укажите количество изделий.');
  const previous = data.qualityEvents.find((event) => event.runId === run.id && event.kind === kind && event.title === title && !event.reviewed);
  if (previous) previous.quantity += quantity;
  else data.qualityEvents.push({ id: nextId(data.qualityEvents), runId: run.id, kind, title, quantity, at: run.end || data.now });
  run.good = Math.max(0, run.good - quantity);
  persist();
  return { status: 'Дефект зарегистрирован' };
}

function stopIncident(body) {
  const event = find(data.downtimeEvents, body.id ?? body.id_timer);
  if (!event) return failure(404, 'Простой не найден.');
  event.end = event.end || data.now;
  persist();
  return success('Простой завершён');
}

function savePositions(body) {
  const station = find(data.workstations, body.id ?? body.area_id);
  if (!station) return failure(404, 'Участок не найден.');
  station.x = Number(body.x_percent);
  station.y = Number(body.y_percent);
  persist();
  return success();
}

function switchShift(body) {
  const shift = find(data.shifts, shiftId(body));
  if (!shift) return failure(404, 'Смена не найдена.');
  shift.status = body.status === true ? 'open' : 'closed';
  if (shift.status === 'closed') {
    for (const run of runsFor([shift]).filter((item) => !item.end)) run.end = data.now;
    const ids = new Set(runsFor([shift]).map((run) => run.id));
    for (const stop of data.downtimeEvents.filter((item) => ids.has(item.runId) && !item.end)) stop.end = data.now;
  }
  persist();
  return success('Статус смены обновлён');
}

const auth = () => ({
  id: 801, role: 'администратор', fullname: 'Андрей Берестов', expiresIn: Date.now() + 86_400_000,
  interfaces_access: { flag_defects_admin: true }, missedReleases: 0,
});

const handlers = {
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
  '/andon/updatenewlayout': saveLayout,
  '/andon/savenewlayout': saveLayout,
  '/andon/saveimagelayout': uploadLayoutImage,
  '/andon/updatecontrolpointposition': savePositions,
  '/andon/update_status_activity_area': () => success(),
  '/andon/getproblemlistbyarea': (body) => {
    const ids = new Set(runsFor(areaShifts(areaId(body))).map((run) => run.id));
    return data.downtimeEvents.filter((event) => ids.has(event.runId) && !event.end).map((event) => ({
      ...stopRow(event), point_active: 'включен', maitanence_status: false, status: 'true', id_timer: String(event.id),
    }));
  },
  '/andon/history_get_area': (body) => {
    const ids = new Set(runsFor(areaShifts(areaId(body))).map((run) => run.id));
    return data.downtimeEvents.filter((event) => ids.has(event.runId) && event.end).map(stopRow);
  },
  '/andon/changestatusbyproblemtest': stopIncident,
  '/andon/maint_problem': () => ({ message: null }),
  '/andon/getdatadowntimes': (body) => stopsReport({ ...body, area_id: areaId(body) }).filter((item) => item.time_end),
  '/andon/getalltimersbypointidbydate': (body) => stopsReport({ ...body.date, area_id: body.id }),
  '/master_workplace/status_array_shift_batch': (body) => {
    const shifts = openShifts(areaId(body));
    return { status: !shifts.length, shift: shifts.map(shiftRow), is_snap_area: false };
  },
  '/master_workplace/getshift2area_week': weeksResponse,
  '/master_workplace/getshift2area_day': (body) => ({ day: daysResponse(areaShifts(areaId(body))
    .filter((shift) => !body.id_week || equalId(weekId(shift.date), body.id_week))) }),
  '/master_workplace/getshift2area_shift': (body) => ({ shift: areaShifts(areaId(body))
    .filter((shift) => !body.id_day || equalId(dayId(shift.date), body.id_day))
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
  '/master_workplace/addmodel2shift': addModel,
  '/master_workplace/del_model2id': deleteModel,
  '/master_workplace/close_work_batch_model_in_out': saveQuantities,
  '/master_workplace/model_work_2_fix_work_batch_status': (body) => workplaceStatus(areaId(body)),
  '/master_workplace/statusswitchshift': switchShift,
  '/master_workplace/getsettingsformspeed': () => [],
  '/master_workplace/get_area_list_2_model_work': () => ({ message: [] }),
  '/master_workplace/getarticlebudgetdefaults': () => ({ data: { yeld: 96, ku: 88, speed: 26 } }),
  '/master_workplace/get_previos_model_shift': () => ({ f_r: [], data_h: [] }),
  '/master_workplace/list_defects_area': (body) => ({ defects: qualityDirectory(areaId(body)) }),
  '/controllist/getworkers': () => data.people.map((person) => ({ ...person, name: person.fullname.split(' ')[0], surname: person.fullname.split(' ')[1], title: person.fullname })),
  '/controllist/getmaterialname2articlelike': (body) => data.vehicleModels
    .filter((model) => !body.article || model.article.toLowerCase().includes(String(body.article).toLowerCase()))
    .map((model) => ({ ...model, model: model.title, materialname: model.title, materialoldid: model.article })),
  '/controllist/list_defects': (body) => ({ defects: qualityDirectory(areaId(body)) }),
  '/controllist/datafordefectstable': qualityBatches,
  '/controllist/scrap_nrft_defect': saveDefect,
  '/controllist/gettopdefectbyarticle': qualityReport,
  '/controllist/reportchecklistsbyarea': (body) => data.workstations.map((station) => ({
    ...areaRow(station), ...reportTotals(data, reportSelection({ ...body, area_id: station.id })),
  })),
  '/controllist/getchartdefectsbyarticle': qualityReport,
  '/controllist/openchartbyareaui': qualityReport,
  '/controllist/getdefectsbychecklist': (body) => qualityReport(body).filter((event) => equalId(event.id, body.checklist_id)),
  '/defects/defects_1lvl_get': () => qualityDirectory(),
  '/defects/defects_2lvl_get': () => [],
  '/defects/defects_2lvl_get2id_1lvl': () => [],
  '/defects/defects_get_area_2lvl': (body) => qualityDirectory(areaId(body)),
  '/documentation/get_file_instruction_name_search': () => ({ result: [] }),
  '/auto_downtime/get_interval_work_area': () => ({ interval_dt: [], intervals: [], status: false }),
  '/auto_downtime/list_auto_dt': () => [],
  '/get/maitanence/getworkersbyposition': () => [],
  '/post/maitanence/getequipmentsliststruct': () => [],
  '/sap_ep6/readarticlemodel': () => ({ list: data.vehicleModels.map((model) => ({ ...model, model: model.title })) }),
  '/setting/current_info': () => ({ project: { name: 'Андон', version: DEMO_DATA_VERSION, description: 'Демонстрационный стенд' },
    database: 'Демонстрационные данные', environment: { name: 'demo' } }),
  '/software': () => [],
  '/maitanence/get_sip_external': () => ({ data: [] }),
  '/downtime-directory/list': () => data.stopDirectory,
  '/shift-schedule/list': () => data.schedules,
  '/shift-schedule/areas': scheduleAreas,
  '/shift-schedule/create': saveSchedule,
  '/shift-schedule/update': saveSchedule,
  '/shift-schedule/delete': deleteSchedule,
  '/andon_monitoring/logs_scrap_nrft': logs,
  '/revision_np_full/revision_np_ok_sum_get': () => ({ sum: 0, qty_ok_sum: 0 }),
  '/revision_np_full/revision_np_shift_defects': () => ({ data: [] }),
  '/revision_np/revision_np_get': revisionJournal,
  '/revision_np/revision_np_history_get': () => ({ history: null, tries: [] }),
};

function failure(status, message) {
  return { status, body: { message } };
}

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
  if (/^\/master_workplace\/get_(scrap|nrft|down_time(?:_plan)?)_(shift|day|week)$/.test(path)) return reportEvents(path, body);
  if (process.env.NODE_ENV === 'development') console.warn(`[Андон демо] ${config.method.toUpperCase()} ${path}`);
  return failure(501, `В деморежиме нет сценария для ${config.method.toUpperCase()} ${path}`);
}

async function demoAdapter(config) {
  const result = await resolveRequest(config);
  const status = result?.body && result?.status >= 400 ? result.status : 200;
  const response = {
    config, status, statusText: status === 200 ? 'OK' : 'Demo request unavailable',
    headers: {}, data: status === 200 ? result : result.body,
  };
  if (config.validateStatus && !config.validateStatus(status)) {
    throw new axios.AxiosError(response.data.message, axios.AxiosError.ERR_BAD_RESPONSE, config, null, response);
  }
  return response;
}

export function installDemoApi(Vue) {
  for (const client of [axios, httpServer, httpServerBlob, httpServerMaitanence]) client.defaults.adapter = demoAdapter;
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
