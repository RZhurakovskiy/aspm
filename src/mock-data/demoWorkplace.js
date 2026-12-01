import { BASE_LOCATION } from '@/config/appEnv';
import { eventClock } from './demoDowntime';
import { legacyModel, legacyShift, reportTotals } from './demoLegacyData';
import { equalId, failure, find, nextId, success } from './demoResponse';

const BATCH_STATUS = { planned: 'Запланированно', active: 'В_работе', paused: 'paused', closed: 'closed' };
const runStatus = (run) => run.status ?? (run.end ? 'closed' : 'active');
const shiftRuns = (data, shift) => data.modelRuns.filter((run) => run.shiftId === shift.id);
const workspaceShift = (data, run) => find(data.shifts, run.shiftId);
const workspaceNow = (data, shift, minimum = shift.start) =>
  new Date(Math.max(Date.parse(minimum), Math.min(Date.parse(data.now), Date.parse(shift.end)))).toISOString();
const positiveId = (id) => Number.isSafeInteger(Number(id)) && Number(id) > 0;
const quantity = (value) => value !== '' && value != null && Number.isSafeInteger(Number(value)) && Number(value) >= 0;

function scheduleSlot(data, station, date, number) {
  const schedule = data.schedules.find((item) => item.areas.some((area) => equalId(area.id_area, station.id)));
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
  return schedule?.items.find((item) => item.shift === number && (!item.days_of_week || item.days_of_week.includes(weekday)));
}

function saveShift(data, body, editing, persist) {
  const station = find(data.workstations, body.area_id);
  if (!station) return failure(500, 'Ошибка', { result: `area_id некоректный - ${body.area_id}` });
  const shift = editing ? find(data.shifts, body.id) : null;
  if (editing && shift?.workstationId !== station.id) return failure(404, 'Смена не найдена');
  const date = String(body.date ?? '').slice(0, 10);
  const parsedDate = new Date(`${date}T00:00:00Z`);
  const number = Number(body.shift);
  const master = find(data.people, body.master_id);
  const operator = body.id_operator_jss == null ? null : find(data.people, body.id_operator_jss);
  const minutes = Number(body.time_shift);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+parsedDate) || parsedDate.toISOString().slice(0, 10) !== date) {
    return failure(500, 'Ошибка', { result: `date некоректный - ${body.date}` });
  }
  if (![1, 2, 3].includes(number) || !master || !Number.isInteger(minutes) || minutes < 1 ||
    !quantity(body.quantity_personnel) || (body.id_operator_jss != null && !operator)) {
    return failure(500, 'Проверьте номер смены, длительность и состав');
  }
  const duplicate = data.shifts.some((item) => item !== shift && item.workstationId === station.id &&
    item.date === date && item.number === number);
  if (duplicate) return failure(500, 'Смена на эту дату уже существует');
  const slot = scheduleSlot(data, station, date, number);
  const startTime = slot?.time_start ?? (number === 2 ? '20:00' : number === 3 ? '00:00' : '08:00');
  const start = Date.parse(`${date}T${startTime}:00+03:00`);
  let end = slot ? Date.parse(`${date}T${slot.time_end}:00+03:00`) : start + minutes * 60_000;
  if (end < start) end += 86_400_000;
  const next = shift ?? { id: nextId(data.shifts), layoutId: station.layoutId, workstationId: station.id, status: 'open' };
  const keepSchedule = shift?.scheduled !== false && shift?.date === date && shift?.number === number;
  Object.assign(next, { date, number, masterId: master.id, operatorId: editing ? shift.operatorId : operator?.id ?? null,
    personnel: Number(body.quantity_personnel) });
  if (!keepSchedule) {
    Object.assign(next, { start: new Date(start).toISOString(), end: new Date(end).toISOString(), scheduled: Boolean(slot) });
  }
  if (!editing) data.shifts.push(next);
  persist();
  return editing ? success() : { message: 'Успешно добавлена смена', id: next.id };
}

function removeRuns(data, ids) {
  data.modelRuns = data.modelRuns.filter((run) => !ids.has(run.id));
  data.qualityEvents = data.qualityEvents.filter((event) => !ids.has(event.runId));
  data.downtimeEvents = data.downtimeEvents.filter((event) => !ids.has(event.runId));
}

function deleteShift(data, body, persist) {
  if (!positiveId(body.id)) return failure(400, 'Ошибка', { result: `id некоректный - ${body.id}` });
  const shift = find(data.shifts, body.id);
  if (!shift) return failure(404, 'Смена не найдена');
  removeRuns(data, new Set(shiftRuns(data, shift).map((run) => run.id)));
  data.shifts = data.shifts.filter((item) => item !== shift);
  persist();
  return success('Смена удалена');
}

function closeRun(data, shift, run) {
  run.status = 'closed';
  run.end = workspaceNow(data, shift, run.start);
  for (const stop of data.downtimeEvents.filter((item) => item.runId === run.id && !item.end)) {
    stop.end = eventClock(data, stop);
  }
}

function closeShift(data, body, persist) {
  const shift = find(data.shifts, body.id ?? body.id_shift);
  if (!shift) return failure(404, 'Смена не найдена');
  shift.status = 'closed';
  for (const run of shiftRuns(data, shift).filter((item) => runStatus(item) !== 'closed')) closeRun(data, shift, run);
  for (const stop of data.downtimeEvents.filter((item) => item.runId == null && item.shiftId === shift.id && !item.end)) {
    stop.end = eventClock(data, stop);
  }
  persist();
  return success();
}

function addModel(data, body, persist) {
  const shift = find(data.shifts, body.id_shift ?? body.shiftId);
  if (!shift || shift.status !== 'open') return failure(404, 'Открытая смена не найдена');
  const title = String(body.model ?? body.modelName ?? '').trim();
  const article = String(body.article ?? '').trim();
  if (!title || !article) return failure(400, 'Укажите модель и артикул');
  let model = data.vehicleModels.find((item) => item.article === article);
  if (!model) {
    model = { id: nextId(data.vehicleModels), title, article, color: '#5579b4' };
    data.vehicleModels.push(model);
  }
  const input = (body.area_in_out ?? []).find((item) => equalId(item.area, shift.workstationId));
  const hasQuantities = quantity(input?.in) && quantity(input?.out) && Number(input.out) <= Number(input.in);
  data.modelRuns.push({
    id: nextId(data.modelRuns), shiftId: shift.id, modelId: model.id, status: 'planned', start: shift.start, end: null,
    planned: 0, input: hasQuantities ? Number(input.in) : 0, good: hasQuantities ? Number(input.out) : 0,
    quantitiesRecorded: hasQuantities, series: body.Series_Development === 'Новый проект' ? 'Развитие' : body.Series_Development,
  });
  persist();
  return success('Успешно добавлена модель и наработка-и по ней');
}

function matchingRun(data, id, areaId) {
  const run = find(data.modelRuns, id);
  return run && (areaId == null || equalId(workspaceShift(data, run).workstationId, areaId)) ? run : null;
}

function saveQuantities(data, body, persist) {
  const run = matchingRun(data, body.id ?? body.id_model ?? body.id_model_work, body.area_id);
  if (!run) return failure(404, 'Модель не найдена');
  if (!quantity(body.in_value) || !quantity(body.out_value) || Number(body.out_value) > Number(body.in_value)) {
    return failure(400, 'Проверьте количество на входе и выходе');
  }
  run.input = Number(body.in_value);
  run.good = Number(body.out_value);
  run.quantitiesRecorded = true;
  persist();
  return success('Вход-Выход успешно проставлены');
}

export function qualityDirectory(data, areaId, level = 2) {
  const station = find(data.workstations, areaId);
  if (areaId != null && !station) return [];
  return data.qualityReasons.filter((reason) => !station || reason.layoutId === station.layoutId)
    .flatMap((reason) => {
      const common = { area_id: station?.id, lvl: level, status_first_visible: true, scrap: 0, nrft: 0 };
      if (level === 1) return [{ ...common, id: reason.id, id_defect: reason.id, status: 'active', title: 'Дефекты качества' }];
      return [reason.scrap, reason.rework].map((title, index) => {
        const id = reason.id * 10 + index;
        return { ...common, id, id_defect: id, title, lvl: 2, id_1lvl: reason.id, id_lvl_1: reason.id,
          status: station ? true : 'active', status_top: true };
      });
    });
}

function defectCounts(data, run) {
  const events = data.qualityEvents.filter((event) => event.runId === run.id);
  return {
    scrap: events.filter((event) => event.kind === 'scrap').reduce((sum, event) => sum + event.quantity, 0),
    nrft: events.filter((event) => event.kind === 'nrft').reduce((sum, event) => sum + event.quantity, 0),
  };
}

function saveDefect(data, body, amount, persist) {
  const run = matchingRun(data, body.id_model, body.id_area);
  if (!run || workspaceShift(data, run).status !== 'open' || runStatus(run) !== 'active') {
    return failure(400, 'Для фиксации дефекта начните наработку');
  }
  if (!['scrap', 'nrft'].includes(body.type_defect) || !quantity(amount) || Number(amount) < 1) {
    return failure(400, 'Укажите тип и количество дефектов');
  }
  const shift = workspaceShift(data, run);
  const reason = find(qualityDirectory(data, shift.workstationId), body.id_defect);
  if (!reason) return failure(500, 'Дефекта не существует в мануале');
  const event = {
    id: nextId(data.qualityEvents), runId: run.id, kind: body.type_defect, title: reason.title,
    defectId: reason.id, quantity: Number(amount), at: workspaceNow(data, shift, run.start),
    debitedGood: Math.min(run.good, Number(amount)),
  };
  run.lastDefectId = event.id;
  run.good -= event.debitedGood;
  data.qualityEvents.push(event);
  persist();
  return { status: 'scrap/nrft успешно принят' };
}

function undoDefect(data, body, persist) {
  const runs = (body.currentModel ?? []).map((item) => find(data.modelRuns, item.model_work_id))
    .filter((run) => run?.lastDefectId != null && runStatus(run) === 'active');
  const run = runs.sort((a, b) => b.lastDefectId - a.lastDefectId)[0];
  const event = run && find(data.qualityEvents, run.lastDefectId);
  if (!event) return success('Последнего действие не найдено');
  data.qualityEvents = data.qualityEvents.filter((item) => item !== event);
  run.good = Math.min(run.input, run.good + event.debitedGood);
  delete run.lastDefectId;
  persist();
  return success();
}

function batchRow(data, run, shift) {
  const status = runStatus(run);
  const recorded = run.quantitiesRecorded !== false;
  return {
    id: String(run.id), model_work_id: String(run.id), shift_id: String(shift.id), area_id: String(shift.workstationId),
    status: BATCH_STATUS[status], data_in: recorded ? run.input : null, data_out: recorded ? run.good : null,
    at_data_start: status === 'planned' ? null : run.start, at_data_end: run.end,
    data_model: legacyModel(data, run, BASE_LOCATION), ...defectCounts(data, run),
  };
}

function workplaceStatus(data, body) {
  const id = body.area_id;
  const shift = data.shifts.filter((item) => item.status === 'open' && equalId(item.workstationId, id))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .find((item) => data.modelRuns.some((run) => run.shiftId === item.id));
  const runs = shift ? shiftRuns(data, shift) : [];
  const batches = runs.map((run) => batchRow(data, run, shift));
  const current = batches.filter((batch) => batch.status === BATCH_STATUS.active);
  const nextBatch = batches.find((batch) => batch.status === BATCH_STATUS.planned);
  const activeRuns = runs.filter((run) => runStatus(run) === 'active');
  const totals = reportTotals(data, activeRuns);
  const activeIds = new Set(activeRuns.map((run) => run.id));
  const events = data.qualityEvents.filter((event) => activeIds.has(event.runId));
  const defects = qualityDirectory(data, id).map((reason) => {
    const matches = events.filter((event) => event.defectId != null ? event.defectId === reason.id : event.title === reason.title);
    return { ...reason,
      scrap: matches.filter((event) => event.kind === 'scrap').reduce((sum, event) => sum + event.quantity, 0),
      nrft: matches.filter((event) => event.kind === 'nrft').reduce((sum, event) => sum + event.quantity, 0) };
  });
  return {
    shift_data: shift ? [legacyShift(data, shift)] : null, all_model_list: batches,
    inNextModel: nextBatch ? [nextBatch] : [], inWorkModel: current, statusinWork: current.length > 0,
    statusinNext: Boolean(nextBatch), in_out_model: batches.filter((batch) => batch.status === 'closed' && batch.data_in == null),
    model_data: batches.map((batch) => batch.data_model),
    defects: { defects_nrft_count: totals.nrft, defects_scrap_count: totals.scrap, defects: shift ? defects : [],
      defects_first: shift ? defects : [], defects_another: [] },
    down_time: { down_time: current.flatMap((batch) => batch.data_model.down_timers) },
  };
}

function updateBatch(data, body, action, persist) {
  if (!positiveId(body.area_id) || !positiveId(body.area_model_work_id)) return failure(400, 'Укажите участок и наработку');
  const run = matchingRun(data, body.area_model_work_id, body.area_id);
  const shift = run && workspaceShift(data, run);
  if (!shift || shift.status !== 'open') return failure(404, 'Наработка модели не найдена');
  const status = runStatus(run);
  if (status === 'closed') return failure(400, 'Наработка модели уже завершена');
  if (action === 'finish') {
    if (status === 'planned') return failure(400, 'Нельзя завершить не начатую наработку');
    if (!quantity(body.produced)) return failure(400, 'Укажите произведённое количество');
    const defects = defectCounts(data, run);
    run.input = Number(body.produced);
    run.good = Math.max(0, run.input - defects.scrap - defects.nrft);
    run.quantitiesRecorded = true;
    closeRun(data, shift, run);
  } else {
    if (action === 'start' && status === 'paused') return failure(400, 'Наработка модели на паузе, используйте возобновление');
    if (action === 'resume' && status === 'planned') return failure(400, 'Наработка модели еще не начиналась, используйте старт');
    for (const other of shiftRuns(data, shift).filter((item) => item !== run && runStatus(item) === 'active')) {
      other.status = 'paused';
    }
    if (status === 'planned') run.start = workspaceNow(data, shift);
    run.status = 'active';
  }
  persist();
  const message = { start: 'запущена', resume: 'возобновлена', finish: 'завершена' }[action];
  return { message: `Наработка модели ${message}`, data: batchRow(data, run, shift) };
}

function legacyBatch(data, body, opening, persist) {
  const models = opening ? body.innext : body.inwork;
  if (!Array.isArray(models) || !models.length) return failure(500, 'Моделей нет');
  const runs = models.map((item) => matchingRun(data, item.id, body.area_id));
  if (runs.some((run) => !run || workspaceShift(data, run).status !== 'open' ||
    (opening ? runStatus(run) !== 'planned' : runStatus(run) !== 'active'))) {
    return failure(500, opening ? 'Не удалось открыть наработку' : 'Не удалось закрыть наработку');
  }
  for (const run of runs) {
    const shift = workspaceShift(data, run);
    if (opening) {
      run.status = 'active';
      run.start = workspaceNow(data, shift);
    } else closeRun(data, shift, run);
  }
  persist();
  return opening ? runs.map((run) => batchRow(data, run, workspaceShift(data, run))) : success('Наработка успешно закрыта');
}

export function workplaceHandlers(getData, persist) {
  return {
    '/master_workplace/addshift2area': (body) => saveShift(getData(), body, false, persist),
    '/master_workplace/editshift2area': (body) => saveShift(getData(), body, true, persist),
    '/master_workplace/deleteshift': (body) => deleteShift(getData(), body, persist),
    '/master_workplace/statusswitchshift': (body) => closeShift(getData(), body, persist),
    '/master_workplace/addmodel2shift': (body) => addModel(getData(), body, persist),
    '/master_workplace/del_model2id': (body) => {
      const data = getData();
      const run = find(data.modelRuns, body.id ?? body.modelId ?? body.id_model);
      if (!run) return failure(404, 'Модель не найдена');
      removeRuns(data, new Set([run.id]));
      persist();
      return success('Модель удалена');
    },
    '/master_workplace/close_work_batch_model_in_out': (body) => saveQuantities(getData(), body, persist),
    '/master_workplace/model_work_2_fix_work_batch_status': (body) => workplaceStatus(getData(), body),
    '/master_workplace/work_batch_model_start': (body) => updateBatch(getData(), body, 'start', persist),
    '/master_workplace/work_batch_model_resume': (body) => updateBatch(getData(), body, 'resume', persist),
    '/master_workplace/work_batch_model_finish': (body) => updateBatch(getData(), body, 'finish', persist),
    '/master_workplace/get_area_list_2_model_work': (body) => ({
      message: getData().workstations.filter((station) => equalId(station.layoutId, body.layout_id))
        .map((station) => ({ id: station.id, area_title: station.title, status: equalId(station.id, body.area_id) })),
    }),
    '/controllist/scrap_nrft_defect': (body) => saveDefect(getData(), body, 1, persist),
    '/controllist/massive_scrap_nrft_defect': (body) => saveDefect(getData(), body, body.quant, persist),
    '/controllist/delete_maxid_by_checklist_id': (body) => undoDefect(getData(), body, persist),
    '/controllist/work_batch_open': (body) => legacyBatch(getData(), body, true, persist),
    '/controllist/work_batch_close': (body) => legacyBatch(getData(), body, false, persist),
  };
}
