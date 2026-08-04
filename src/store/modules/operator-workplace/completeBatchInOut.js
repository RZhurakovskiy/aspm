import { operatorWorkplaceApi } from '@/store/services/api'

const state = {
	message: null,
}

const getters = {
	getMessage: state => state.message,
}

const mutations = {
	SET_MESSAGE(state, data) {
		state.message = data
	},
}

const actions = {
	async completeBatchInOut(
		{ commit },
		{ areaId, modelId, in_value, out_value }
	) {
		try {
			const payload = {
				area_id: areaId,
				id: modelId,
				in_value: in_value,
				out_value: out_value,
			}

			const data = await operatorWorkplaceApi.completeBatchInOut(payload)

			const { message } = data.message

			commit('SET_MESSAGE', message)
		} catch (error) {
			console.error(
				'Ошибка при вызове getModelWorkToFixWorkBatchStatus:',
				error
			)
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
