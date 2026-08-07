// src/store/modules/production-panel/setTimeMainWait.js

/**
 * @fileoverview Vuex-модуль `production-panel/setTimeMainWait`.
 * Фиксирует время «дежурный подтвердил, ожидание начала ремонта» — кнопка «Дежурный приступил
 * к ремонту» в `DowntimeRepairDialog` (пункт 10c). Без собственного состояния — после вызова
 * вызывающая сторона обновляет стадию через `maintProblem/fetchMaintProblemStatus`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async setTimeMainWait({ commit }, { areaId }) {
		try {
			return await productionPanelApi.setTimeMainWait(areaId)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
