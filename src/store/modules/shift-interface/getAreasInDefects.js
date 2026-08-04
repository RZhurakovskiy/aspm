import { shiftInterfaceApi } from '@/store/services/api'

const state = {
	defectsFirstLevel: [],
	error: null,
	isLoading: false,
	defectsSecondLevelByParent: {},
}

const mutations = {
	SET_DEFECTS_FIRST_LEVEL(state, payload) {
		state.defectsFirstLevel = payload
	},

	SET_DEFECTS_SECOND_LEVEL(state, { parentId, data }) {
		if (!state.defectsSecondLevelByParent) {
			state.defectsSecondLevelByParent = {}
		}
		state.defectsSecondLevelByParent[parentId] = data
	},

	SET_IS_LOADING(state, payload) {
		state.isLoading = payload
	},

	SET_ERROR(state, payload) {
		state.error = payload
	},

	CLEAR_ALL(state) {
		state.defectsFirstLevel = []
		state.defectsSecondLevelByParent = {}
		state.error = null
	},
}

const getters = {
	getDefectsFirstLevel: state => state.defectsFirstLevel,

	getAllDefectsSecondLevelFlat: state => {
		return Object.values(state.defectsSecondLevelByParent).flat()
	},

	getDefectsSecondLevelByParent: state => parentId => {
		return state.defectsSecondLevelByParent[parentId] || []
	},
}

const actions = {
	async fetchDefectsFirstLevel({ commit, state }, { areaId }) {
		if (state.defectsFirstLevel.length > 0) return

		commit('SET_IS_LOADING', true)
		try {
			const payload = { id_area: areaId }
			const data = await shiftInterfaceApi.fetchDefectsFirstLevel(payload)
			commit('SET_DEFECTS_FIRST_LEVEL', data)
		} catch (error) {
			const message =
				error.message ||
				error.response?.data?.message ||
				error.response?.statusText ||
				'Ошибка при загрузке дефектов 1-го уровня'
			commit('SET_ERROR', message)
		} finally {
			commit('SET_IS_LOADING', false)
		}
	},

	async fetchDefectsSecondLevel({ commit, state, dispatch }, { parentId }) {
		if (state.defectsSecondLevelByParent[parentId]?.length > 0) {
			return
		}

		commit('SET_IS_LOADING', true)
		try {
			const payload = {
				id_defects_1lvl: parentId,
			}
			const data = await shiftInterfaceApi.fetchDefectsSecondLevel(payload)
			commit('SET_DEFECTS_SECOND_LEVEL', { parentId, data })
		} catch (error) {
			const message =
				error.message ||
				error.response?.data?.message ||
				error.response?.statusText ||
				'Ошибка при загрузке дефектов 2-го уровня'
			commit('SET_ERROR', message)
		} finally {
			commit('SET_IS_LOADING', false)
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
