import { masterReportApi } from '@/store/services/api'

const state = {
	scrapWeekData: [],
}

const getters = {
	getScrapWeekData: state => state.scrapWeekData,
}

const mutations = {
	SET_SCRAP_WEEK_DATA(state, response) {
		state.scrapWeekData = response
	},
}

const actions = {
	async fetchScrapWeek({ commit }, { weekId }) {
		try {
			const payload = {
				id: weekId,
			}
			const data = await masterReportApi.getScrapWeek(payload)
			commit('SET_SCRAP_WEEK_DATA', data)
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
