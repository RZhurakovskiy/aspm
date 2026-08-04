import { defectsAdministrationApi } from '@/store/services/api'

const actions = {
	async addSecondLevelDefects({ commit }, payload) {
		try {
			await defectsAdministrationApi.fetchAddSecondLevelDefects(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,

	actions,
}
