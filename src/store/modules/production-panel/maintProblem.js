// src/store/modules/production-panel/maintProblem.js

/**
 * @fileoverview Vuex-модуль `production-panel/maintProblem`.
 * Хранит текущую стадию конечного автомата ремонта простоя участка: `repair` (ожидание
 * дежурного) → `end_repair` (дежурный приступил) → `start_line` (ремонт завершён, форма
 * полностью раскрыта, можно запускать линию в поток). Используется `DowntimeRepairDialog`
 * (пункт 10c) для управления состоянием кнопок дежурного и видимостью секций формы.
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {string} Текущая стадия ремонта: 'repair' | 'end_repair' | 'start_line' | '' */
	statusShowFields: "",
}

const getters = {
	getStatusShowFields: state => state.statusShowFields,
}

const mutations = {
	SET_STATUS_SHOW_FIELDS(state, value) {
		state.statusShowFields = value
	},
}

const actions = {
	/**
	 * Загружает текущую стадию ремонта по участку
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<string>} Текущая стадия (`data.message`)
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchMaintProblemStatus({ commit }, { areaId }) {
		try {
			const data = await productionPanelApi.maintProblem(areaId)
			commit("SET_STATUS_SHOW_FIELDS", data.message)
			return data.message
		} catch (error) {
			throw error
		}
	},

	/**
	 * Сбрасывает стадию ремонта в исходное состояние (простой выключен/отменён)
	 * @param {import('vuex').ActionContext} ctx
	 * @returns {void}
	 */
	resetMaintProblemStatus({ commit }) {
		commit("SET_STATUS_SHOW_FIELDS", "")
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
