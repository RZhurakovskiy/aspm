import { shiftInterfaceApi } from '@/store/services/api'

const state = {
	successMessage: null,
}

const mutations = {
	SET_SUCCESS_MESSAGE(state, message) {
		state.successMessage = message
	},
}

const actions = {
	async createModel({ commit }, payload) {
		console.log(shiftInterfaceApi)

		try {
			const data = await shiftInterfaceApi.addModelToShift(payload)
			commit('SET_SUCCESS_MESSAGE', data.message)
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
