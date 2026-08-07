// src/store/modules/production-panel/getModelProductionData.js

/**
 * @fileoverview Vuex-модуль `production-panel/getModelProductionData`.
 * Хранит интервалы наработки моделей для второй полосы `ShiftTimeline.vue` (пункт 10e плана).
 * Источник — `/auto_downtime/get_interval_work_area`, поле `model_work` (поле `interval_dt`
 * этого же ответа в старом коде нигде не использовалось — см. пояснение в
 * `getShiftTimelineData.js`, здесь его не сохраняем).
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Интервалы наработки моделей */
	modelProductionData: [],
}

const getters = {
	getModelProductionData: state => state.modelProductionData,
}

const mutations = {
	SET_MODEL_PRODUCTION_DATA(state, data) {
		state.modelProductionData = data
	},
}

const actions = {
	/**
	 * Загружает интервалы наработки моделей участка
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchModelProductionData({ commit }, { areaId }) {
		try {
			const data = await productionPanelApi.getIntervalWorkArea(areaId)
			commit("SET_MODEL_PRODUCTION_DATA", data?.model_work || [])
		} catch (error) {
			throw error
		}
	},

	reset({ commit }) {
		commit("SET_MODEL_PRODUCTION_DATA", [])
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
