import { masterReportApi } from '@/store/services/api'

const state = {
	nrftWeekData: [],
}

const getters = {
	getNrftWeekData: state => state.nrftWeekData,
}

const mutations = {
	SET_NRFT_WEEK_DATA(state, response) {
		state.nrftWeekData = response
	},
}

const actions = {
	async fetchNrftWeek({ commit }, { weekId }) {
		try {
			const payload = {
				id: weekId,
			}
			const data = await masterReportApi.getNrftWeek(payload)
			commit('SET_NRFT_WEEK_DATA', data)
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
	getters,
}
