// src/store/modules/production-panel/setTimeMainStart.js

/**
 * @fileoverview Vuex-модуль `production-panel/setTimeMainStart`.
 * Фиксирует время начала ремонта — кнопка «ОКОНЧАНИЕ РЕМОНТА» в `DowntimeRepairDialog`
 * (пункт 10c), переводящая стадию в `start_line`. Без собственного состояния — после вызова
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
	async setTimeMainStart({ commit }, { areaId }) {
		try {
			return await productionPanelApi.setTimeMainStart(areaId)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
