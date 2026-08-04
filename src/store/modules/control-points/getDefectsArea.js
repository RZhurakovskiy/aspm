import { controlPointsApi } from '@/store/services/api'

const state = {
	areaDefectsData: [],
	loading: false,
	showProgress: false,
	loadingProgress: 0,
}

const getters = {
	getAreaDefectsData: state => state.areaDefectsData,
	getLoading: state => state.loading,
	getShowProgress: state => state.showProgress,
	getLoadingProgress: state => state.loadingProgress,
}

const mutations = {
	SET_AREA_DEFECTS_DATA(state, response) {
		state.areaDefectsData = response
	},
	SET_LOADING(state, response) {
		state.loading = response
	},
	SET_SHOW_PROGRESS(state, response) {
		state.showProgress = response
	},
	SET_LOADING_PROGRESS(state, response) {
		state.loadingProgress = response
	},
}

const actions = {
	async fetchDefectsArea({ commit }, areaId) {
		commit('SET_LOADING', true)
		commit('SET_SHOW_PROGRESS', true)
		commit('SET_LOADING_PROGRESS', 0)

		const payload = { id_area: areaId }

		try {
			commit('SET_LOADING_PROGRESS', 30)
			const data = await controlPointsApi.fetchDefectsArea(payload)
			commit('SET_LOADING_PROGRESS', 70)
			commit('SET_AREA_DEFECTS_DATA', data)
		} catch (error) {
			throw error
		} finally {
			commit('SET_LOADING_PROGRESS', 100)
			setTimeout(() => {
				commit('SET_LOADING', false)
				commit('SET_SHOW_PROGRESS', false)
				commit('SET_LOADING_PROGRESS', 0)
			}, 200)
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
