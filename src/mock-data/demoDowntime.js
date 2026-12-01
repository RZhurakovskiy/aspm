import { DOWNTIME_TYPES } from '@/constants/downTimeTypes';
import { equalId, failure, find, nextId, success } from './demoResponse';

export function getDowntimeContext(data, event) {
  const run = find(data.modelRuns, event.runId);
  const shift = find(data.shifts, run?.shiftId ?? event.shiftId);
  return { run, shift, workstationId: shift?.workstationId ?? event.workstationId };
}

export function eventClock(data, event) {
  return event.recordedAt == null ? data.now
    : new Date(Date.parse(data.now) + Math.max(0, Date.now() - event.recordedAt)).toISOString();
}

function stationEvents(data, id) {
  return data.downtimeEvents.filter((event) => equalId(getDowntimeContext(data, event).workstationId, id));
}

function problemRows(data, station) {
  const events = stationEvents(data, station.id);
  return data.downtimeTypes.map((type, index) => {
    const matches = events.filter((event) => (event.problemType ?? event.type) === type.id);
    const active = matches.find((event) => !event.end);
    const example = active ?? matches[0];
    return {
      id: station.id * 10 + index + 1,
      point_id: station.id,
      title: example?.title ?? type.title,
      classification_downtime: type.mgcType,
      point_active: active ? 'включен' : 'выключен',
      maitanence_status: false,
      status: 'true',
      show_timer: false,
      timer_last: active ? { id: active.id, time_start: active.start, time_end: null } : {},
      demo_now: active ? data.now : null,
      demo_recorded_at: active?.recordedAt,
    };
  });
}

function resolveProblem(data, id) {
  const station = find(data.workstations, Math.floor(Number(id) / 10));
  const problem = station && find(problemRows(data, station), id);
  if (!problem) return null;
  const type = data.downtimeTypes[problem.id % 10 - 1];
  return { station, problem, type };
}

function changeStatus(data, body, persist) {
  const target = resolveProblem(data, body.id);
  if (!target) return failure(404, 'Простой не найден');
  if (!['включен', 'выключен'].includes(body.status)) return failure(400, 'Неизвестный статус простоя');
  const { station, problem, type } = target;
  if (problem.point_active === body.status) return success();
  if (body.status === 'выключен') {
    const event = find(data.downtimeEvents, problem.timer_last.id);
    event.end = eventClock(data, event);
  } else {
    const shift = data.shifts.find((item) => item.workstationId === station.id && item.status === 'open');
    const run = shift && data.modelRuns.find((item) => item.shiftId === shift.id &&
      (item.status === 'active' || (item.status == null && !item.end)));
    data.downtimeEvents.push({
      id: nextId(data.downtimeEvents), runId: run?.id ?? null,
      shiftId: shift?.id ?? null, workstationId: station.id,
      type: type.id, title: problem.title, start: data.now, end: null, recordedAt: Date.now(),
    });
  }
  persist();
  return success();
}

function saveComment(data, body, persist) {
  const target = resolveProblem(data, body.problem_id);
  if (!target) return failure(404, 'Простой не найден');
  const event = find(data.downtimeEvents, target.problem.timer_last.id);
  if (!event) return failure(409, 'У этого простоя нет активного таймера');
  event.comment = String(body.title ?? '').trim();
  persist();
  return success();
}

function changeIntervalTypes(data, body, persist) {
  if (!Array.isArray(body.dt)) return failure(400, 'Передайте интервалы простоя');
  const updates = [];
  for (const row of body.dt) {
    const event = find(data.downtimeEvents, row.id);
    if (!event || !equalId(getDowntimeContext(data, event).shift?.id, body.id_shift)) {
      return failure(404, 'Интервал простоя не найден');
    }
    const label = row.type_downtime;
    const type = data.downtimeTypes.find((item) => [item.mgcType, item.storedType].includes(label));
    if (!type && !DOWNTIME_TYPES.some((item) => item.value === label)) return failure(400, 'Выберите тип простоя');
    const category = type?.id ?? (label.startsWith('(Плановый)') || label === 'Плановый простой' ? 'planned' : 'unplanned');
    updates.push({ event, category, label: type ? null : label });
  }
  for (const { event, category, label } of updates) {
    event.problemType ??= event.type;
    event.type = category;
    event.classification = label;
  }
  persist();
  return success();
}

export function downtimeHandlers(getData, persist, projectEvent) {
  return {
    '/andon/getproblemlistbyarea': (body) => {
      const data = getData();
      const station = find(data.workstations, body.point_id);
      return station ? problemRows(data, station) : [];
    },
    '/andon/history_get_area': (body) => stationEvents(getData(), body.point_id ?? body.id ?? body.area_id)
      .filter((event) => event.end).map(projectEvent),
    '/andon/changestatusbyproblemtest': (body) => changeStatus(getData(), body, persist),
    '/andon/add_comment_2_downtime': (body) => saveComment(getData(), body, persist),
    '/auto_downtime/list_auto_dt': (body) => {
      const data = getData();
      return data.downtimeEvents.filter((event) => equalId(getDowntimeContext(data, event).shift?.id, body.id_shift))
        .map(projectEvent).map((row) => ({ ...row, diff: row.time_downtime }));
    },
    '/auto_downtime/save_auto_dt_work_place': (body) => changeIntervalTypes(getData(), body, persist),
  };
}
