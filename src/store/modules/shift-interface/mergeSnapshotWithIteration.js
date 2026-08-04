/**
 * Этап итерации по ключу этапа снимка (строка/число, «2» vs 2).
 * @param {Record<string, any>} iterationData
 * @param {string|number} stageKey
 * @returns {any|null}
 */
function resolveIterStage(iterationData, stageKey) {
	if (!iterationData || stageKey == null) {
		return null
	}
	const k = String(stageKey)
	if (iterationData[k] != null && typeof iterationData[k] === 'object') {
		return iterationData[k]
	}
	const n = Number(stageKey)
	if (!Number.isNaN(n) && iterationData[n] != null) {
		return iterationData[n]
	}
	for (const ik of Object.keys(iterationData)) {
		if (String(ik) === k) {
			return iterationData[ik]
		}
		if (Number(ik) === n) {
			return iterationData[ik]
		}
	}
	return null
}

/**
 * ShiftInterfaceCopy: в BRL4-снимке у ячеек есть подписи моделей (model_exit_value),
 * в ASPM-итерации — актуальные типы пропусков и id модели. Объединяем: каркас и имена
 * из snapshot, type/id/article пропусков из iteration (по stage + номер формы;
 * если у ячейки снимка нет id — по индексу в массиве form).
 *
 * @param {Record<string, any>|null|undefined} snapshotData — ответ get_period_results_snapshot.data
 * @param {Record<string, any>|null|undefined} iterationData — ответ get_circle_iteration.data
 * @returns {Record<string, any>}
 */
export default function mergeSnapshotFormsWithIteration(
	snapshotData,
	iterationData
) {
	if (
		!snapshotData ||
		typeof snapshotData !== 'object' ||
		Array.isArray(snapshotData)
	) {
		return snapshotData && typeof snapshotData === 'object'
			? { ...snapshotData }
			: {}
	}
	if (
		!iterationData ||
		typeof iterationData !== 'object' ||
		Array.isArray(iterationData)
	) {
		return JSON.parse(JSON.stringify(snapshotData))
	}
	const out = JSON.parse(JSON.stringify(snapshotData))
	for (const stageKey of Object.keys(out)) {
		const snapStage = out[stageKey]
		const iterStage = resolveIterStage(iterationData, stageKey)
		if (
			!snapStage ||
			!Array.isArray(snapStage.form) ||
			!iterStage ||
			!Array.isArray(iterStage.form)
		) {
			continue
		}
		const iterById = new Map()
		for (const c of iterStage.form) {
			if (c && c.id != null) {
				iterById.set(Number(c.id), c)
			}
		}
		snapStage.form = snapStage.form.map((snapCell, cellIndex) => {
			const fid =
				snapCell && snapCell.id != null ? Number(snapCell.id) : NaN
			let iterCell = null
			if (Number.isFinite(fid)) {
				const byId = iterById.get(fid)
				if (byId && byId.value != null) {
					iterCell = byId
				}
			} else {
				const byIndex = iterStage.form[cellIndex]
				if (byIndex && byIndex.value != null) {
					iterCell = byIndex
				}
			}
			if (!iterCell || iterCell.value == null) {
				return snapCell
			}
			const iv = iterCell.value
			const mergedId =
				snapCell && snapCell.id != null
					? snapCell.id
					: iterCell.id != null
						? iterCell.id
						: cellIndex + 1
			if (snapCell.value == null) {
				return { ...snapCell, id: mergedId, value: iv }
			}
			const sv = snapCell.value
			if (typeof iv !== 'object' || iv == null) {
				return snapCell
			}
			if (typeof sv !== 'object' || sv == null) {
				return { ...snapCell, id: mergedId, value: iv }
			}
			const iterType = iv.type != null ? String(iv.type).trim() : ''
			if (iterType !== '') {
				const model =
					sv.model != null && String(sv.model).trim() !== ''
						? sv.model
						: iv.model
				const article =
					sv.article != null && String(sv.article).trim() !== ''
						? sv.article
						: iv.article
				return {
					...snapCell,
					id: mergedId,
					value: {
						...sv,
						type: iv.type,
						model:
							model != null && String(model).trim() !== ''
								? model
								: iv.model,
						article:
							article != null && String(article).trim() !== ''
								? article
								: iv.article,
						id: iv.id != null ? iv.id : sv.id,
					},
				}
			}
			if (
				iv.id != null &&
				(sv.model == null || String(sv.model).trim() === '')
			) {
				return {
					...snapCell,
					id: mergedId,
					value: {
						...sv,
						id: iv.id,
						model: iv.model,
						article: iv.article,
					},
				}
			}
			return snapCell
		})
	}

	/**
	 * Круги только в ASPM (get_circle_iteration), без строк в period_results_snapshot —
	 * иначе «текущий» высокий круг (напр. 35) теряется в merge и плашка смотрит на 33.
	 */
	for (const iterKey of Object.keys(iterationData)) {
		if (out[iterKey] != null && typeof out[iterKey] === 'object') {
			continue
		}
		const onlyIter = resolveIterStage(iterationData, iterKey)
		if (!onlyIter || typeof onlyIter !== 'object') {
			continue
		}
		out[iterKey] = JSON.parse(JSON.stringify(onlyIter))
	}
	return out
}
