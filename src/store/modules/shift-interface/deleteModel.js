import { shiftInterfaceApi } from '@/store/services/api'

const state = {
	message: null,
	isLoading: false,
}

const mutations = {
	SET_MESSAGE_DATA(state, response) {
		state.message = response
	},

	SET_LOADING(state, response) {
		state.isLoading = response
	},
}

const actions = {
	async delModel({ commit }, { modelId }) {
		try {
			commit('SET_LOADING', true)

			const payload = {
				id: modelId,
			}
			await shiftInterfaceApi.deleteModel(payload)

			commit('SET_LOADING', false)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
}
