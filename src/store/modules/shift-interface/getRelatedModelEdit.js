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
	async fetchRelatedModel({ commit }, { shiftId, seriesDevelopment, idModel }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/related_model_edit',
				{
					Series_Development: seriesDevelopment,
					id_shift: shiftId,
					id_model: idModel,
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
