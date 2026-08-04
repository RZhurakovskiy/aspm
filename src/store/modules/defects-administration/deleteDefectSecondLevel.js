import { defectsAdministrationApi } from '@/store/services/api'

const actions = {
	async fetchDeleteSecondLevelDefect({}, defect) {
		const id = defect.id

		try {
			await defectsAdministrationApi.fetchDeleteSecondLevelDefect(id)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,

	actions,
}
