// src/store/modules/production-panel/completeWorkBatch.js

/**
 * @fileoverview Vuex-модуль `production-panel/completeWorkBatch`.
 * Завершает наработку по моделям, находящимся в работе, и сохраняет количество на
 * входе/выходе по конкретной модели (диалог завершения наработки). Без собственного
 * состояния — после успешного вызова вызывающая сторона обновляет статус через
 * `getWorkBatchStatus/fetchWorkBatchStatus`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * Завершает наработку по участку
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number, inwork: Array<Object>}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если наработку не удалось завершить
	 */
	async completeWorkBatch({ commit }, { areaId, inwork }) {
		try {
			return await productionPanelApi.completeWorkBatch({
				area_id: areaId,
				inwork,
			})
		} catch (error) {
			throw error
		}
	},

	/**
	 * Сохраняет количество на входе/выходе для завершаемой модели наработки. `areaId`
	 * обязателен — backend использует его для поиска смены и пересчёта кэша по ней
	 * (см. `close_work_batch_model_in_out` в `master_workplace/controller.js`).
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number, id: number, in_value: number, out_value: number}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если сохранение не удалось
	 */
	async closeWorkBatchModelInOut({ commit }, { areaId, id, in_value, out_value }) {
		try {
			return await productionPanelApi.closeWorkBatchModelInOut({
				area_id: areaId,
				id,
				in_value,
				out_value,
			})
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
