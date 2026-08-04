/**
 * Подбор строк наработки (area_model_work + data_model) для фиксации брака по
 * тексту плашки рецепта на SNAP_AREA_ID — та же семантика сравнения, что у круга (modelRowMatchesTitle).
 */
import { modelRowMatchesTitle } from "./circleFormRecipeDisplay.js"

/**
 * @param {{ shift_id?: string|number|null }} row
 * @param {string|number|null} shiftId
 */
function rowShiftMatches(row, shiftId) {
	if (row == null || shiftId == null || shiftId === "") return false
	const a = row.shift_id
	if (a == null && a !== 0) return false
	return String(a).trim() === String(shiftId).trim()
}

/**
 * Строки наработки, относящиеся к смене `shiftId`, если у строк есть поле shift_id.
 * Если ни у кого shift_id нет — возвращается полный входной массив (ответ API без фильтра).
 * @param {Array<Record<string, any>>} modelWorkRows
 * @param {string|number|null} shiftId
 * @returns {Array<Record<string, any>>}
 */
export function filterModelWorkByShift(modelWorkRows, shiftId) {
	if (!Array.isArray(modelWorkRows) || modelWorkRows.length === 0) return []
	if (shiftId == null || shiftId === "") return modelWorkRows
	const anySid = modelWorkRows.some(r => r && r.shift_id != null && String(r.shift_id) !== "")
	if (!anySid) return modelWorkRows
	return modelWorkRows.filter(r => rowShiftMatches(r, shiftId))
}

/**
 * @param {string|null|undefined} bannerLabel — как на плашке (already computed display)
 */
export function findModelWorksMatchingRecipeBanner(modelWorkRows, bannerLabel) {
	const label =
		bannerLabel != null && String(bannerLabel).trim() !== ""
			? String(bannerLabel).trim()
			: ""
	if (!label || label === "—") return []

	const matched = []
	for (const row of modelWorkRows) {
		const dm = row?.data_model
		if (!dm || dm.model == null || String(dm.model).trim() === "") continue
		if (modelRowMatchesTitle(dm, label)) matched.push(row)
	}
	return matched
}

/**
 * Есть ли в списке наработки смены модель, совпадающая с подписью плашки рецепта.
 * @param {Array<Record<string, any>>} modelWorkRows
 * @param {string|null|undefined} bannerLabel
 * @returns {boolean}
 */
export function isRecipeInShiftModelList(modelWorkRows, bannerLabel) {
	return findModelWorksMatchingRecipeBanner(modelWorkRows, bannerLabel).length > 0
}
