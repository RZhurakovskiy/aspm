import { masterReportApi } from '@/store/services/api'

const state = {
	scrapDayData: [],
}

const getters = {
	getScrapDayData: state => state.scrapDayData,
}

const mutations = {
	SET_SCRAP_DAY_DATA(state, response) {
		state.scrapDayData = response
	},
}

const actions = {
	async fetchScrapDay({ commit }, { dayId }) {
		try {
			const payload = {
				id: dayId,
			}
			const data = await masterReportApi.getScrapDay(payload)
			commit('SET_SCRAP_DAY_DATA', data)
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
