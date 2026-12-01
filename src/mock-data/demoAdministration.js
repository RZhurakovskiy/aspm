import { BASE_LOCATION } from '@/config/appEnv';
import { DOWNTIME_TYPES } from '@/constants/downTimeTypes';
import { DOWNTIME_SOUNDS } from '@/constants/downtimeSounds';
import { findItemConflicts } from '@/general-functions/shiftScheduleIntervals';
import { DEMO_USER_ID, equalId, failure, find, nextId, respond, success } from './demoResponse';

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const scheduleTimePattern = /^(?:[01]\d|2[0-3]):[0-5]\d(?::00)?$/;
const mgcLabels = {
  Ппр: '(Плановый) ППР',
  'Переход модель': 'Смена модели/оснастки, мин.',
  'Аварийный простой': 'Технический простой мин.',
  'Ремонт оснастки': 'Простой по качеству мин.',
  Развитие: 'Простой по логистике мин.',
};
const mgcStored = Object.fromEntries(Object.entries(mgcLabels).map(([stored, label]) => [label, stored]));
const classificationLabel = (value) => BASE_LOCATION === 'Bor' ? (mgcStored[value] ?? value) : (mgcLabels[value] ?? value);
const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0;
const created = (data) => ({ created_at: data.now, created_by: DEMO_USER_ID, updated_at: null, updated_by: null });
const updated = (data) => ({ updated_at: data.now, updated_by: DEMO_USER_ID });

export function initialStopDirectory(data) {
  return data.downtimeTypes.map((type, index) => ({
    id: index + 1, code: `DEMO-${index + 1}`, title: type.title, classification_downtime: type.storedType,
    sound_delay_minutes: 0, melody: '', call_duty: false, id_duty_sip_external: null, points: [], ...created(data),
  }));
}

function downtimeRow(row) {
  return { ...row, classification_downtime: classificationLabel(row.classification_downtime),
    code: row.code || '', melody: row.melody || '' };
}

function saveDowntime(data, body, editing, persist) {
  const title = String(body.title ?? '').trim();
  const code = String(body.code ?? '').trim();
  const classification = classificationLabel(String(body.classification_downtime ?? '').trim() || 'Прочее');
  const delay = body.sound_delay_minutes === '' ? 10 : Number(body.sound_delay_minutes ?? 10);
  const melody = String(body.melody ?? '').trim();
  const dutyId = body.call_duty === true && body.id_duty_sip_external ? Number(body.id_duty_sip_external) : null;
  if (!title) return failure(400, 'Не указано название простоя');
  if (title.length > 255) return failure(400, 'Название простоя длиннее 255 символов');
  if (code.length > 50) return failure(400, 'Код простоя длиннее 50 символов');
  if (!DOWNTIME_TYPES.some((item) => item.value === classification)) {
    return failure(400, `Неизвестная классификация простоя: ${body.classification_downtime}`);
  }
  if (!Number.isInteger(delay) || delay < 0 || delay > 2147483647) {
    return failure(400, 'Интервал звука - целое число минут, не меньше нуля');
  }
  if (melody && !DOWNTIME_SOUNDS.some((sound) => sound.name === melody)) return failure(400, `Неизвестный звук: ${melody}`);
  if (body.call_duty !== undefined && typeof body.call_duty !== 'boolean') return failure(400, 'call_duty должен быть true или false');
  if (dutyId !== null && !validId(dutyId)) return failure(400, `Некорректный id дежурного: ${body.id_duty_sip_external}`);

  if (editing && !validId(body.id)) return failure(400, 'Некорректный id простоя');
  const existing = editing ? find(data.stopDirectory, body.id) : null;
  if (editing && !existing) return failure(404, 'Простой не найден в справочнике');
  const others = data.stopDirectory.filter((row) => row !== existing);
  if (others.some((row) => row.title.toLowerCase() === title.toLowerCase())) return failure(409, 'Простой с таким названием уже есть');
  if (code && others.some((row) => row.code?.toLowerCase() === code.toLowerCase())) return failure(409, 'Простой с таким кодом уже есть');
  const row = existing ?? { id: nextId(data.stopDirectory), points: [], ...created(data) };
  Object.assign(row, {
    title, code, classification_downtime: mgcStored[classification] ?? classification,
    sound_delay_minutes: delay, melody, call_duty: body.call_duty === true, id_duty_sip_external: dutyId,
    ...(editing ? updated(data) : {}),
  });
  if (!editing) data.stopDirectory.push(row);
  persist();
  return respond(editing ? 200 : 201, downtimeRow(row));
}

function deleteDowntime(data, body, persist) {
  if (!validId(body.id)) return failure(400, 'Некорректный id простоя');
  const row = find(data.stopDirectory, body.id);
  if (!row) return failure(404, 'Простой не найден в справочнике');
  const points = row.points.filter((point) => point.point_active)
    .map(({ point_id, area_title }) => ({ point_id, area_title }));
  if (points.length) return failure(409, 'Простой сейчас идёт - сначала завершите его на точках', { points });
  data.stopDirectory = data.stopDirectory.filter((item) => item !== row);
  persist();
  return { ...success('Простой удалён'), removed_from_points: row.points.length };
}

function listScheduleAreas(data) {
  return data.workstations.map((station) => {
    const schedule = data.schedules.find((item) => item.areas.some((area) => equalId(area.id_area, station.id)));
    return { id: station.id, area_title: station.title, id_schedule: schedule?.id ?? null, schedule_title: schedule?.title ?? null };
  });
}

function saveSchedule(data, body, editing, persist) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) return failure(400, 'Название графика обязательно');
  if (!Array.isArray(body.items) || !body.items.length) return failure(400, 'В графике должна быть хотя бы одна смена');
  if (editing && !validId(body.id)) return failure(400, 'Некорректный id графика');
  const schedule = editing ? find(data.schedules, body.id) : null;
  if (editing && !schedule) return failure(404, 'График не найден');
  if (body.area_ids != null && !Array.isArray(body.area_ids)) return failure(400, 'area_ids должен быть списком');
  const areaIds = body.area_ids || [];
  if (areaIds.some((id) => !validId(id))) return failure(400, 'Некорректный id участка');
  const ids = new Set(areaIds.map(Number));
  const areas = data.workstations.filter((station) => ids.has(station.id))
    .map((station) => ({ id_area: station.id, area_title: station.title }));
  if (areas.length !== ids.size) return failure(400, 'Указаны неизвестные участки');
  const items = [];
  let newItemId = nextId(data.schedules.flatMap((item) => item.items));
  for (const raw of body.items) {
    if (!raw || typeof raw !== 'object') return failure(400, 'Некорректные данные смены');
    if (!scheduleTimePattern.test(raw.time_start) || !scheduleTimePattern.test(raw.time_end)) {
      return failure(400, `Строка ${items.length + 1}: проверьте время начала и окончания смены`);
    }
    const timeStart = raw.time_start.slice(0, 5);
    const timeEnd = raw.time_end.slice(0, 5);
    if (timeStart === timeEnd) return failure(400, `Строка ${items.length + 1}: время начала и окончания совпадают`);
    if (raw.days_of_week != null && (!Array.isArray(raw.days_of_week) ||
      raw.days_of_week.some((day) => ![1, 2, 3, 4, 5, 6, 7].includes(Number(day))))) {
      return failure(400, `Строка ${items.length + 1}: дни недели - числа от 1 (пн) до 7 (вс)`);
    }
    const existing = schedule?.items.find((item) => equalId(item.id, raw.id));
    if (editing && raw.id != null && !existing) return failure(400, 'Смена не принадлежит этому графику');
    items.push({ id: existing?.id ?? newItemId++, shift: Number(raw.shift), time_start: timeStart, time_end: timeEnd,
      days_of_week: raw.days_of_week?.length ? [...new Set(raw.days_of_week.map(Number))].sort() : null });
  }
  if (new Set(items.map((item) => item.id)).size !== items.length) return failure(400, 'Одна и та же смена передана дважды');
  const itemConflicts = findItemConflicts(items);
  if (itemConflicts.length) return failure(400, itemConflicts.join('; '));
  const otherSchedules = data.schedules.filter((item) => item !== schedule);
  if (otherSchedules.some((item) => item.title.toLowerCase() === title.toLowerCase())) {
    return failure(409, 'График с таким названием уже есть');
  }
  const conflicts = otherSchedules.flatMap((item) => item.areas.filter((area) => ids.has(area.id_area))
    .map((area) => ({ ...area, id_schedule: item.id, schedule_title: item.title })))
    .sort((a, b) => a.area_title.localeCompare(b.area_title, 'ru'));
  if (conflicts.length && body.move_areas !== true) {
    const list = conflicts.map((area) => `${area.area_title} («${area.schedule_title}»)`).join(', ');
    return failure(409, `Участки уже назначены другим графикам: ${list}`, { conflicts });
  }
  for (const other of otherSchedules) other.areas = other.areas.filter((area) => !ids.has(area.id_area));
  const next = schedule ?? { id: nextId(data.schedules), ...created(data) };
  Object.assign(next, { title, items, areas, ...(editing ? updated(data) : {}) });
  if (!editing) data.schedules.push(next);
  persist();
  return respond(editing ? 200 : 201, next);
}

function deleteSchedule(data, body, persist) {
  if (!validId(body.id)) return failure(400, 'Некорректный id графика');
  const schedule = find(data.schedules, body.id);
  if (!schedule) return failure(404, 'График не найден');
  if (schedule.areas.length && body.unassign_areas !== true) {
    const areas = [...schedule.areas].sort((a, b) => a.area_title.localeCompare(b.area_title, 'ru'));
    const list = areas.map((area) => area.area_title).join(', ');
    return failure(409, `График назначен участкам: ${list}. Подтвердите удаление`, { areas });
  }
  data.schedules = data.schedules.filter((item) => item !== schedule);
  persist();
  return success('График удалён');
}

export function dayOpen(data, id) {
  if (!validId(id)) return failure(400, 'Некорректный id участка');
  const station = find(data.workstations, id);
  if (!station) return failure(404, 'Участок не найден');
  const hasSchedule = data.schedules.some((schedule) => schedule.areas.some((area) => equalId(area.id_area, id)));
  return {
    area_id: station.id, enabled: false, mode: 'day_start', open_time: '00:01', lead_minutes: 60,
    updated_at: null, updated_by: null, ...station.dayOpen,
    locked: null, warnings: hasSchedule ? [] : ['Участку не назначен график смен - смены открываться не будут'],
  };
}

function saveDayOpen(data, body, persist) {
  const { area_id: id, enabled, mode, open_time: openTime, lead_minutes: leadMinutes } = body;
  const current = dayOpen(data, id);
  if (!current.area_id) return current;
  if (enabled === undefined && mode === undefined && openTime === undefined && leadMinutes === undefined) {
    return failure(400, 'Не передано ни одного поля: enabled, mode, open_time, lead_minutes');
  }
  if (enabled !== undefined && typeof enabled !== 'boolean') return failure(400, 'enabled должен быть true или false');
  if (mode !== undefined && !['day_start', 'before_start'].includes(mode)) {
    return failure(400, 'Режим открытия смен - один из: day_start, before_start');
  }
  if (openTime !== undefined && !timePattern.test(openTime)) return failure(400, 'Время открытия смен - в формате ЧЧ:ММ');
  if (leadMinutes !== undefined && (!Number.isInteger(leadMinutes) || leadMinutes < 1 || leadMinutes > 1440)) {
    return failure(400, 'Интервал до начала смены - целое число минут от 1 до 1440');
  }
  const station = find(data.workstations, id);
  const next = {
    enabled: enabled ?? current.enabled, mode: mode ?? current.mode,
    open_time: openTime ?? current.open_time, lead_minutes: leadMinutes ?? current.lead_minutes,
  };
  if (!station.dayOpen || Object.keys(next).some((key) => next[key] !== current[key])) {
    station.dayOpen = { ...next, ...updated(data) };
    persist();
  }
  return dayOpen(data, id);
}

export function administrationHandlers(getData, persist) {
  return {
    '/downtime-directory/list': () => getData().stopDirectory.map(downtimeRow),
    '/downtime-directory/create': (body) => saveDowntime(getData(), body, false, persist),
    '/downtime-directory/update': (body) => saveDowntime(getData(), body, true, persist),
    '/downtime-directory/delete': (body) => deleteDowntime(getData(), body, persist),
    '/shift-schedule/list': () => getData().schedules,
    '/shift-schedule/areas': () => listScheduleAreas(getData()),
    '/shift-schedule/create': (body) => saveSchedule(getData(), body, false, persist),
    '/shift-schedule/update': (body) => saveSchedule(getData(), body, true, persist),
    '/shift-schedule/delete': (body) => deleteSchedule(getData(), body, persist),
    '/shift-schedule/day-open/save': (body) => saveDayOpen(getData(), body, persist),
  };
}
