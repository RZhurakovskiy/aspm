import { masterReportApi } from '@/store/services/api'

const state = {
	downTimePlanWeekData: [],
}

const getters = {
	getDownTimePlanWeekData: state => state.downTimePlanWeekData,
}

const mutations = {
	SET_DOWNTIME_PLAN_WEEK_DATA(state, response) {
		state.downTimePlanWeekData = response
	},
}

const actions = {
	async fetchDowntimePlanWeek({ commit }, { weekId }) {
		try {
			const payload = {
				id: weekId,
			}
			const data = await masterReportApi.getDownTimePlanWeek(payload)
			commit('SET_DOWNTIME_PLAN_WEEK_DATA', data)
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
