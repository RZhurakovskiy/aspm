import { masterReportApi } from '@/store/services/api'

const state = {
	downTimeShiftData: [],
}

const getters = {
	getDownTimeShiftData: state => state.downTimeShiftData,
}

const mutations = {
	SET_DOWNTIME_SHIFT_DATA(state, response) {
		state.downTimeShiftData = response
	},
}

const actions = {
	async fetchDowntimeShift({ commit }, { shiftId }) {
		try {
			const payload = {
				id: shiftId,
			}
			const data = await masterReportApi.getDownTimeShift(payload)
			commit('SET_DOWNTIME_SHIFT_DATA', data)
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
