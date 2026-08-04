import { defectsAdministrationApi } from '@/store/services/api'

const actions = {
	async fetchEditOneLevelDefect({}, payload) {
		try {
			await defectsAdministrationApi.fetchEditOneLevelDefect(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
