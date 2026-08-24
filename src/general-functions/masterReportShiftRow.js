/**
 * Поиск строки смены в отчёте мастера (`getShift2Area_shift`) —
 * те же `time_downtime` / `time_downtime_plan`, что в ячейках таблицы.
 */

/**
 * @param {unknown} value
 * @returns {Array<any>}
 */
export function asList(value) {
	if (Array.isArray(value)) {
		return value
	}
	if (value == null) {
		return []
	}
	return [value]
}

/**
 * Календарная дата в локальной зоне, YYYY-MM-DD.
 * @param {unknown} value
 * @returns {string}
 */
export function toLocalYmd(value) {
	const date = value instanceof Date ? value : new Date(value)
	if (Number.isNaN(date.getTime())) {
		return ""
	}
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, "0")
	const day = String(date.getDate()).padStart(2, "0")
	return `${year}-${month}-${day}`
}

/**
 * ISO-неделя и год недели по локальной календарной дате.
 * @param {unknown} value
 * @returns {{week: number, year: number}|null}
 */
export function getIsoWeekAndYear(value) {
	const date = value instanceof Date ? value : new Date(value)
	if (Number.isNaN(date.getTime())) {
		return null
	}
	const utc = new Date(
		Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
	)
	const dayNum = utc.getUTCDay() || 7
	utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
	const year = utc.getUTCFullYear()
	const yearStart = new Date(Date.UTC(year, 0, 1))
	const week = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7)
	return { week, year }
}

/**
 * Сначала точный номер недели, затем соседние (±1).
 * @param {unknown} weeks
 * @param {number} weekNumber
 * @returns {Array<Object>}
 */
export function pickWeekCandidates(weeks, weekNumber) {
	const list = asList(weeks)
	const target = Number(weekNumber)
	if (!Number.isFinite(target)) {
		return []
	}
	const rank = (row) => {
		const week = Number(row?.week)
		if (week === target) {
			return 0
		}
		if (week === target - 1 || week === target + 1) {
			return 1
		}
		return 2
	}
	return list
		.filter((row) => rank(row) < 2)
		.sort((a, b) => rank(a) - rank(b))
}

/**
 * @param {unknown} days
 * @param {unknown} shiftDate
 * @returns {Object|null}
 */
export function findDayRow(days, shiftDate) {
	const ymd = toLocalYmd(shiftDate)
	if (!ymd) {
		return null
	}
	return asList(days).find((row) => toLocalYmd(row?.date) === ymd) || null
}

/**
 * @param {unknown} shifts
 * @param {string|number} shiftId
 * @returns {Object|null}
 */
export function findShiftRow(shifts, shiftId) {
	const id = String(shiftId)
	return asList(shifts).find((row) => String(row?.id) === id) || null
}

/**
 * @typedef {Object} MasterReportShiftApi
 * @property {(payload: {areaId: string|number, year: number|string}) => Promise<unknown>} getWeeks
 * @property {(payload: {weekId: string|number, areaId: string|number}) => Promise<unknown>} getDaysForWeek
 * @property {(payload: {dayId: string|number, areaId: string|number}) => Promise<unknown>} getShiftsForDay
 * @property {(payload: {date: string, areaId: string|number}) => Promise<unknown>} [getShiftsForDayByDate]
 */

/**
 * Находит строку смены из иерархии отчёта мастера.
 * Если известен `dayId` — один запрос смен дня. Иначе пробуем дату, затем ISO-неделю.
 *
 * @param {MasterReportShiftApi} api
 * @param {{
 *   shiftId: string|number,
 *   areaId: string|number,
 *   shiftDate?: unknown,
 *   dayId?: string|number|null,
 * }} params
 * @returns {Promise<Object|null>}
 */
export async function resolveMasterReportShiftRow(api, params) {
	const shiftId = params?.shiftId
	const areaId = params?.areaId
	const shiftDate = params?.shiftDate
	const dayId = params?.dayId

	if (shiftId == null || shiftId === "" || areaId == null || areaId === "") {
		return null
	}

	if (dayId != null && dayId !== "") {
		return findShiftRow(await api.getShiftsForDay({ dayId, areaId }), shiftId)
	}

	if (shiftDate && typeof api.getShiftsForDayByDate === "function") {
		const ymd = toLocalYmd(shiftDate)
		if (ymd) {
			try {
				const found = findShiftRow(
					await api.getShiftsForDayByDate({ date: ymd, areaId }),
					shiftId
				)
				if (found) {
					return found
				}
			} catch (_) {
				/* `day` может не поддерживаться — идём через неделю */
			}
		}
	}

	if (!shiftDate) {
		return null
	}

	const iso = getIsoWeekAndYear(shiftDate)
	if (!iso) {
		return null
	}

	const weeks = await api.getWeeks({ areaId, year: iso.year })
	for (const weekRow of pickWeekCandidates(weeks, iso.week)) {
		if (weekRow?.id == null) {
			continue
		}
		const dayRow = findDayRow(
			await api.getDaysForWeek({ weekId: weekRow.id, areaId }),
			shiftDate
		)
		if (dayRow?.id == null) {
			continue
		}
		const found = findShiftRow(
			await api.getShiftsForDay({ dayId: dayRow.id, areaId }),
			shiftId
		)
		if (found) {
			return found
		}
	}

	return null
}
