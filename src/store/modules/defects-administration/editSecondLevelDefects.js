import { defectsAdministrationApi } from '@/store/services/api'

const state = {
	isLoading: false,
}

const mutations = {
	SET_LOADING(state, data) {
		state.isLoading = data
	},
}

const actions = {
	async fetchEditSecondLevelDefects({ commit }, payload) {
		try {
			await defectsAdministrationApi.fetchEditSecondLevelDefects(payload)
		} catch (error) {
			throw error
		} finally {
			commit('SET_LOADING', false)
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
}
