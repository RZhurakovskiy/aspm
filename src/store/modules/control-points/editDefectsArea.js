import { controlPointsApi } from '@/store/services/api'

const actions = {
	async fetchEditDefectsArea({ commit }, payload) {
		console.log(payload)

		try {
			const data = await controlPointsApi.fetchEditDefectsArea(payload)
			console.log(data)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,

	actions,
}
