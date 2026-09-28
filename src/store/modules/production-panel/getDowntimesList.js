// src/store/modules/production-panel/getDowntimesList.js

/**
 * @fileoverview Vuex-модуль `production-panel/getDowntimesList`.
 * Хранит список простоев участка для секции «Простои» нового экрана `ProductionPanel`.
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Список простоев участка */
	downtimesList: [],
	/** @type {boolean} Идёт ли загрузка списка — нужно, чтобы UI не показывал «Список пуст»
	 *   до прихода реальных данных (найдено при регрессии, пункт 22 плана) */
	isLoading: false,
}

const getters = {
	getDowntimesList: state => state.downtimesList,
	getIsLoading: state => state.isLoading,
}

const mutations = {
	SET_DOWNTIMES_LIST(state, data) {
		state.downtimesList = data
	},
	SET_LOADING(state, isLoading) {
		state.isLoading = isLoading
	},
}

const actions = {
	/**
	 * Загружает список простоев участка
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number, silent?: boolean}} payload - silent: фоновый опрос, без
	 *   флага загрузки (иначе список кнопок пропадал бы на время каждого запроса)
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchDowntimesList({ commit }, { areaId, silent = false }) {
		if (!silent) commit("SET_LOADING", true)
		try {
			const data = await productionPanelApi.getDowntimesList(areaId)
			commit("SET_DOWNTIMES_LIST", data)
		} catch (error) {
			throw error
		} finally {
			if (!silent) commit("SET_LOADING", false)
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
