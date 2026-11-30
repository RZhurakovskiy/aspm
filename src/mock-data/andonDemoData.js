export const DEMO_DATA_VERSION = '2026-11-30.1';
export const DEMO_TIME_ZONE = 'Europe/Moscow';
export const DEMO_DEFAULT_DATE = '2026-11-30';

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

export const layouts = [
  { id: 901, title: 'Штамповка панелей', description: 'Наружные панели дверей, крыльев и крыши' },
  { id: 902, title: 'Сварка кузовов', description: 'Сборка основания и роботизированная точечная сварка' },
  { id: 903, title: 'Окраска кузовов', description: 'Нанесение покрытия и контроль поверхности' },
  { id: 904, title: 'Сборка салона', description: 'Монтаж приборной панели и элементов интерьера' },
  { id: 905, title: 'Финальная сборка', description: 'Контроль затяжки и проверка автомобиля перед выпуском' },
];

export const workstations = [
  { id: 9011, layoutId: 901, title: 'Прессовая линия П‑01', x: 27, y: 45 },
  { id: 9012, layoutId: 901, title: 'Контроль геометрии П‑02', x: 72, y: 64 },
  { id: 9021, layoutId: 902, title: 'Роботы сварки С‑01', x: 27, y: 45 },
  { id: 9022, layoutId: 902, title: 'Контроль кузова С‑02', x: 72, y: 64 },
  { id: 9031, layoutId: 903, title: 'Окрасочная камера О‑01', x: 27, y: 45 },
  { id: 9032, layoutId: 903, title: 'Контроль покрытия О‑02', x: 72, y: 64 },
  { id: 9041, layoutId: 904, title: 'Монтаж панели И‑01', x: 27, y: 45 },
  { id: 9042, layoutId: 904, title: 'Контроль интерьера И‑02', x: 72, y: 64 },
  { id: 9051, layoutId: 905, title: 'Пост затяжки Ф‑01', x: 27, y: 45 },
  { id: 9052, layoutId: 905, title: 'Стенд проверки Ф‑02', x: 72, y: 64 },
];

export const vehicleModels = [
  { id: 101, title: 'Север А27', article: 'DMO27001', body: 'Седан', color: '#5579b4' },
  { id: 102, title: 'Рубеж К42', article: 'DMO42002', body: 'Кроссовер', color: '#729971' },
  { id: 103, title: 'Вектор F18', article: 'DMO18003', body: 'Фургон', color: '#9a795d' },
];

export const people = [
  { id: 801, fullname: 'Андрей Берестов', role: 'мастер' },
  { id: 802, fullname: 'Елена Ветрова', role: 'мастер' },
  { id: 803, fullname: 'Максим Лесков', role: 'оператор' },
  { id: 804, fullname: 'Ольга Речная', role: 'оператор' },
];

export const qualityReasons = [
  { id: 301, layoutId: 901, scrap: 'Трещина на кромке', rework: 'Удаление заусенца' },
  { id: 302, layoutId: 902, scrap: 'Непровар точки', rework: 'Повторная сварка' },
  { id: 303, layoutId: 903, scrap: 'Включение пыли в покрытии', rework: 'Локальная полировка' },
  { id: 304, layoutId: 904, scrap: 'Повреждение облицовки', rework: 'Замена клипсы' },
  { id: 305, layoutId: 905, scrap: 'Деформация крепления', rework: 'Повторная проверка момента' },
];

export const downtimeTypes = [
  { id: 'planned', title: 'Плановый', storedType: 'Ппр', mgcType: '(Плановый) ППР' },
  { id: 'unplanned', title: 'Внеплановый', storedType: 'Развитие', mgcType: 'Простой по логистике мин.' },
  { id: 'emergency', title: 'Аварийный', storedType: 'Аварийный простой', mgcType: 'Технический простой мин.' },
];

const stopReasons = {
  901: ['Плановая смена штампа', 'Ожидание рулона металла', 'Сбой привода подачи заготовок'],
  902: ['Плановая замена электродов', 'Ожидание подрамников', 'Робот сварки не вышел из цикла'],
  903: ['Промывка окрасочного контура', 'Ожидание партии грунта', 'Сбой подачи воздуха в камеру'],
  904: ['Проверка монтажной оснастки', 'Ожидание комплектации', 'Остановка подъёмника панели'],
  905: ['Калибровка инструмента', 'Ожидание разрешения ОТК', 'Сбой связи контрольного стенда'],
};

export function getDemoDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: DEMO_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = (type) => parts.find((part) => part.type === type).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function addDemoDays(date, days) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function addMinutes(instant, minutes) {
  return new Date(Date.parse(instant) + minutes * MINUTE_MS).toISOString();
}

export function createAndonDemoData(date = DEMO_DEFAULT_DATE) {
  const now = new Date(`${date}T23:40:00+03:00`).toISOString();
  const dates = [addDemoDays(date, -2), addDemoDays(date, -1), date];
  const shifts = [];
  const modelRuns = [];
  const qualityEvents = [];
  const downtimeEvents = [];

  workstations.forEach((station, stationIndex) => {
    const quality = qualityReasons.find((reason) => reason.layoutId === station.layoutId);
    dates.forEach((shiftDate, dayIndex) => {
      [1, 2].forEach((number) => {
        const id = station.id * 100 + dayIndex * 2 + number;
        const start = new Date(`${shiftDate}T${number === 1 ? '08' : '20'}:00:00+03:00`).toISOString();
        const active = shiftDate === date && number === 2;
        const shift = {
          id, layoutId: station.layoutId, workstationId: station.id, date: shiftDate, number,
          start, end: addMinutes(start, 720), status: active ? 'open' : 'closed',
          masterId: number === 1 ? 801 : 802, operatorId: number === 1 ? 803 : 804,
        };
        shifts.push(shift);

        [0, 1].forEach((index) => {
          const model = vehicleModels[(stationIndex + dayIndex + index) % vehicleModels.length];
          const runId = id * 10 + index + 1;
          const planned = 98 - stationIndex * 2 + index * 8;
          const input = active ? 29 + stationIndex + index * 7 : planned + dayIndex - number;
          const scrap = 1 + (stationIndex + dayIndex + index) % 3;
          const rework = 2 + (stationIndex + number + index) % 3;
          const runStart = addMinutes(start, index * (active ? 95 : 340));
          const isActive = active && index === 1;
          modelRuns.push({
            id: runId, shiftId: id, modelId: model.id, planned, input, good: input - scrap - rework,
            start: runStart, end: isActive ? null : addMinutes(start, (index + 1) * (active ? 95 : 340)),
          });
          qualityEvents.push(
            { id: runId * 10 + 1, runId, kind: 'scrap', quantity: scrap, title: quality.scrap, at: addMinutes(runStart, 22) },
            { id: runId * 10 + 2, runId, kind: 'nrft', quantity: rework, title: quality.rework, at: addMinutes(runStart, 40) },
          );

          downtimeTypes.forEach((type, typeIndex) => {
            const ongoing = isActive && station.id === 9021 && type.id === 'emergency';
            const eventStart = ongoing ? addMinutes(now, -18) : addMinutes(runStart, 5 + typeIndex * 25);
            const duration = 8 + (stationIndex + dayIndex + typeIndex * 3) % 10;
            downtimeEvents.push({
              id: runId * 10 + typeIndex + 1, runId, type: type.id,
              title: stopReasons[station.layoutId][typeIndex], start: eventStart,
              end: ongoing ? null : addMinutes(eventStart, duration),
            });
          });
        });
      });
    });
  });

  return {
    version: DEMO_DATA_VERSION, date, now, layouts, workstations, vehicleModels, people, qualityReasons,
    downtimeTypes, shifts, modelRuns, qualityEvents, downtimeEvents,
  };
}

export function getDowntimeMinutes(event, now) {
  return Math.round((Date.parse(event.end || now) - Date.parse(event.start)) / MINUTE_MS);
}

export function summarizeRuns(data, runs) {
  const ids = new Set(runs.map((run) => run.id));
  const totals = { planned: 0, input: 0, good: 0, scrap: 0, rework: 0, stops: 0, stopMinutes: 0 };
  for (const run of runs) {
    totals.planned += run.planned;
    totals.input += run.input;
    totals.good += run.good;
  }
  for (const event of data.qualityEvents) {
    if (ids.has(event.runId)) totals[event.kind === 'scrap' ? 'scrap' : 'rework'] += event.quantity;
  }
  for (const event of data.downtimeEvents) {
    if (!ids.has(event.runId)) continue;
    totals.stops += 1;
    totals.stopMinutes += getDowntimeMinutes(event, data.now);
  }
  return totals;
}
