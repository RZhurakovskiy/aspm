import { masterReportApi } from '@/store/services/api'

const state = {
	downTimeDayData: [],
}

const getters = {
	getDownTimeDayData: state => state.downTimeDayData,
}

const mutations = {
	SET_DOWNTIME_DAY_DATA(state, response) {
		state.downTimeDayData = response
	},
}

const actions = {
	async fetchDowntimeDay({ commit }, { dayId }) {
		try {
			const payload = {
				id: dayId,
			}
			const data = await masterReportApi.getDownTimeDay(payload)
			commit('SET_DOWNTIME_DAY_DATA', data)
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
