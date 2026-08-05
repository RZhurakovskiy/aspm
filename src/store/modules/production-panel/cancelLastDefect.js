// src/store/modules/production-panel/cancelLastDefect.js

/**
 * @fileoverview Vuex-модуль `production-panel/cancelLastDefect`.
 * Отменяет последнее зафиксированное действие по модели в наработке.
 *
 * ВАЖНО (уточнено с пользователем): эндпоинт `/ControlList/delete_maxId_by_checklist_id`
 * НЕ различает тип дефекта (scrap/nrft) — это единая, «глобальная» отмена по модели, как и в
 * старом UI (там тоже одна кнопка «ОТМЕНИТЬ ПОСЛЕДНЕЕ» вне зависимости от переключателя
 * БРАК/NRFT). Поэтому один и тот же экшен используется из ОБЕИХ панелей («Брак» и
 * «Доработка») — раздельного состояния/трекинга «последнего id по типу» здесь сознательно нет.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * Отменяет последнее зафиксированное действие по модели в наработке (одна и та же отмена
	 * для панелей «Брак» и «Доработка» — см. @fileoverview)
	 * @param {import('vuex').ActionContext} ctx
	 * @param {import('@/store/services/api/production-panel/productionPanelService').CancelLastDefectPayload} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если отмена не удалась
	 */
	async cancelLastDefect({ commit }, payload) {
		try {
			return await productionPanelApi.cancelLastDefect(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
