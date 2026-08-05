// src/store/modules/production-panel/getDefectsCatalog.js

/**
 * @fileoverview Vuex-модуль `production-panel/getDefectsCatalog`.
 * Хранит каталог дефектов участка (какие типы дефектов вообще можно фиксировать) для панелей
 * «Брак»/«Доработка». Это справочник типов, а не счётчики — счётчики nrft/scrap по текущей
 * наработке лежат в `getWorkBatchStatus` (см. план, пункт 2/3: backend отдаёт их одним ответом
 * `model_work_2_fix_work_batch_status`, дублировать запрос под отдельный модуль не нужно).
 * Разбивка на активные/неактивные — та же семантика, что в старом `getTop16Defects`: активные —
 * это дефекты первого уровня (основная сетка), неактивные — второй уровень (кнопка «ПРОЧЕЕ»).
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Сырой список дефектов участка с backend */
	defectsCatalog: [],
	/** @type {boolean} Идёт ли загрузка каталога — нужно, чтобы UI не показывал «Нет данных»
	 *   до прихода реальных данных (найдено при регрессии, пункт 22 плана) */
	isLoading: false,
}

const getters = {
	getDefectsCatalog: state => state.defectsCatalog,
	getIsLoading: state => state.isLoading,

	/** @returns {Array<Object>} Дефекты первого уровня (status_top === true) */
	getDefectsCatalogActive: state =>
		state.defectsCatalog.filter(item => item.status_top === true),

	/** @returns {Array<Object>} Дефекты второго уровня, «ПРОЧЕЕ» (status_top === false) */
	getDefectsCatalogNotActive: state =>
		state.defectsCatalog.filter(item => item.status_top === false),
}

const mutations = {
	SET_DEFECTS_CATALOG(state, data) {
		state.defectsCatalog = data
	},
	SET_LOADING(state, isLoading) {
		state.isLoading = isLoading
	},
}

const actions = {
	/**
	 * Загружает каталог дефектов участка
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchDefectsCatalog({ commit }, { areaId }) {
		commit("SET_LOADING", true)
		try {
			const data = await productionPanelApi.getDefectsCatalog({
				id_area: areaId,
				id_defects_1lvl: null,
			})
			commit("SET_DEFECTS_CATALOG", data)
		} catch (error) {
			throw error
		} finally {
			commit("SET_LOADING", false)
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
