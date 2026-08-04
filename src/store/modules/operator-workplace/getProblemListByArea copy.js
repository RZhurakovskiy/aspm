import { operatorWorkplaceApi } from '@/store/services/api'

const state = {
	downTimers: [],
}

const getters = {
	getDownTimers: state => state.downTimers,
}

const mutations = {
	SET_DOWN_TIMERS(state, data) {
		state.downTimers = data
	},
}

const actions = {
	async fetchProblemListByArea({ commit }, { areaId }) {
		try {
			const payload = {
				point_id: areaId,
			}
			const data = await operatorWorkplaceApi.fetchProblemListByArea(payload)

			commit('SET_DOWN_TIMERS', data)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	getters,
	actions,
}
