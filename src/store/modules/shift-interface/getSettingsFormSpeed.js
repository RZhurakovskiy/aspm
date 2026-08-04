import { shiftInterfaceApi } from '@/store/services/api'
import Vue from 'vue'

const initialState = () => ({
	formData: {
		formsCount: {},
		formsCount_model: {},
		formsCount_switch: {},
		formsCount_setup: {},
		speed: {},
		time_iter: {},
		forms_title: {},
		status_iter_time: {},
		formsCount_razv: {},
	},
	time_shift_line_setting: null,
	flag_line_setting: false,
	start_line_setting: null,
	end_line_setting: null,

	first_iter: null,
	end_iter: null,
	time_shift: null,
})

const state = initialState()

const getters = {
	getFlagLineSettings: state => state.flag_line_setting,
	getStartLineSettings: state => state.start_line_setting,
	getEndLineSettings: state => state.end_line_setting,
	getTimeShift: state => state.time_shift,

	getFirstIter: state => state.first_iter,
	getEndIter: state => state.end_iter,
	getFormsCountModel: state => state.formData.formsCount_model,
	getFormsTitle: state => state.formData.forms_title,
	getStatusIterTime: state => state.formData.status_iter_time,
	getTimeShiftLineSetting: state => state.time_shift_line_setting,
	getFormsCountRazv: state => state.formData.formsCount_razv,
}

const mutations = {
	SET_FORMS_COUNT(state, payload) {
		state.formData.formsCount = { ...payload }
	},
	SET_FORMS_COUNT_MODEL(state, payload) {
		state.formData.formsCount_model = { ...payload }
	},
	SET_FORMS_COUNT_SWITCH(state, payload) {
		state.formData.formsCount_switch = { ...payload }
	},
	SET_FORMS_COUNT_SETUP(state, payload) {
		state.formData.formsCount_setup = { ...payload }
	},
	SET_SPEED(state, payload) {
		state.formData.speed = { ...payload }
	},
	SET_TIME_ITER(state, payload) {
		state.formData.time_iter = { ...payload }
	},

	SET_FORM_TITLE(state, data) {
		state.formData.forms_title = { ...data }
	},

	SET_STATUS_ITER_TIME(state, data) {
		state.formData.status_iter_time = { ...data }
	},

	SET_FORMS_COUNT_RAZV(state, data) {
		state.formData.formsCount_razv = { ...data }
	},

	SET_FIELD(state, { field, hour, value }) {
		const fieldData = state.formData[field]
		if (fieldData === undefined) {
			console.warn(`[workplaceSettings] Поле "${field}" не существует`)
			return
		}

		if (fieldData.hasOwnProperty(hour)) {
			Vue.set ? Vue.set(fieldData, hour, value) : (fieldData[hour] = value)
		} else {
			Vue.set(fieldData, hour, value)
		}
	},

	SET_START_LINE(state, payload) {
		state.start_line_setting = payload
	},

	SET_END_LINE(state, payload) {
		state.end_line_setting = payload
	},

	SET_FLAG_LINE(state, payload) {
		state.flag_line_setting = payload
	},

	RESET_STATE(state) {
		Object.assign(state, initialState())
	},

	SET_FIRST_ITER(state, response) {
		state.first_iter = response
	},

	SET_END_ITER(state, response) {
		state.end_iter = response
	},

	SET_TIME_SHIFT(state, response) {
		state.time_shift = response
	},
	SET_TIME_SHIFT_LINE_SETTING(state, response) {
		state.time_shift_line_setting = response
	},
}

const actions = {
	async fetchSettings({ commit }, payload) {
		try {
			const data = await shiftInterfaceApi.fetchSettings(payload)

			commit('SET_FORMS_COUNT', data.formsCount || {})
			commit('SET_FORMS_COUNT_MODEL', data.formsCount_model || {})

			commit('SET_FORMS_COUNT_SWITCH', data.formsCount_switch || {})
			commit('SET_FORMS_COUNT_SETUP', data.formsCount_setup || {})
			commit('SET_FORMS_COUNT_RAZV', data.formsCount_razv || {})
			commit('SET_SPEED', data.speed || {})
			commit('SET_TIME_ITER', data.time_iter || {})

			commit('SET_START_LINE', data.start_line_setting ?? null)
			commit('SET_END_LINE', data.end_line_setting ?? null)
			commit('SET_FLAG_LINE', Boolean(data.flag_line_setting))
			commit('SET_FORM_TITLE', data.forms_title || {})
			commit('SET_FIRST_ITER', data.first_iter)
			commit('SET_END_ITER', data.end_iter)
			commit('SET_TIME_SHIFT', data.time_shift)
			commit('SET_STATUS_ITER_TIME', data.status_iter_time)
			commit('SET_TIME_SHIFT_LINE_SETTING', data.time_shift_line_setting)
		} catch (error) {
			console.error('[workplaceSettings] Ошибка загрузки настроек:', error)
			throw error
		}
	},

	updateField({ commit }, payload) {
		commit('SET_FIELD', payload)
	},

	/**
	 * Подставить в formData числа из snapshotTableMetrics (ключ этапа = номер круга).
	 * @param {Object|null} byStage — например { "1": { formsCount_model, time_iter, speed, ... } }
	 */
	applySnapshotTableMetrics({ commit }, byStage) {
		if (!byStage || typeof byStage !== 'object') {
			return
		}
		const pairs = [
			['formsCount_model', 'formsCount_model'],
			['formsCount_switch', 'formsCount_switch'],
			['formsCount_setup', 'formsCount_setup'],
			['formsCount', 'formsCount'],
			['formsCount_razv', 'formsCount_razv'],
			['time_iter', 'time_iter'],
			['speed', 'speed'],
		]
		for (const [stageStr, metrics] of Object.entries(byStage)) {
			const hour = Number(stageStr)
			if (Number.isNaN(hour) || !metrics || typeof metrics !== 'object') {
				continue
			}
			for (const [apiKey, field] of pairs) {
				if (
					metrics[apiKey] === undefined ||
					metrics[apiKey] === null ||
					metrics[apiKey] === ''
				) {
					continue
				}
				const value = Number(metrics[apiKey])
				if (Number.isNaN(value)) {
					continue
				}
				commit('SET_FIELD', { field, hour, value })
			}
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
	strict: process.env.APP_ENV !== 'production',
}
