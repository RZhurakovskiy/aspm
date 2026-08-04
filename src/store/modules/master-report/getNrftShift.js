import { masterReportApi } from '@/store/services/api'

const state = {
	nrftShiftData: [],
}

const getters = {
	getNrftShiftData: state => state.nrftShiftData,
}

const mutations = {
	SET_NRFT_SHIFT_DATA(state, response) {
		state.nrftShiftData = response
	},
}

const actions = {
	async fetchNrftShift({ commit }, { shiftId }) {
		try {
			const payload = {
				id: shiftId,
			}
			const data = await masterReportApi.getNrftShift(payload)
			commit('SET_NRFT_SHIFT_DATA', data)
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
