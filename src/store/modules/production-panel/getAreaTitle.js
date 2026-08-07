// src/store/modules/production-panel/getAreaTitle.js

/**
 * @fileoverview Vuex-модуль `production-panel/getAreaTitle`.
 * Хранит название и флаги участка — в частности `flagAutoDowntime`, который определяет,
 * показывать ли таймлайн смены с автоматическим определением простоев (пункт 10e плана).
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {string} Название участка */
	areaTitle: "",
	/** @type {boolean} Флаг многопоточного участка */
	flag18Way: false,
	/** @type {boolean} Флаг простоя с несколькими артикулами */
	flagManyArticleDowntime: false,
	/** @type {string|null} Флаг видимости таймлайна авто-простоев участка (строка из backend,
	 *   null — таймлайн не показываем) */
	flagAutoDowntime: null,
	/** @type {number|null} ID структуры участка (для списка оборудования) */
	structureId: null,
}

const getters = {
	getAreaTitle: state => state.areaTitle,
	getFlag18Way: state => state.flag18Way,
	getFlagManyArticleDowntime: state => state.flagManyArticleDowntime,
	getFlagAutoDowntime: state => state.flagAutoDowntime,
	getStructureId: state => state.structureId,
}

const mutations = {
	SET_AREA_TITLE_DATA(state, data) {
		state.areaTitle = data.area_title ?? ""
		state.flag18Way = !!data.flag_18_way
		state.flagManyArticleDowntime = !!data.flag_many_article_downtime
		state.flagAutoDowntime =
			data.flag_auto_downtime != null ? String(data.flag_auto_downtime) : null
		state.structureId = data.structure_area ?? null
	},
}

const actions = {
	/**
	 * Загружает название и флаги участка
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<Object>} Сырые данные с backend
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchAreaTitle({ commit }, { areaId }) {
		try {
			const data = await productionPanelApi.getAreaTitle(areaId)
			commit("SET_AREA_TITLE_DATA", data)
			return data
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
