/**
 * Верхняя граница длительности круга (мин), участвующей в распределении минут по формам
 * (время в потоке, пропуски настройка/переход и т.д.).
 */
export const CYCLE_TIME_ALLOCATION_CAP_MIN = 13.5

/**
 * @param {unknown} rawMinutes — фактическое «время круга» (мин)
 * @returns {number} min(raw, 13.5) при положительном числе, иначе 0
 */
export function effectiveCircleMinutesForAllocation(rawMinutes) {
	const t = Number(rawMinutes)
	if (!Number.isFinite(t) || t <= 0) {
		return 0
	}
	return Math.min(t, CYCLE_TIME_ALLOCATION_CAP_MIN)
}
