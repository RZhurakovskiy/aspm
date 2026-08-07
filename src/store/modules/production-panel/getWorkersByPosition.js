// src/store/modules/production-panel/getWorkersByPosition.js

/**
 * @fileoverview Vuex-модуль `production-panel/getWorkersByPosition`.
 * Хранит справочник работников для поля «Открыл наряд заказ» в `DowntimeRepairDialog`
 * (пункт 10f плана).
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Список работников */
	workers: [],
}

const getters = {
	getWorkers: state => state.workers,
}

const mutations = {
	SET_WORKERS(state, data) {
		state.workers = data
	},
}

const actions = {
	/**
	 * Загружает справочник работников
	 * @param {import('vuex').ActionContext} ctx
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchWorkersByPosition({ commit }) {
		try {
			const data = await productionPanelApi.getWorkersByPosition()
			commit("SET_WORKERS", data)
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
