// src/store/modules/production-panel/addCommentDowntime.js

/**
 * @fileoverview Vuex-модуль `production-panel/addCommentDowntime`.
 * Сохраняет комментарий к простою для НЕ-maintenance простоев (`DowntimeCommentDialog`,
 * пункт 10b). Без собственного состояния — после сохранения вызывающая сторона обновляет
 * список простоев через `getDowntimesList/fetchDowntimesList`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').AddCommentDowntimePayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если сохранение не удалось
	 */
	async addCommentDowntime({ commit }, payload) {
		try {
			return await productionPanelApi.addCommentDowntime(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
