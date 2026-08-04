import { httpServer } from '@/api/httpClient'
const state = {
	message: null,
}
const getters = {
	getMessage: state => state.message,
}
const mutations = {
	SET_MESSAGE(state, response) {
		state.message = response
	},
}

const actions = {
	async sendReport({ commit }, { payload }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/send_email_work_group',
				payload
			)
			commit('SET_MESSAGE', response.data.message)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
	mutations,
	state,
	getters,
}
