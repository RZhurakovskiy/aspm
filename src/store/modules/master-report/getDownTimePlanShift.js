import { masterReportApi } from '@/store/services/api'

const state = {
	downTimePlanShiftData: [],
}

const getters = {
	getDownTimePlanShiftData: state => state.downTimePlanShiftData,
}

const mutations = {
	SET_DOWNTIME_PLAN_SHIFT_DATA(state, response) {
		state.downTimePlanShiftData = response
	},
}

const actions = {
	async fetchDowntimePlanShift({ commit }, { shiftId }) {
		try {
			const payload = {
				id: shiftId,
			}
			const data = await masterReportApi.getDownTimePlanShift(payload)
			commit('SET_DOWNTIME_PLAN_SHIFT_DATA', data)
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
