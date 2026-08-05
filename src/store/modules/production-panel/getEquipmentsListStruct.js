// src/store/modules/production-panel/getEquipmentsListStruct.js

/**
 * @fileoverview Vuex-модуль `production-panel/getEquipmentsListStruct`.
 * Хранит справочник оборудования участка для поля «Добавить оборудование» в
 * `DowntimeRepairDialog` (пункт 10f плана).
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Список оборудования структуры участка */
	equipmentsListStruct: [],
}

const getters = {
	getEquipmentsListStruct: state => state.equipmentsListStruct,
}

const mutations = {
	SET_EQUIPMENTS_LIST_STRUCT(state, data) {
		state.equipmentsListStruct = data
	},
}

const actions = {
	/**
	 * Загружает справочник оборудования структуры участка
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{structureId: number}} payload
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchEquipmentsListStruct({ commit }, { structureId }) {
		try {
			const data = await productionPanelApi.getEquipmentsListStruct(structureId)
			commit("SET_EQUIPMENTS_LIST_STRUCT", data)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
