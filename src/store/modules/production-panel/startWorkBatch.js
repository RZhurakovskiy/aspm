// src/store/modules/production-panel/startWorkBatch.js

/**
 * @fileoverview Vuex-модуль `production-panel/startWorkBatch`.
 * Запускает наработку по запланированным моделям участка. Без собственного состояния —
 * после успешного вызова вызывающая сторона обновляет статус через
 * `getWorkBatchStatus/fetchWorkBatchStatus`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * Начинает наработку по участку
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number, innext: Array<Object>}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если наработку не удалось начать
	 */
	async startWorkBatch({ commit }, { areaId, innext }) {
		try {
			return await productionPanelApi.startWorkBatch({
				area_id: areaId,
				innext,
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
