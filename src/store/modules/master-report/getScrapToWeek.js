import { httpServer } from '@/api/httpClient'

const state = {
	scrapDetailData: [],
}

const mutations = {
	SET_SCRAP_DETAIL_DATA(state, response) {
		state.scrapDetailData = response
	},
}

const getters = {
	getScrapDetailData: state => state.scrapDetailData,
}

const actions = {
	async fetchScrapToWeek({ commit }, { weekId, areaId }) {
		try {
			const payload = {
				id_week: weekId,
				area_id: areaId,
			}
			const response = await httpServer.post(
				'/master_workplace/get_scrap_2_week',
				payload
			)
			const data = response.data
			commit('SET_SCRAP_DETAIL_DATA', data)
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
