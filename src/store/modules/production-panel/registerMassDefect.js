// src/store/modules/production-panel/registerMassDefect.js

/**
 * @fileoverview Vuex-модуль `production-panel/registerMassDefect`.
 * Регистрирует массовый дефект (диалог «Массовый дефект» в панели «Брак»/«Доработка»). Без
 * собственного состояния — после успешной регистрации вызывающая сторона обновляет счётчики
 * через `getWorkBatchStatus/fetchWorkBatchStatus`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * Регистрирует массовый дефект
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').RegisterMassDefectPayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если фиксация не удалась
	 */
	async registerMassDefect({ commit }, payload) {
		try {
			return await productionPanelApi.registerMassDefect(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
