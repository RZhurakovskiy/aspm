import { masterReportApi } from '@/store/services/api'

const state = {
	downTimeWeekData: [],
}

const getters = {
	getDownTimeWeekData: state => state.downTimeWeekData,
}

const mutations = {
	SET_DOWNTIME_WEEK_DATA(state, response) {
		state.downTimeWeekData = response
	},
}

const actions = {
	async fetchDowntimeWeek({ commit }, { weekId }) {
		try {
			const payload = {
				id: weekId,
			}
			const data = await masterReportApi.getDownTimeWeek(payload)
			commit('SET_DOWNTIME_WEEK_DATA', data)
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
