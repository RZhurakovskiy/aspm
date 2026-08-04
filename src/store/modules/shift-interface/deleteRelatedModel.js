import { shiftInterfaceApi } from '@/store/services/api'

const actions = {
	async deleteRelatedModel({ commit }, modelId) {
		try {
			const payload = {
				id_model: modelId,
			}
			await shiftInterfaceApi.deleteRelatedModel(payload)
		} catch (error) {
			console.error('Ошибка при загрузке данных:', error)
			throw error
		}
	},
}

export default {
	namespaced: true,

	actions,
}
