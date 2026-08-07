// src/store/modules/production-panel/saveRootCauseAndMaintData.js

/**
 * @fileoverview Vuex-модуль `production-panel/saveRootCauseAndMaintData`.
 * Финальное сохранение формы ремонта (кнопка «запустить в поток и деактивировать простой» в
 * `DowntimeRepairDialog`, пункт 10c). Без собственного состояния — после успешного сохранения
 * вызывающая сторона выключает простой через `changeDowntimeStatus` и обновляет список простоев.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').SetRootCauseAndMaintDataPayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если сохранение не удалось
	 */
	async saveRootCauseAndMaintData({ commit }, payload) {
		try {
			return await productionPanelApi.setRootCauseAndMaintData(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
