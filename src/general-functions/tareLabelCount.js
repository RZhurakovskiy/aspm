/**
 * Бирки тары для моделей в наработке (кнопки «Стандартная тара» / «Нестандартная тара»
 * на ProductionPanel). На бирке — модель, штрихкод артикула и количество штук в таре:
 * - стандартная тара — количество из справочника артикула (`standard_tare_qty`, задаётся
 *   на экране «Администрирование моделей и артиклей»);
 * - нестандартная тара — количество вводит оператор при печати.
 */

/** @typedef {'standard'|'non_standard'} TareType */

function tareSource(model) {
	return {
		...(model || {}),
		...((model && model.data_model) || {}),
	}
}

/** Целое > 0 или null. */
function toQty(value) {
	if (value == null || String(value).trim() === "") return null
	const qty = Number(String(value).trim())
	return Number.isInteger(qty) && qty > 0 ? qty : null
}

/**
 * Ключ модели в наработке — для ввода количества нестандартной тары и `:key` бирки.
 * @param {Object} model
 * @param {number} index
 * @returns {string}
 */
export function tareModelKey(model, index) {
	const source = tareSource(model)
	return String(model?.model_work_id ?? model?.id ?? source.id ?? index)
}

/**
 * @param {Object} model - модель в наработке (строка area_model_work с `data_model`)
 * @returns {number|null} id модели на смене (andon_master_workplace.model.id) — для журнала печати
 */
export function tareModelWorkId(model) {
	const id = Number(model?.model_work_id ?? model?.data_model?.id)
	return Number.isSafeInteger(id) && id > 0 ? id : null
}

/**
 * @param {Object} [model]
 * @returns {number|null} Штук в стандартной таре по справочнику артикула, null — не задано
 */
export function getStandardTareQty(model) {
	return toQty(tareSource(model).standard_tare_qty)
}

/**
 * Бирка на каждую модель в наработке.
 * @param {Array<Object>} [models] - модели в наработке
 * @param {TareType} tareType
 * @param {Object<string, string|number>} [enteredQty] - количество, введённое оператором
 *   для нестандартной тары, по `tareModelKey`
 * @returns {Array<{key: string, article: string, model: string, qty: number|null}>}
 *   qty: null — количество не задано (стандартная — нет в справочнике, нестандартная — не введено)
 */
export function buildTareLabels(models, tareType, enteredQty = {}) {
	const list = Array.isArray(models) ? models : []

	return list.map((model, index) => {
		const source = tareSource(model)
		const key = tareModelKey(model, index)
		return {
			key,
			article: String(source.article || "").trim(),
			model: String(source.model || "").trim(),
			qty:
				tareType === "non_standard"
					? toQty(enteredQty[key])
					: getStandardTareQty(model),
		}
	})
}
