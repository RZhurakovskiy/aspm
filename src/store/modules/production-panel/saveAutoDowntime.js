// src/store/modules/production-panel/saveAutoDowntime.js

/**
 * @fileoverview Vuex-модуль `production-panel/saveAutoDowntime`.
 * Присваивает вид простоя автоматически зафиксированному (но ещё не типизированному)
 * интервалу — выбор в `AutoDowntimeDialog` (пункт 10e). Без собственного состояния —
 * после сохранения вызывающая сторона обновляет таймлайн через
 * `getShiftTimelineData/fetchIntervalWorkArea`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').SaveAutoDowntimePayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если сохранение не удалось
	 */
	async saveAutoDowntime({ commit }, payload) {
		try {
			return await productionPanelApi.saveAutoDowntime(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
