// src/store/modules/production-panel/updateStatusActivityArea.js

/**
 * @fileoverview Vuex-модуль `production-panel/updateStatusActivityArea`.
 * Отмечает присутствие оператора на экране участка — раз в 15 сек, пока открыт
 * `ProductionPanel.vue` (см. вызов в mounted/beforeDestroy этого компонента). Без этого
 * пинга `andon_areas.last_activity_time` не обновляется, и точка участка на лейауте
 * (`ChoosenLayout.vue`/`CustomChoosenLayout.vue`) не «зажигается» активностью — тот же
 * механизм, что раньше был только в старом `OperatorWorkPlace.vue`
 * (`operatorWorkplaceActions/updateStatusActivityArea`), сюда перенесён отдельным модулем,
 * чтобы не привязывать `ProductionPanel.vue` к store-модулю другого экрана.
 */

import { productionPanelApi } from "@/store/services/api"

const actions = {
	/**
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<Object>} Ответ backend
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async updateStatusActivityArea({ commit }, { areaId }) {
		try {
			return await productionPanelApi.updateStatusActivityArea(areaId)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
