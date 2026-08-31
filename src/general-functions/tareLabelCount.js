const MAX_LABELS = 100

function tareSource(model) {
	return {
		...(model || {}),
		...((model && model.data_model) || {}),
	}
}

/**
 * @param {Object} [model]
 * @returns {boolean} Настроена ли для модели нестандартная тара
 */
export function isNonStandardTare(model) {
	return Boolean(tareSource(model).non_standard_tare)
}

/**
 * Сколько бирок печатать для модели в наработке:
 * нестандартная тара — указанное количество, стандартная — одна.
 * @param {Object} [model]
 * @returns {number}
 */
export function getTareLabelCount(model) {
	const source = tareSource(model)
	if (source.non_standard_tare) {
		const qty = Number(source.non_standard_tare_qty)
		if (Number.isFinite(qty) && qty > 0) {
			return Math.min(Math.floor(qty), MAX_LABELS)
		}
	}
	return 1
}

/**
 * Разворачивает модели в наработке в список бирок для макета печати.
 * @param {Array<Object>} [models]
 * @returns {Array<{key: string, article: string, model: string, index: number, total: number}>}
 */
export function buildTareLabels(models) {
	const list = Array.isArray(models) ? models : []
	const labels = []

	list.forEach((model, modelIndex) => {
		const source = tareSource(model)
		const count = getTareLabelCount(model)
		const article = String(source.article || "").trim()
		const modelName = String(source.model || "").trim()

		for (let i = 0; i < count; i += 1) {
			labels.push({
				key: `${model.id || modelIndex}-${i}`,
				article,
				model: modelName,
				index: i + 1,
				total: count,
			})
		}
	})

	return labels
}
