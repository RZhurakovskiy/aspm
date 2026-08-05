// src/store/modules/production-panel/saveAutoDtWorkPlace.js

/**
 * @fileoverview Vuex-модуль `production-panel/saveAutoDtWorkPlace`.
 * Сохраняет вид простоя для интервала, отредактированного прямо в `ShiftTimeline` (клик по
 * сегменту простоя, пункт 10e). Без собственного состояния — после сохранения вызывающая
 * сторона обновляет таймлайн через `getShiftTimelineData/fetchIntervalWorkArea`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').SaveAutoDtWorkPlacePayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если сохранение не удалось
	 */
	async saveAutoDtWorkPlace({ commit }, payload) {
		try {
			return await productionPanelApi.saveAutoDtWorkPlace(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
