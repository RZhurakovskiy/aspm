import { masterReportApi } from '@/store/services/api'

const state = {
	scrapShiftData: [],
}

const getters = {
	getScrapShiftData: state => state.scrapShiftData,
}

const mutations = {
	SET_SCRAP_SHIFT_DATA(state, response) {
		state.scrapShiftData = response
	},
}

const actions = {
	async fetchScrapShift({ commit }, { shiftId }) {
		try {
			const payload = {
				id: shiftId,
			}
			const data = await masterReportApi.getScrapShift(payload)
			commit('SET_SCRAP_SHIFT_DATA', data)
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
