import { httpServer } from '@/api/httpClient'

const state = {
	nextWorkBatchArticlesAll: [],
	shiftIdAbc: null,
}

const getters = {
	getNextWorkBatchArticlesAll: state => state.nextWorkBatchArticlesAll,

	getShiftIdAbc: state => state.shiftIdAbc,
}

const mutations = {
	SET_DATA(state, payload) {
		state.nextWorkBatchArticlesAll = payload
	},
	SET_SHIFT_ID_ABSOLUTE(state, payload) {
		state.shiftIdAbc = payload
	},
}
const actions = {
	async getModelWork({ commit }, { areaId }) {
		try {
			const response = httpServer.post(
				'/master_workplace/model_work_2_fix_work_batch_status',
				{
					area_id: areaId,
				}
			)
			const data = response.data.nex_work_batch_articles_all
			const shiftIdAbc = response.data.shift_id_abc
			commit('SET_DATA', data)
			commit('SET_SHIFT_ID_ABSOLUTE', shiftIdAbc)
		} catch (error) {
			console.error(error)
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
