import { DOWNTIME_TO_API_MAP, DOWNTIME_TYPES } from "@/constants/downTimeTypes"

/**
 * Дополнительные поля простоев из таблицы смены (пропускные формы), которых нет
 * в `DOWNTIME_TYPES`, но которые ShiftInterface показывает отдельными строками.
 */
const EXTRA_UNPLANNED_API_TITLES = ["another_setup", "another_setting"]

/**
 * @param {unknown} value
 * @returns {number}
 */
export function parseDowntimeMinutes(value) {
	if (value == null || value === "" || value === "-") {
		return 0
	}
	if (typeof value === "string" && value.includes("/")) {
		return value.split("/").reduce((sum, part) => {
			return sum + parseDowntimeMinutes(part.trim())
		}, 0)
	}
	const parsed = Number(String(value).replace(",", "."))
	return Number.isFinite(parsed) ? parsed : 0
}

/**
 * @param {string} title
 * @returns {"planned"|"unplanned"}
 */
export function classifyDowntimeKind(title) {
	const normalized = String(title || "")
	if (
		normalized.includes("(Плановый)") ||
		normalized === "Плановый простой"
	) {
		return "planned"
	}
	return "unplanned"
}

/**
 * @param {number} value
 * @returns {number}
 */
function roundToOneDecimal(value) {
	return Math.round(value * 10) / 10
}

/**
 * Строки таблицы смены, из которых считаются итоги без разбивки по видам.
 * Предпочитаем агрегаты `total_result_refract` (колонки «Итого» в ShiftInterface).
 *
 * @param {Object|null|undefined} apiData Ответ `/master_workplace/getModel2Shift`
 * @returns {Array<Object>}
 */
export function extractShiftDowntimeSources(apiData) {
	const totals =
		apiData?.total_result_refract || apiData?.total_result_refract
	if (Array.isArray(totals) && totals.length > 0) {
		return totals
	}
	const rows = apiData?.result_refract || apiData?.result_refract
	return Array.isArray(rows) ? rows : []
}

/**
 * Сумма плановых и неплановых простоев по тем же полям, что строки ShiftInterface,
 * без разбивки по видам (и без разбивки по Серия/Развитие — все итоги складываются).
 *
 * @param {Array<Object>} sources
 * @param {{types?: Array<{title: string, value: string}>, map?: Object}} [options]
 * @returns {{planned: number, unplanned: number}}
 */
export function sumShiftDowntimeTotals(sources, options = {}) {
	const types = options.types || DOWNTIME_TYPES
	const map = options.map || DOWNTIME_TO_API_MAP
	const rows = Array.isArray(sources) ? sources : []

	let planned = 0
	let unplanned = 0

	for (const row of rows) {
		if (!row || typeof row !== "object") {
			continue
		}

		for (const item of types) {
			const mapping = map[item.value]
			if (!mapping?.apiTitle) {
				continue
			}
			const minutes = parseDowntimeMinutes(row[mapping.apiTitle])
			if (classifyDowntimeKind(item.title) === "planned") {
				planned += minutes
			} else {
				unplanned += minutes
			}
		}

		for (const apiTitle of EXTRA_UNPLANNED_API_TITLES) {
			unplanned += parseDowntimeMinutes(row[apiTitle])
		}
	}

	return {
		planned: roundToOneDecimal(planned),
		unplanned: roundToOneDecimal(unplanned),
	}
}

/**
 * Сумма `time_downtime` по строкам детализации (`get_down_time_shift` /
 * `get_down_time_plan_shift`). Это не ячейка таблицы отчёта: сумма событий
 * может быть больше агрегата `getShift2Area_shift`.
 *
 * @param {Array<Object>|null|undefined} rows
 * @returns {number}
 */
export function sumMasterReportDowntimeRows(rows) {
	if (!Array.isArray(rows) || rows.length === 0) {
		return 0
	}
	let total = 0
	for (const row of rows) {
		total += parseDowntimeMinutes(row?.time_downtime)
	}
	return roundToOneDecimal(total)
}

/**
 * Итоги из строки смены отчёта мастера — те же поля, что колонки таблицы.
 * `15947 / 0` без разбивки Серия/Развитие складывается в одно число.
 *
 * @param {Object|null|undefined} row
 * @returns {{planned: number|null, unplanned: number|null}}
 */
export function totalsFromMasterReportShiftRow(row) {
	if (!row || typeof row !== "object") {
		return { planned: null, unplanned: null }
	}
	return {
		planned: roundToOneDecimal(parseDowntimeMinutes(row.time_downtime_plan)),
		unplanned: roundToOneDecimal(parseDowntimeMinutes(row.time_downtime)),
	}
}

/**
 * @param {number|null|undefined} minutes
 * @returns {string}
 */
export function formatDowntimeMinutes(minutes) {
	if (minutes == null || !Number.isFinite(Number(minutes))) {
		return "—"
	}
	const rounded = roundToOneDecimal(Number(minutes))
	const label = Number.isInteger(rounded)
		? String(rounded)
		: rounded.toFixed(1)
	return `${label} мин`
}
