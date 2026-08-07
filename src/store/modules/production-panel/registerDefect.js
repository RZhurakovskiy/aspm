// src/store/modules/production-panel/registerDefect.js

/**
 * @fileoverview Vuex-модуль `production-panel/registerDefect`.
 * Регистрирует один дефект (клик по карточке в панели «Брак»/«Доработка»). Без собственного
 * состояния — после успешной регистрации вызывающая сторона обновляет счётчики через
 * `getWorkBatchStatus/fetchWorkBatchStatus`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * Регистрирует один дефект
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').RegisterDefectPayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если фиксация не удалась
	 */
	async registerDefect({ commit }, payload) {
		try {
			return await productionPanelApi.registerDefect(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
