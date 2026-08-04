/**
 * Отображение подписи рецепта по ячейке круга (согласовано с DialogChangingCircle).
 */

/**
 * @param {{ model?: string|null }} item
 * @param {string} title
 */
export function modelRowMatchesTitle(item, title) {
	const modelVal =
		item?.model ??
		(item?.data_model != null ? item.data_model.model : null)
	if (modelVal == null || String(modelVal).trim() === "" || !title) {
		return false
	}
	const t = String(title).trim().toLowerCase()
	const m = String(modelVal).trim().toLowerCase()
	if (!t || !m) return false
	if (m === t) return true
	return t.includes(m) || m.includes(t)
}

/**
 * При параллельных открытых сменах (SNAP): смена с **наименьшим** числовым id — ближе к «текущей» линии, чем max id.
 * @param {Array<{ id?: string|number }>|null|undefined} shifts
 * @returns {string|null}
 */
export function pickEarliestOpenShiftId(shifts) {
	if (!Array.isArray(shifts) || shifts.length === 0) return null
	let bestId = null
	let bestNum = Infinity
	for (const s of shifts) {
		if (!s || s.id == null || s.id === '') continue
		const n = Number(s.id)
		if (!Number.isFinite(n)) continue
		if (n < bestNum) {
			bestNum = n
			bestId = s.id
		}
	}
	return bestId != null ? String(bestId) : null
}

/**
 * Круг «в работе»: первый этап с status === false; иначе последний этап в порядке stage.
 * @param {Record<string, any>|null|undefined} circleMainData
 * @returns {number|null}
 */
export function resolveCurrentCircleStage(circleMainData) {
	if (!circleMainData || typeof circleMainData !== 'object') return null
	const stages = Object.values(circleMainData).filter(
		s => s && typeof s === 'object' && s.stage != null
	)
	if (!stages.length) return null
	stages.sort((a, b) => Number(a.stage) - Number(b.stage))
	const openStages = stages.filter(s => s.status === false)
	if (openStages.length > 0) {
		/** Несколько кругов с status === false: берём с **наибольшим** номером — актуальная работа (Круг 35), а не первый в списке. */
		return Number(openStages[openStages.length - 1].stage)
	}
	return Number(stages[stages.length - 1].stage)
}

/**
 * Номер **последнего круга** в данных: максимальный `stage` в объектах этапов и,
 * при необходимости, **числовые ключи** верхнего уровня (`"35"` → 35). В ASPM-ответе
 * поле `stage` у части строк может совпадать с первым кругом, а актуальные круги
 * идут по ключам — без учёта ключей max получается 1, хотя есть «33» в merge.
 */
export function resolveMaxCircleStageNumber(circleMainData) {
	if (
		!circleMainData ||
		typeof circleMainData !== 'object' ||
		Array.isArray(circleMainData)
	) {
		return null
	}
	let max = null
	const consider = n => {
		if (!Number.isFinite(n)) return
		if (max === null || n > max) max = n
	}
	for (const s of Object.values(circleMainData)) {
		if (!s || typeof s !== 'object' || Array.isArray(s)) continue
		if (s.stage != null) consider(Number(s.stage))
	}
	for (const key of Object.keys(circleMainData)) {
		const nk = Number(key)
		if (!Number.isFinite(nk)) continue
		const entry = circleMainData[key]
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
		if (!Array.isArray(entry.form) && entry.stage == null) continue
		consider(nk)
	}
	return max
}

/**
 * Для плашки SNAP: номер круга — максимум среди **сырой** итерации и **merged** (снимок+BRL4),
 * чтобы не терять ни «хвост» из ASPM, ни круги из period snapshot.
 * @param {Record<string, any>|null|undefined} rawIteration
 * @param {Record<string, any>|null|undefined} merged
 */
export function resolveSnapBannerMaxStageNumber(rawIteration, merged) {
	const a = resolveMaxCircleStageNumber(rawIteration)
	const b = resolveMaxCircleStageNumber(merged)
	if (a == null) return b
	if (b == null) return a
	return Math.max(a, b)
}

function stageHasDisplayableFormRecipe(stage) {
	if (!stage?.form?.length) return false
	for (const cell of stage.form) {
		const v = cell?.value
		if (v == null || v === '') continue
		if (typeof v === 'object') {
			if (String(v.type || '').trim() !== '') return true
			if (String(v.model || '').trim() !== '') return true
		}
		if (typeof v === 'string' && String(v).trim() !== '') return true
	}
	return false
}

/**
 * Объект этапа для подписи: приоритет **сырых** форм ASPM, если в них есть model/type;
 * иначе **merged** (имена из BRL4-снимка и т.д.).
 */
export function pickBannerCircleStage(rawIteration, merged, stageNum) {
	if (stageNum == null) return null
	const r =
		rawIteration?.[stageNum] ?? rawIteration?.[String(stageNum)] ?? null
	const m = merged?.[stageNum] ?? merged?.[String(stageNum)] ?? null
	if (stageHasDisplayableFormRecipe(r)) return r
	if (m) return m
	return r
}

/**
 * Последняя форма с флагом color_end (как lastFormId в DialogChangingCircle).
 * @param {{ form?: unknown[] }} stage
 */
export function pickLastEndFormItem(stage) {
	const form = stage?.form
	if (!Array.isArray(form)) return null
	const marked = form.filter(item => item && item.color_end === true)
	if (marked.length) {
		return marked[marked.length - 1]
	}
	/** Нет color_end в данных — берём последнюю ячейку с непустым value (как «последняя форма» в UI). */
	for (let i = form.length - 1; i >= 0; i--) {
		const item = form[i]
		if (!item) continue
		const v = item.value
		if (v == null || v === '') continue
		if (typeof v === 'object') {
			const hasType = v.type != null && String(v.type).trim() !== ''
			const hasModel = v.model != null && String(v.model).trim() !== ''
			if (hasType || hasModel) {
				return item
			}
			continue
		}
		if (typeof v === 'string' && v.trim() !== '') {
			return item
		}
	}
	return null
}

/**
 * @param {Array<{ id?: number, model?: string }>} rows
 */
function addRowsToMap(byId, rows) {
	const pickLabel = row => {
		if (!row) return null
		for (const key of ['model', 'related_model_title', 'model_article_point']) {
			const x = row[key]
			if (x != null && String(x).trim() !== '') {
				return String(x).trim()
			}
		}
		return null
	}
	if (!Array.isArray(rows)) return
	for (const row of rows) {
		if (row && row.id != null && !byId.has(String(row.id))) {
			const label = pickLabel(row)
			byId.set(String(row.id), {
				id: row.id,
				model: label != null ? label : row.model,
			})
		}
	}
}

/**
 * Справочник id → подпись для сопоставления рецепта (как modelsForSelect в DialogChangingCircle).
 */
export function collectModelsForRecipeLookup({
	modelBatch = [],
	shiftModels = [],
	sapModels = [],
	extraOptions = [],
}) {
	const byId = new Map()
	addRowsToMap(byId, modelBatch)
	addRowsToMap(byId, shiftModels)
	addRowsToMap(byId, sapModels)
	addRowsToMap(byId, extraOptions)
	return Array.from(byId.values())
}

/**
 * @param {*} item ячейка формы из get_circle_iteration
 * @param {{ circleRecipeTitle: string, modelsForSelect: Array<{ id?: number, model?: string }>, useRecipeFromSettingsForSkip?: boolean }} opts
 */
export function skipFormDisplayRecipeName(item, opts) {
	const {
		circleRecipeTitle,
		modelsForSelect = [],
		useRecipeFromSettingsForSkip = false,
	} = opts
	const v = item && item.value
	if (!v || typeof v !== 'object') return (v && v.model) || ''

	const recipe =
		circleRecipeTitle && String(circleRecipeTitle).trim()
			? String(circleRecipeTitle).trim()
			: ''

	if (
		useRecipeFromSettingsForSkip &&
		recipe &&
		(v.type == null || v.type === '') &&
		(v.model == null || v.model === '') &&
		(v.id == null || v.id === '')
	) {
		return recipe
	}
	if (v.type == null || v.type === '') return v?.model || ''
	if (useRecipeFromSettingsForSkip && recipe) {
		return recipe
	}
	const list = modelsForSelect
	const row = Array.isArray(list) ? list.find(x => x && x.id === v.id) : null
	if (row && recipe && modelRowMatchesTitle(row, recipe)) {
		return recipe
	}
	if (recipe && (v.id == null || v.id === undefined) && !v.model) {
		return recipe
	}
	return v.model != null && v.model !== ''
		? v.model
		: (row && row.model) || recipe || ''
}

/**
 * Текст для плашки «рецепт последней формы»: пропуск — как на карточке; серия — model.
 */
export function lastFormRecipeDisplayLabel(item, opts) {
	if (!item) return ''
	const v = item.value
	if (v && typeof v === 'object') {
		const t = v.type != null ? String(v.type).trim() : ''
		if (t !== '') {
			return skipFormDisplayRecipeName(item, opts)
		}
		const m = v.model != null && String(v.model).trim() !== '' ? String(v.model).trim() : ''
		if (m) return m
	}
	return ''
}

/**
 * Уникальные имена моделей из snapshot круга (как `snapshotExitModelColumns` в ShiftInformationTable).
 * @param {Record<string, { form?: Array<{ value?: { model?: string } }> }>|null|undefined} circleMainData
 * @returns {string[]}
 */
export function collectUniqueModelsFromCircleMainData(circleMainData) {
	if (
		!circleMainData ||
		typeof circleMainData !== "object" ||
		Array.isArray(circleMainData)
	) {
		return []
	}
	const seen = new Set()
	const ordered = []
	for (const stageKey of Object.keys(circleMainData)) {
		const forms = circleMainData[stageKey]?.form
		if (!Array.isArray(forms)) continue
		for (const cell of forms) {
			const m = cell?.value?.model
			if (m == null || String(m).trim() === "") continue
			const key = String(m).trim()
			if (seen.has(key)) continue
			seen.add(key)
			ordered.push(key)
		}
	}
	return ordered
}

/**
 * Первая модель из списка snapshot, совпадающая с подписью рецепта плашки.
 * @param {string[]} modelNames
 * @param {string|null|undefined} recipeLabel
 * @returns {string|null}
 */
export function findRecipeMatchedModelName(modelNames, recipeLabel) {
	const label =
		recipeLabel != null && String(recipeLabel).trim() !== ""
			? String(recipeLabel).trim()
			: ""
	if (!label || label === "—") return null
	for (const name of modelNames || []) {
		const n = String(name).trim()
		if (!n) continue
		if (modelRowMatchesTitle({ model: n }, label)) return n
	}
	return null
}

/**
 * Ключ колонки snapshot (`snapshot-exit-N`) для имени модели в merged-круге.
 * @param {string|null|undefined} modelName
 * @param {Record<string, unknown>|null|undefined} circleMainData
 * @returns {string|null}
 */
export function snapshotColumnKeyForModelName(modelName, circleMainData) {
	const key = modelName != null ? String(modelName).trim() : ""
	if (!key) return null
	const names = collectUniqueModelsFromCircleMainData(circleMainData)
	const idx = names.findIndex(n => modelRowMatchesTitle({ model: n }, key))
	return idx >= 0 ? `snapshot-exit-${idx}` : null
}
