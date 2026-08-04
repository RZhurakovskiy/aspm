import { workPlaceListApi } from '@/store/services/api'

const createDefaultState = () => ({
	meta: null,
	today: [],
	activeNonToday: [],
	completed: [],
	operatorOptions: [],
	operatorOptionsLoading: false,
	loading: false,
	error: null,
})

const isCanceledRequest = error =>
	error?.name === 'AbortError' ||
	error?.code === 'ERR_CANCELED' ||
	error?.message === 'canceled'

let pendingRequestsCount = 0

const state = createDefaultState()

const getters = {
	getOperatorsDialogMeta: state => state.meta,
	getOperatorsDialogToday: state => state.today,
	getOperatorsDialogActiveNonToday: state => state.activeNonToday,
	getOperatorsDialogCompleted: state => state.completed,
	getOperatorsDialogOperatorOptions: state => state.operatorOptions,
	getOperatorsDialogOperatorOptionsLoading: state =>
		state.operatorOptionsLoading,
	getOperatorsDialogLoading: state => state.loading,
	getOperatorsDialogError: state => state.error,
}

const mutations = {
	SET_OPERATORS_DIALOG_LOADING(state, loading) {
		state.loading = loading
	},

	SET_OPERATORS_DIALOG_ERROR(state, error) {
		state.error = error
	},

	SET_OPERATORS_DIALOG_OPERATOR_OPTIONS_LOADING(state, loading) {
		state.operatorOptionsLoading = loading
	},

	SET_OPERATORS_DIALOG_OPERATOR_OPTIONS(state, options) {
		state.operatorOptions = Array.isArray(options) ? options : []
		state.operatorOptionsLoading = false
	},

	SET_OPERATORS_DIALOG_DATA(state, payload) {
		state.meta = payload?.meta ?? null
		state.today = Array.isArray(payload?.today) ? payload.today : []
		state.activeNonToday = Array.isArray(payload?.activeNonToday)
			? payload.activeNonToday
			: []
		state.completed = Array.isArray(payload?.completed) ? payload.completed : []
		state.loading = false
	},

	RESET_OPERATORS_DIALOG_DATA(state) {
		Object.assign(state, createDefaultState())
	},
}

const actions = {
	async fetchOperatorsDialogView(
		{ commit },
		{ layoutId, filters = {}, signal } = {}
	) {
		pendingRequestsCount += 1

		try {
			commit('SET_OPERATORS_DIALOG_LOADING', true)
			commit('SET_OPERATORS_DIALOG_ERROR', null)

			const data = await workPlaceListApi.getOperatorsDialogView(
				layoutId,
				filters,
				{
					signal,
				}
			)

			commit('SET_OPERATORS_DIALOG_DATA', data)
			return data
		} catch (error) {
			if (!isCanceledRequest(error)) {
				commit('SET_OPERATORS_DIALOG_ERROR', error)
			}
			throw error
		} finally {
			pendingRequestsCount = Math.max(0, pendingRequestsCount - 1)
			if (pendingRequestsCount === 0) {
				commit('SET_OPERATORS_DIALOG_LOADING', false)
			}
		}
	},

	async fetchOperatorsDialogOperatorOptions({ commit, state }) {
		if (state.operatorOptionsLoading || state.operatorOptions.length) {
			return state.operatorOptions
		}

		try {
			commit('SET_OPERATORS_DIALOG_OPERATOR_OPTIONS_LOADING', true)
			const data = await workPlaceListApi.getOperatorsDialogOperatorOptions()
			commit('SET_OPERATORS_DIALOG_OPERATOR_OPTIONS', data)
			return Array.isArray(data) ? data : []
		} catch (error) {
			commit('SET_OPERATORS_DIALOG_OPERATOR_OPTIONS', [])
			throw error
		}
	},

	resetOperatorsDialogView({ commit }) {
		pendingRequestsCount = 0
		commit('RESET_OPERATORS_DIALOG_DATA')
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
