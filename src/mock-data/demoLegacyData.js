import { getDowntimeMinutes, summarizeRuns } from './andonDemoData';
import { eventClock, getDowntimeContext } from './demoDowntime';

const COLORS = ['#4a6480', '#4c746c', '#7b647e', '#8b724f', '#52697c'];
const boardImages = new Map();

function boardImage(layout, stations) {
  if (layout.image) return layout.image;
  const cacheKey = `${layout.id}:${layout.title}`;
  const previous = boardImages.get(cacheKey);
  if (previous) return previous;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 500;
  const context = canvas.getContext('2d');
  if (!context) return '';
  const color = COLORS[(layout.id - 901) % COLORS.length] || COLORS[0];
  context.fillStyle = '#e8edf0';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#d2dbe1';
  for (let x = 20; x < canvas.width; x += 20) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, canvas.height);
    context.stroke();
  }
  for (let y = 20; y < canvas.height; y += 20) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(canvas.width, y);
    context.stroke();
  }
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.strokeRect(36, 36, 888, 428);
  context.fillStyle = '#25333e';
  context.font = '600 30px Arial';
  context.fillText(layout.title, 65, 91);
  context.font = '18px Arial';
  context.fillText(layout.description || '', 65, 123);
  context.fillStyle = '#c4cfd7';
  context.fillRect(80, 318, 800, 15);
  context.fillRect(675, 244, 15, 85);
  for (const [index, station] of stations.entries()) {
    const x = index === 0 ? 130 : 550;
    context.fillStyle = color;
    context.fillRect(x, 170, 280, 125);
    context.fillStyle = '#eaf0f4';
    context.fillRect(x + 12, 182, 256, 101);
    context.fillStyle = '#25333e';
    context.font = '600 18px Arial';
    context.fillText(station.title, x + 25, 266, 230);
    context.fillStyle = color;
    for (let i = 0; i < 4; i += 1) context.fillRect(x + 28 + i * 54, 201, 43, 30);
  }
  const image = canvas.toDataURL('image/png');
  boardImages.set(cacheKey, image);
  return image;
}

export function legacyLayout(data, layout) {
  return {
    id: layout.id, title: layout.title, qrci: false, qrci_catalog_status: false,
    image: boardImage(layout, data.workstations.filter((station) => station.layoutId === layout.id)),
  };
}

export function legacyArea(data, station) {
  const title = data.layouts.find((layout) => layout.id === station.layoutId)?.title || '';
  const active = data.downtimeEvents.find((event) => !event.end &&
    getDowntimeContext(data, event).workstationId === station.id);
  return {
    id: station.id, area_title: station.title, layout_id: station.layoutId, layouts_titlle: title,
    layouts_title: title, title_layouts: title, status: 'active', color: active ? 'red' : 'green',
    message: active ? [active.title] : [], melodu: [], start_problem: active?.start || null,
    x_percent: station.x, y_percent: station.y, last_activity_time: data.now,
    demo_now: active ? eventClock(data, active) : data.now,
    flag_one_way: true, flag_two_way: false, flag_18_way: false, flag_sbs: false,
    flag_auto_downtime: false, shift_working_hours: 12, warning_image: '',
  };
}

export function legacyShift(data, shift) {
  const station = data.workstations.find((workstation) => workstation.id === shift.workstationId);
  const master = data.people.find((person) => person.id === shift.masterId)?.fullname || '';
  const layout = data.layouts.find((item) => item.id === shift.layoutId);
  const operator = data.people.find((person) => person.id === shift.operatorId)?.fullname || '';
  return {
    id: String(shift.id), area_id: String(station.id), id_area: String(station.id),
    area_title: station.title, title_area: station.title, id_layouts: String(layout.id),
    layouts_title: layout.title, title_layouts: layout.title, date: `${shift.date}T00:00:00+03:00`,
    shift: String(shift.number), year: shift.date.slice(0, 4),
    time_shift: String((Date.parse(shift.end) - Date.parse(shift.start)) / 60_000),
    master, title_master: master, id_master: shift.masterId, id_operator_jss: shift.operatorId,
    title_operator: operator, quantity_personnel: shift.personnel ?? 2, status: shift.status === 'open',
    demo_now: data.now,
    shift_schedule_datetime_start: shift.scheduled === false ? null : shift.start,
    shift_schedule_datetime_end: shift.scheduled === false ? null : shift.end,
    flag_one_way: true, flag_two_way: false, flag_18_way: false, flag_sbs: false,
    flag_avalible_edit: true, flag_avalible_del: true, another2: '0',
  };
}

export function legacyQuality(data, event) {
  const run = data.modelRuns.find((item) => item.id === event.runId);
  const shift = data.shifts.find((item) => item.id === run.shiftId);
  const model = data.vehicleModels.find((item) => item.id === run.modelId);
  const station = data.workstations.find((item) => item.id === shift.workstationId);
  const reason = data.qualityReasons.find((item) => item.layoutId === shift.layoutId);
  return {
    id: String(event.id), id_model_work: String(run.id), model: model.title, article: model.article,
    id_shift: String(shift.id), date: event.at, date_shift: shift.date, shift: shift.number,
    id_area: station.id, area: station.title, area_title: station.title, id_worker: shift.operatorId,
    quant: event.quantity, quantity: event.quantity, type_defect: event.kind, scrap_nrft: event.kind,
    defect: event.title, title: event.title, description: event.title, is_completed: true,
    new_id_defect_1lvl: reason?.id,
    new_id_defect_2lvl: event.defectId ?? (reason ? reason.id * 10 + Number(event.kind === 'nrft') : null),
    new_id_area: station.id, show_in_week_report: true,
  };
}

export function legacyDowntime(data, event, location) {
  const type = data.downtimeTypes.find((item) => item.id === event.type);
  const { run, shift, workstationId } = getDowntimeContext(data, event);
  const model = data.vehicleModels.find((item) => item.id === run?.modelId);
  const station = data.workstations.find((item) => item.id === workstationId);
  const minutes = getDowntimeMinutes(event, eventClock(data, event));
  const title = event.classification ?? (location === 'Bor' ? type.storedType : type.mgcType);
  return {
    id: String(event.id), id_model_work: run ? String(run.id) : null, id_shift: shift ? String(shift.id) : null,
    model: model?.title ?? '', models: model ? [model.title] : [], article: model?.article ?? '', id_area: station.id,
    shift_n: shift?.number, segment: run?.series ?? 'Серия',
    area: station.title, area_title: station.title, title: event.title, description: event.title,
    root_cause: event.title, measures_taken: event.comment ?? (event.end ? 'Работа восстановлена' : 'Диагностика оборудования'),
    date: event.start, date_shift: shift?.date ?? event.start.slice(0, 10), time_start: event.start, time_end: event.end,
    time_downtime: minutes, classification_downtime: title, type_downtime: title,
    losses: 0, is_completed: Boolean(event.end), show_in_week_report: true,
  };
}

export function legacyModel(data, run, location) {
  const model = data.vehicleModels.find((item) => item.id === run.modelId);
  const total = summarizeRuns(data, [run]);
  const workTime = run.status === 'planned' ? 0
    : Math.max(0, Math.round((Date.parse(run.end || data.now) - Date.parse(run.start)) / 60_000));
  const stops = data.downtimeEvents.filter((event) => event.runId === run.id);
  const minutes = (type) => stops.filter((stop) => stop.type === type)
    .reduce((sum, stop) => sum + getDowntimeMinutes(stop, data.now), 0);
  const yieldRate = (total.input ? (total.good / total.input) * 100 : 0).toFixed(2);
  return {
    id: String(run.id), id_shift: String(run.shiftId), model: model.title, article: model.article,
    model_article_point: `${model.title} — ${model.article}`, series_development: run.series || 'Серия',
    series_development_color: model.color, Series_Development: run.series || 'Серия', Series_Development_color: model.color,
    yield_budget: '96', ku_budget: '88', speed_budget: '26', np_budget: '96',
    work_time: workTime, final_time: Math.max(0, workTime - total.stopMinutes),
    in_series: String(total.input), out_series: String(total.good), scrap: String(total.scrap),
    another_status: String(total.rework), budget_scrap: '2', yield_series: yieldRate, Yield_series: yieldRate,
    ppr: minutes('planned'), maitanence_dt: minutes('emergency'), delvelopment_dt: minutes('unplanned'),
    jc_model: 0, jc_version: 0, setup: 0, tooling_repair: 0, plan_dt: 0, scw: 0, another: 0,
    another_setup: 0, another_setting: 0, time_model_version_setup_maint: 0, jc_percent: 0,
    speed: '26.00', ku: '88.00', np: yieldRate, NetPack: yieldRate,
    related_model_id: null, related_model_id_point: null, related_model_article: null, related_model_title: null,
    status_related_development_and_procesed: false, status_in_work: run.status ? run.status === 'active' : !run.end,
    status_2way_hiden_dt: false, flag_avalible_edit: true, flag_avalible_del: true, flag_avalible_tech_list: false,
    flag_one_way: true, flag_two_way: false, flag_18_way: false,
    datetime_first_add: run.start, datetime_last_edit: run.end || data.now, datetime_cache_start: data.now,
    area_in_out: [], corrective_actions: [],
    array_defects: data.qualityEvents.filter((event) => event.runId === run.id).map((event) => legacyQuality(data, event)),
    down_timers: stops.map((event) => legacyDowntime(data, event, location)),
  };
}

export function reportTotals(data, runs, shifts = []) {
  const total = summarizeRuns(data, runs);
  const runIds = new Set(runs.map((run) => run.id));
  const shiftIds = new Set(shifts.map((shift) => shift.id));
  let planned = 0;
  let unplanned = 0;
  for (const event of data.downtimeEvents) {
    if (!runIds.has(event.runId) && !(event.runId == null && shiftIds.has(event.shiftId))) continue;
    const minutes = getDowntimeMinutes(event, eventClock(data, event));
    if (event.type === 'planned') planned += minutes;
    else unplanned += minutes;
  }
  const workTime = runs.reduce((result, run) => result + (run.status === 'planned' ? 0
    : Math.max(0, Math.round((Date.parse(run.end || data.now) - Date.parse(run.start)) / 60_000))), 0);
  return {
    gp: String(total.good), in_series: total.input, out_series: total.good, scrap: total.scrap,
    nrft: total.rework, another_status: total.rework, time_downtime: unplanned, time_downtime_plan: planned,
    time_shift: shifts.reduce((result, shift) => result + (Date.parse(shift.end) - Date.parse(shift.start)) / 60_000, 0),
    time: Math.max(0, workTime - planned - unplanned),
    yeld: total.input ? ((total.scrap / total.input) * 100).toFixed(2) : '0.00',
    yield_series: total.input ? ((total.good / total.input) * 100).toFixed(2) : '0.00',
    ku: '88.00', speed: '26.00', np: '96.00', oee: '83.00',
  };
}
