import { masterReportApi } from '@/store/services/api'

const state = {
	downTimePlanDayData: [],
}

const getters = {
	getDownTimePlanDayData: state => state.downTimePlanDayData,
}

const mutations = {
	SET_DOWNTIME_PLAN_DAY_DATA(state, response) {
		state.downTimePlanDayData = response
	},
}

const actions = {
	async fetchDowntimePlanDay({ commit }, { dayId }) {
		try {
			const payload = {
				id: dayId,
			}
			const data = await masterReportApi.getDownTimePlanDay(payload)
			commit('SET_DOWNTIME_PLAN_DAY_DATA', data)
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
