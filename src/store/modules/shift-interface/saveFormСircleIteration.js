// shift-interface/saveEditSettingsFormSpeed.js

import { httpServer } from '@/api/httpClient'

const actions = {
	async saveBoxFormIteration({ commit }, payload) {
		try {
			await httpServer.post(
				'/master_workplace/save_box_form_iteration',
				payload
			)
		} catch (error) {
			throw error
		}
	},
}
export default {
	namespaced: true,
	actions,
}
