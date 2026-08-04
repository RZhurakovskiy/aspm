/**
 * Расширенный доступ оператора (роль «сотрудник») на участке BRL6:
 * смена круга и распределение времени простоев в интерфейсе смены.
 */

export function normalizeAreaTitleKey(areaTitle) {
	if (areaTitle == null || areaTitle === '') return ''
	return String(areaTitle).trim().toLowerCase().replace(/\s+/g, '')
}

/** Участок BRL6 — по подписи area_title (не по layout / flag_18_way в одиночку). */
export function isBrl6AreaTitle(areaTitle) {
	const key = normalizeAreaTitleKey(areaTitle)
	if (!key) return false
	return key === 'brl6' || key.includes('brl6')
}

/**
 * @param {{ role?: string, areaTitle?: string, flag18Way?: boolean }} params
 */
export function canBrl6OperatorExtendedShiftAccess({
	role,
	areaTitle,
	flag18Way,
}) {
	if (role !== 'сотрудник') return false
	if (!flag18Way) return false
	return isBrl6AreaTitle(areaTitle)
}
