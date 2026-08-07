// src/store/modules/production-panel/changeDowntimeStatus.js

/**
 * @fileoverview Vuex-модуль `production-panel/changeDowntimeStatus`.
 * Меняет статус простоя (включение/выключение точки простоя). Без собственного состояния —
 * после успешного вызова вызывающая сторона обновляет список через
 * `getDowntimesList/fetchDowntimesList`. Заполнение причины/комментария простоя (диалог
 * `DowntimeDialog`) переносится отдельным модулем на этапе адаптации диалога (план, пункт 10).
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * Меняет статус простоя
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{id: number, status: string, showTimer: boolean}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если смена статуса не удалась
	 */
	async changeDowntimeStatus({ commit }, payload) {
		try {
			return await productionPanelApi.changeDowntimeStatus(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
