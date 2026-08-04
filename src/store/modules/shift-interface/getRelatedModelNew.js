import { httpServer } from '@/api/httpClient'

const state = {
	relatedModel: [],
}

const mutations = {
	SET_RELATED_MODEL_ARRAY(state, payload) {
		state.relatedModel = payload
	},
}

const actions = {
	async fetchRelatedModel({ commit }, { shiftId, seriesDevelopment }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/related_model_new',
				{
					Series_Development: seriesDevelopment,
					id_shift: shiftId,
				}
			)

			const data = response.data.message

			commit('SET_RELATED_MODEL_ARRAY', data)
		} catch (error) {
			throw new Error('Ошибка получения данных')
		}
	},
}
export default {
	namespaced: true,
	actions,
	state,
	mutations,
}
