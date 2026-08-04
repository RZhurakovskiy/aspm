/**
 * Границы смен SNAP (MSK): те же правила, что computeSnapShiftPeriod на backend.
 */

const MSK_TZ_SUFFIX = '+03:00'

function pad2(n) {
	return String(n).padStart(2, '0')
}

/**
 * @param {string|Date|number|null|undefined} dateInput
 * @returns {string|null} YYYY-MM-DD (Europe/Moscow)
 */
export function normalizeDateYmd(dateInput) {
	if (dateInput == null || dateInput === '') return null
	if (typeof dateInput === 'string') {
		const m = dateInput.match(/^(\d{4}-\d{2}-\d{2})/)
		if (m) return m[1]
	}
	const d = new Date(dateInput)
	if (Number.isNaN(d.getTime())) return null
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Europe/Moscow',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).formatToParts(d)
	const y = parts.find(p => p.type === 'year')?.value
	const mo = parts.find(p => p.type === 'month')?.value
	const da = parts.find(p => p.type === 'day')?.value
	if (!y || !mo || !da) return null
	return `${y}-${mo}-${da}`
}

export function addCalendarDaysYmd(ymd, days) {
	const [y, mo, da] = ymd.split('-').map(Number)
	const utc = Date.UTC(y, mo - 1, da + days)
	return new Date(utc).toISOString().slice(0, 10)
}

function mskInstant(ymd, hh, mm) {
	return new Date(`${ymd}T${pad2(hh)}:${pad2(mm)}:00${MSK_TZ_SUFFIX}`)
}

/**
 * @param {{ dateYmd: string, shiftNum: number, timeShiftMinutes: number }} p
 * @returns {{ start: Date, end: Date }}
 */
export function computeSnapShiftPeriod({ dateYmd, shiftNum, timeShiftMinutes }) {
	const ts = Number(timeShiftMinutes)
	const sn = Number(shiftNum)
	if (ts === 480) {
		if (sn === 1) {
			return { start: mskInstant(dateYmd, 6, 45), end: mskInstant(dateYmd, 14, 45) }
		}
		if (sn === 2) {
			return { start: mskInstant(dateYmd, 14, 45), end: mskInstant(dateYmd, 22, 45) }
		}
		if (sn === 3) {
			const next = addCalendarDaysYmd(dateYmd, 1)
			return { start: mskInstant(dateYmd, 22, 45), end: mskInstant(next, 6, 45) }
		}
	}
	if (ts === 720) {
		if (sn === 1) {
			return { start: mskInstant(dateYmd, 6, 45), end: mskInstant(dateYmd, 18, 45) }
		}
		if (sn === 2) {
			const next = addCalendarDaysYmd(dateYmd, 1)
			return { start: mskInstant(dateYmd, 18, 45), end: mskInstant(next, 6, 45) }
		}
	}
	throw new Error(`snap period: неподдерживаемая смена ${sn} / длительность ${ts}`)
}

export function maxShiftsForDuration(timeShiftMinutes) {
	const ts = Number(timeShiftMinutes)
	if (ts === 720) return 2
	return 3
}

/**
 * @param {Date} now
 * @param {Date} start
 * @param {Date} end
 * @returns {number}
 */
export function distanceMsToPeriod(now, start, end) {
	const t = now.getTime()
	const s = start.getTime()
	const e = end.getTime()
	if (t >= s && t < e) return 0
	return Math.min(Math.abs(t - s), Math.abs(t - e))
}

/**
 * @param {{ shift?: string|number, date?: string, time_shift?: string|number, id?: string|number }|null|undefined} row
 */
function shiftRowToCandidate(row, defaultTimeShiftMinutes, now) {
	if (!row) return null
	const ymd = normalizeDateYmd(row.date)
	const sn = Number(row.shift)
	const ts = Number(row.time_shift) || defaultTimeShiftMinutes
	if (!ymd || !Number.isFinite(sn)) return null
	try {
		const { start, end } = computeSnapShiftPeriod({
			dateYmd: ymd,
			shiftNum: sn,
			timeShiftMinutes: ts,
		})
		if (row.id == null || String(row.id).trim() === '') return null
		return {
			shiftId: row.id,
			shiftNum: sn,
			dist: distanceMsToPeriod(now, start, end),
		}
	} catch {
		return null
	}
}

function pickNearestShiftId(candidates) {
	if (!candidates.length) return null
	candidates.sort(
		(a, b) =>
			a.dist - b.dist ||
			Number(a.shiftId) - Number(b.shiftId) ||
			a.shiftNum - b.shiftNum
	)
	const id = candidates[0].shiftId
	return id != null && String(id).trim() !== '' ? String(id) : null
}

/**
 * `id` открытой смены, ближайшей к `now` по календарным границам SNAP.
 * Только записи с полем `id` (открытые смены участка); без id — null.
 *
 * @param {{
 *   now?: Date,
 *   timeShiftMinutes?: number,
 *   openShifts?: Array<{ id?: string|number, shift?: string|number, date?: string, time_shift?: string|number }>,
 *   primaryShift?: { id?: string|number, shift?: string|number, date?: string, time_shift?: string|number }|null,
 * }} opts
 * @returns {string|null}
 */
export function resolveNearestSnapShiftId(opts = {}) {
	const now = opts.now instanceof Date ? opts.now : new Date()
	const timeShiftMinutes = Number(opts.timeShiftMinutes) || 480
	const candidates = []

	const seen = new Set()
	const addRow = row => {
		const idKey =
			row?.id != null
				? `id:${row.id}`
				: `s:${row?.shift}:${normalizeDateYmd(row?.date)}`
		if (seen.has(idKey)) return
		seen.add(idKey)
		const c = shiftRowToCandidate(row, timeShiftMinutes, now)
		if (c) candidates.push(c)
	}

	if (opts.primaryShift) addRow(opts.primaryShift)
	const open = Array.isArray(opts.openShifts) ? opts.openShifts : []
	for (const row of open) addRow(row)

	return pickNearestShiftId(candidates)
}
