import { masterReportApi } from '@/store/services/api'

const state = {
	nrftDayData: [],
}

const getters = {
	getNrftDayData: state => state.nrftDayData,
}

const mutations = {
	SET_NRFT_DAY_DATA(state, response) {
		state.nrftDayData = response
	},
}

const actions = {
	async fetchNrftDay({ commit }, { dayId }) {
		try {
			const payload = {
				id: dayId,
			}
			const data = await masterReportApi.getNrftDay(payload)
			commit('SET_NRFT_DAY_DATA', data)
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
