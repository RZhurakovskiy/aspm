const STORAGE_PREFIX = "andon.downtimeTypesOrder."

/**
 * @param {string|number} pointId
 * @returns {string}
 */
function storageKey(pointId) {
	return `${STORAGE_PREFIX}${pointId}`
}

/**
 * @param {string|number} pointId
 * @returns {string[]}
 */
export function readSavedDowntimeTypeOrder(pointId) {
	if (pointId == null || pointId === "") {
		return []
	}
	try {
		const raw = localStorage.getItem(storageKey(pointId))
		const parsed = raw ? JSON.parse(raw) : []
		return Array.isArray(parsed) ? parsed.map(String) : []
	} catch (_) {
		return []
	}
}

/**
 * @param {string|number} pointId
 * @param {Array<{id?: string|number}>} items
 */
export function writeSavedDowntimeTypeOrder(pointId, items) {
	if (pointId == null || pointId === "") {
		return
	}
	const ids = (Array.isArray(items) ? items : [])
		.map((item) => item?.id)
		.filter((id) => id != null && id !== "")
		.map(String)
	try {
		localStorage.setItem(storageKey(pointId), JSON.stringify(ids))
	} catch (_) {
		/* quota / private mode */
	}
}

/**
 * Применяет сохранённый порядок к списку типов простоев.
 * Неизвестные id отбрасываются, новые элементы остаются в конце.
 *
 * @param {Array<Object>} items
 * @param {string[]} orderedIds
 * @returns {Array<Object>}
 */
export function applySavedDowntimeTypeOrder(items, orderedIds) {
	const list = Array.isArray(items) ? items.slice() : []
	if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
		return list
	}
	const byId = new Map(list.map((item) => [String(item?.id), item]))
	const result = []
	for (const id of orderedIds) {
		const key = String(id)
		const item = byId.get(key)
		if (item) {
			result.push(item)
			byId.delete(key)
		}
	}
	for (const item of list) {
		if (byId.has(String(item?.id))) {
			result.push(item)
		}
	}
	return result
}
