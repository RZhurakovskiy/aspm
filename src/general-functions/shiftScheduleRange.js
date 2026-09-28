/**
 * Границы смены по графику смен - "08:00–16:00" - из полей смены отчёта мастера
 * shift_schedule_datetime_start / shift_schedule_datetime_end (моменты времени, ISO).
 * Показываются в местном времени браузера: пользователь сидит на той же площадке.
 * Смена не под графиком - пустая строка.
 */
export function formatScheduleRange(shiftItem) {
	const start = toTime(shiftItem?.shift_schedule_datetime_start)
	const end = toTime(shiftItem?.shift_schedule_datetime_end)
	return start && end ? `${start}–${end}` : ""
}

function toTime(value) {
	if (!value) return ""
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return ""
	const pad = number => String(number).padStart(2, "0")
	return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}
