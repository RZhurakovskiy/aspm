/**
 * Смены графика на ленте недели - чистые функции для экрана "Управление сменами"
 * (views/Andon/ShiftSchedule.vue).
 *
 * Правило графика: смены не пересекаются на ленте недели. День недели - календарный день
 * НАЧАЛА смены; смена может перейти на следующий день (вт 22:00 -> ср 06:00), и тогда в среду
 * следующая смена может начинаться только с 06:00. Смены встык не пересекаются. Дни не
 * выбраны (days_of_week = null) - смена идёт каждый день, то есть считается за все 7 дней.
 * Номер смены - только 1, 2 или 3, и в один день он не повторяется: в дне не больше трёх смен.
 *
 * itemIntervals и findItemConflicts - порт серверной проверки
 * (pc_andon_backend/modules/shift_schedule/validation.js), тексты ошибок те же: экран показывает
 * пересечение сразу, а не после ответа сервера. При изменении правил менять в обоих местах.
 *
 * Смена здесь - в виде запроса к API: { shift, time_start, time_end, days_of_week }.
 */

const MINUTES_IN_DAY = 24 * 60;
const MINUTES_IN_WEEK = 7 * MINUTES_IN_DAY;
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];
const DAY_TITLES = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

/** Допустимые номера смен (как andon_master_workplace.shift.shift) - тот же список на сервере. */
export const SHIFT_NUMBERS = [1, 2, 3];

/** "ЧЧ:ММ[:СС]" -> минуты от начала суток, null - время не заполнено. */
export function timeToMinutes(time) {
  const match = typeof time === "string" ? time.match(/^(\d{2}):(\d{2})/) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Минуты (любые, по кругу суток) -> "ЧЧ:ММ". */
export function minutesToTime(minutes) {
  const total = ((minutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export function dayTitle(day) {
  return DAY_TITLES[day - 1];
}

function daysOf(item) {
  return item.days_of_week && item.days_of_week.length ? item.days_of_week : ALL_DAYS;
}

/** Смена с заполненным временем и ненулевой длительностью - только такие участвуют в расчётах. */
function isComplete(item) {
  const start = timeToMinutes(item.time_start);
  const end = timeToMinutes(item.time_end);
  return start !== null && end !== null && start !== end;
}

/** Отрезок [from, from + duration) на ленте недели; переход вс -> пн режется на два. */
function weekIntervals(day, from, duration, item) {
  const to = from + duration;
  if (to <= MINUTES_IN_WEEK) return [{ day, from, to, item }];
  return [
    { day, from, to: MINUTES_IN_WEEK, item },
    { day, from: 0, to: to - MINUTES_IN_WEEK, item },
  ];
}

/**
 * Интервалы смены в минутах от начала недели (пн 00:00), по одному на каждый день начала.
 * Окончание меньше начала - смена переходит через полночь.
 */
export function itemIntervals(item) {
  const start = timeToMinutes(item.time_start);
  const end = timeToMinutes(item.time_end);
  const duration = end > start ? end - start : end + MINUTES_IN_DAY - start;

  return daysOf(item).flatMap((day) =>
    weekIntervals(day, (day - 1) * MINUTES_IN_DAY + start, duration, item)
  );
}

function describeItem(item) {
  return `смена ${item.shift} (${item.time_start}–${item.time_end})`;
}

/**
 * Противоречия внутри графика: недопустимый номер смены, один номер смены дважды в один день
 * и пересечение смен по времени. Смены с незаполненным временем в сравнении не участвуют.
 * @returns {string[]} сообщения, пустой массив - противоречий нет
 */
export function findItemConflicts(items) {
  const complete = items.filter(isComplete);
  const intervals = complete.map(itemIntervals);
  // номер строки - по исходному списку: так строки пронумерованы на экране и на сервере
  const conflicts = items
    .map((item, index) =>
      SHIFT_NUMBERS.includes(item.shift)
        ? null
        : `Строка ${index + 1}: номер смены ${item.shift} недопустим - в дне могут быть только смены 1, 2 и 3`
    )
    .filter(Boolean);

  for (let i = 0; i < complete.length; i += 1) {
    for (let j = i + 1; j < complete.length; j += 1) {
      const a = complete[i];
      const b = complete[j];

      if (a.shift === b.shift) {
        const daysB = new Set(daysOf(b));
        const commonDay = daysOf(a).find((day) => daysB.has(day));
        if (commonDay !== undefined) {
          conflicts.push(`Смена ${a.shift} задана дважды на ${dayTitle(commonDay)}`);
          continue;
        }
      }

      const overlap = intervals[i].find((x) =>
        intervals[j].some((y) => x.from < y.to && y.from < x.to)
      );
      if (overlap) {
        conflicts.push(
          `Смены пересекаются: ${describeItem(a)} и ${describeItem(b)} (${dayTitle(overlap.day)})`
        );
      }
    }
  }
  return conflicts;
}

/**
 * Где по умолчанию встаёт смена, добавляемая после previous: с момента её окончания. Если
 * previous перешла через полночь (или закончилась ровно в 00:00), это уже следующий день -
 * дни сдвигаются (вт -> ср, вс -> пн). "Каждый день" остаётся "каждый день".
 * @returns {{ timeStart: string, days: number[]|null }}
 */
export function nextItemPlacement(previous) {
  const start = timeToMinutes(previous.time_start);
  const end = timeToMinutes(previous.time_end);
  const days = previous.days_of_week && previous.days_of_week.length ? previous.days_of_week : null;
  const crossesMidnight = start !== null && end !== null && end <= start;

  return {
    timeStart: minutesToTime(end ?? 0),
    days:
      days && crossesMidnight
        ? days.map((day) => (day % 7) + 1).sort((a, b) => a - b)
        : days,
  };
}

/**
 * Сколько минут свободно начиная с точки from на ленте недели (лента замкнута: после вс идёт пн).
 * @returns {{ free: number, blockedBy: object|null }} free = 0 - точка занята интервалом blockedBy
 */
function freeMinutesFrom(from, busy) {
  let free = MINUTES_IN_WEEK;
  let blockedBy = null;

  for (const interval of busy) {
    if (interval.from <= from && from < interval.to) {
      return { free: 0, blockedBy: interval };
    }
    // расстояние вперёд по кругу недели до начала занятого интервала
    const distance = (interval.from - from + MINUTES_IN_WEEK) % MINUTES_IN_WEEK;
    if (distance < free) {
      free = distance;
      blockedBy = interval;
    }
  }
  return { free, blockedBy };
}

/**
 * Свободное место для новой смены в заданные дни (null / пусто - каждый день): время начала,
 * при котором смена не пересекается с остальными ВО ВСЕ эти дни сразу.
 *
 * Сначала пробуется preferredStart, затем окончания занятых интервалов - в порядке удаления от
 * preferredStart вперёд по кругу суток. Длительность - minutes, а если свободный промежуток
 * короче - на весь промежуток.
 *
 * @param {object[]} items - остальные смены графика
 * @param {number[]|null} days - дни начала новой смены
 * @param {string} preferredStart - "ЧЧ:ММ"
 * @param {number} minutes - желаемая длительность
 * @returns {{ timeStart: string, timeEnd: string } | { blockedBy: { day: number, timeStart: string, timeEnd: string } }}
 */
export function findFreeSlot(items, days, preferredStart, minutes) {
  const busy = items.filter(isComplete).flatMap(itemIntervals);
  const startDays = days && days.length ? days : ALL_DAYS;
  const preferred = timeToMinutes(preferredStart) ?? 0;

  const candidates = [
    preferred,
    ...[...new Set(busy.map((interval) => interval.to % MINUTES_IN_DAY))]
      .filter((time) => time !== preferred)
      .sort(
        (a, b) =>
          ((a - preferred + MINUTES_IN_DAY) % MINUTES_IN_DAY) -
          ((b - preferred + MINUTES_IN_DAY) % MINUTES_IN_DAY)
      ),
  ];

  let firstBlock = null;
  for (const time of candidates) {
    let free = minutes;
    for (const day of startDays) {
      const check = freeMinutesFrom((day - 1) * MINUTES_IN_DAY + time, busy);
      if (check.free < free) free = check.free;
      if (check.free === 0) {
        if (!firstBlock) firstBlock = { day, interval: check.blockedBy };
        break;
      }
    }
    if (free > 0) {
      return { timeStart: minutesToTime(time), timeEnd: minutesToTime(time + free) };
    }
  }

  return {
    blockedBy: {
      day: firstBlock.day,
      timeStart: firstBlock.interval.item.time_start,
      timeEnd: firstBlock.interval.item.time_end,
    },
  };
}

/**
 * Номер для новой смены: preferred, а если он в эти дни уже занят - первый свободный из numbers.
 * @returns {number|null} null - в эти дни заняты все номера
 */
export function freeShiftNumber(items, days, preferred, numbers = SHIFT_NUMBERS) {
  const startDays = new Set(days && days.length ? days : ALL_DAYS);
  const taken = new Set(
    items.filter((item) => daysOf(item).some((day) => startDays.has(day))).map((item) => item.shift)
  );
  return [preferred, ...numbers].find((number) => numbers.includes(number) && !taken.has(number)) ?? null;
}
