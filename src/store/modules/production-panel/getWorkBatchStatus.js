// src/store/modules/production-panel/getWorkBatchStatus.js

/**
 * @fileoverview Vuex-модуль `production-panel/getWorkBatchStatus`.
 * Хранит статус наработки участка (текущая/следующая модель, флаги) и счётчики
 * зафиксированных дефектов (nrft/scrap) — backend отдаёт оба среза одним ответом
 * `/master_workplace/model_work_2_fix_work_batch_status`, поэтому данные разложены по getter'ам
 * одного модуля, а не дублируются отдельным запросом.
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Полный список моделей участка (для сопоставления по id) */
	allModelListData: [],
	/** @type {Array<Object>} Модели, запланированные следующими к наработке */
	inNextModelData: [],
	/** @type {Array<Object>} Модели, находящиеся в наработке прямо сейчас */
	inWorkModelData: [],
	/** @type {Array<Object>} Данные по входу/выходу для завершаемой наработки */
	inOutModelData: [],
	/** @type {Object} Данные текущей смены (id, дата, флаги) */
	shiftData: {},
	/** @type {boolean} Флаг многопоточной смены участка */
	flag18Way: false,
	/** @type {boolean} Есть ли запланированная следующая модель */
	statusinNext: false,
	/** @type {boolean} Есть ли модель в наработке */
	statusinWork: false,
	/** @type {Object} Сырой объект счётчиков дефектов с backend (defects_first, defects_another,
	 *   defects_nrft_count, defects_scrap_count, defects) */
	defects: {},
	/** @type {boolean} Флаг загрузки статуса наработки */
	isLoading: false,
}

const getters = {
	getAllModelListData: state => state.allModelListData,
	getInNextModelData: state => state.inNextModelData,
	getInWorkModelData: state => state.inWorkModelData,
	getInOutModelData: state => state.inOutModelData,
	getShiftData: state => state.shiftData,
	getFlag18Way: state => state.flag18Way,
	getStatusinNext: state => state.statusinNext,
	getStatusinWork: state => state.statusinWork,
	getIsLoading: state => state.isLoading,
	getDefects: state => state.defects,

	/** @returns {Array<Object>} Дефекты первого уровня (основная сетка карточек) */
	getDefectsFirst: state => state.defects?.defects_first || [],

	/** @returns {Array<Object>} Дефекты второго уровня («ПРОЧЕЕ») */
	getDefectsAnother: state => state.defects?.defects_another || [],

	/** @returns {Array<Object>} Плоский список per-defect счётчиков (nrft/scrap на каждый id) */
	getDefectsArray: state => state.defects?.defects || [],

	/** @returns {number} Суммарное количество зафиксированных NRFT (Доработка) по наработке */
	getDefectsNrftCount: state => state.defects?.defects_nrft_count || 0,

	/** @returns {number} Суммарное количество зафиксированного БРАК (scrap) по наработке */
	getDefectsScrapCount: state => state.defects?.defects_scrap_count || 0,
}

const mutations = {
	SET_ALL_MODEL_LIST_DATA(state, data) {
		state.allModelListData = data
	},
	SET_IN_NEXT_MODEL_DATA(state, data) {
		state.inNextModelData = data
	},
	SET_IN_WORK_MODEL_DATA(state, data) {
		state.inWorkModelData = data
	},
	SET_IN_OUT_MODEL_DATA(state, data) {
		state.inOutModelData = data
	},
	SET_SHIFT_DATA(state, data) {
		state.shiftData = data
	},
	SET_FLAG_18_WAY(state, data) {
		state.flag18Way = data
	},
	SET_STATUS_IN_NEXT(state, status) {
		state.statusinNext = status
	},
	SET_STATUS_IN_WORK(state, status) {
		state.statusinWork = status
	},
	SET_DEFECTS(state, data) {
		state.defects = data
	},
	SET_LOADING(state, isLoading) {
		state.isLoading = isLoading
	},
}

const actions = {
	/**
	 * Загружает статус наработки участка (модели в работе/план, дефекты) с backend
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{areaId: string|number}} payload
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchWorkBatchStatus({ commit }, { areaId }) {
		commit("SET_LOADING", true)
		try {
			const data = await productionPanelApi.getWorkBatchStatus(areaId)

			const {
				all_model_list,
				inNextModel,
				inWorkModel,
				in_out_model,
				shift_data,
				statusinNext,
				statusinWork,
				defects,
			} = data

			commit("SET_ALL_MODEL_LIST_DATA", all_model_list || [])
			commit("SET_IN_NEXT_MODEL_DATA", inNextModel || [])
			commit("SET_IN_WORK_MODEL_DATA", inWorkModel || [])
			commit("SET_IN_OUT_MODEL_DATA", in_out_model || [])
			commit("SET_STATUS_IN_NEXT", statusinNext)
			commit("SET_STATUS_IN_WORK", statusinWork)
			commit("SET_DEFECTS", defects || {})

			if (Array.isArray(shift_data) && shift_data.length > 0) {
				const firstShift = shift_data[0]
				commit("SET_SHIFT_DATA", firstShift)
				commit("SET_FLAG_18_WAY", !!firstShift.flag_18_way)
			} else {
				commit("SET_SHIFT_DATA", {})
				commit("SET_FLAG_18_WAY", false)
			}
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
