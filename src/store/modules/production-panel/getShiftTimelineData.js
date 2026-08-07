// src/store/modules/production-panel/getShiftTimelineData.js

/**
 * @fileoverview Vuex-модуль `production-panel/getShiftTimelineData`.
 * Хранит интервалы статуса линии (работа/простой) смены для `ShiftTimeline.vue`
 * (пункт 10e плана).
 *
 * ВАЖНО (найдено при переносе из `OperatorWorkPlace.vue`): данные для таймлайна берутся из
 * `/auto_downtime/list_auto_dt` (список авто-зафиксированных интервалов простоя смены), а НЕ
 * из `/auto_downtime/get_interval_work_area` — тот эндпоинт в старом коде отдавал `interval_dt`,
 * который сохранялся в `intervalTimelineData` и нигде больше не читался (мёртвый код), реально
 * использовалось только его поле `model_work` — для него отдельный модуль
 * `getModelProductionData.js`. Каталог видов простоя для диалога `AutoDowntimeDialog` — это
 * обычный список простоев участка (`getDowntimesList`), отдельного запроса не требует.
 */

import { productionPanelApi } from "@/store/services/api"

const state = {
	/** @type {Array<Object>} Сырые интервалы простоя смены (list_auto_dt) */
	rawIntervals: [],
}

const getters = {
	getRawIntervals: state => state.rawIntervals,

	/**
	 * Интервалы, нормализованные под формат, который ожидает `ShiftTimeline.vue`
	 * (OK/NOK статус линии, единые имена полей) — перенос маппинга из старого
	 * `fetchShiftTimelineData`.
	 * @returns {Array<Object>}
	 */
	getShiftTimelineData: state =>
		state.rawIntervals.map(item => {
			const hasDowntimeType = item.type_downtime != null && item.type_downtime !== ""
			const isActiveDowntime = item.time_end == null
			const isDowntime = hasDowntimeType || isActiveDowntime
			const statusLine = isDowntime ? "NOK" : "OK"

			return {
				id: item.id ?? null,
				status_line: statusLine,
				statusLine,
				start_interval_time: item.time_start,
				end_interval_time: item.time_end,
				time_start: item.time_start,
				time_end: item.time_end,
				timer_id_currents: item.timer_id_currents ?? null,
				type_downtime: item.type_downtime ?? null,
				typeDowntime: item.type_downtime ?? null,
				operation_id: item.operation_id ?? item.operationId ?? null,
				operationId: item.operation_id ?? item.operationId ?? null,
				diff: item.diff ?? null,
				id_model_work: item.id_model_work ?? null,
				status_auto: item.status_auto ?? null,
				description: item.description ?? null,
				root_cause: item.root_cause ?? item.rootCause ?? null,
				measures_taken: item.measures_taken ?? item.measuresTaken ?? null,
				area: item.area ?? null,
				losses: item.losses ?? null,
			}
		}),
}

const mutations = {
	SET_RAW_INTERVALS(state, data) {
		state.rawIntervals = data
	},
}

const actions = {
	/**
	 * Загружает интервалы простоя смены для таймлайна
	 * @param {import('vuex').ActionContext} ctx
	 * @param {{idShift: string|number}} payload
	 * @returns {Promise<void>}
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async fetchShiftTimelineData({ commit }, { idShift }) {
		try {
			const response = await productionPanelApi.listAutoDt(idShift)
			const rows = Array.isArray(response)
				? response
				: Array.isArray(response?.data)
				? response.data
				: response?.data?.data ?? response?.interval_dt ?? response?.list ?? []
			commit("SET_RAW_INTERVALS", rows)
		} catch (error) {
			throw error
		}
	},

	reset({ commit }) {
		commit("SET_RAW_INTERVALS", [])
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
