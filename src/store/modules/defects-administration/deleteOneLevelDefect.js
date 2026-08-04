import { defectsAdministrationApi } from '@/store/services/api'

const actions = {
	async fetchDeleteOneLevelDefect({}, defect) {
		try {
			await defectsAdministrationApi.fetchDeleteOneLevelDefect(defect.id)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
