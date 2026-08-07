// src/store/modules/production-panel/cancelMaintProblem.js

/**
 * @fileoverview Vuex-модуль `production-panel/cancelMaintProblem`.
 * Отменяет/закрывает текущий workflow ремонта простоя (кнопка «ОТМЕНИТЬ» в
 * `DowntimeRepairDialog`, после подтверждения в под-диалоге, пункт 10c). Без собственного
 * состояния — после вызова вызывающая сторона обновляет список простоев через
 * `getDowntimesList/fetchDowntimesList`.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{id: number}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если отмена не удалась
	 */
	async cancelMaintProblem({ commit }, { id }) {
		try {
			return await productionPanelApi.cancelMaintProblem(id)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
