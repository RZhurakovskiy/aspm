// shift-interface/saveEditSettingsFormSpeed.js

import { httpServer } from '@/api/httpClient'

const actions = {
	async saveSettings({ commit }, payload) {
		try {
			await httpServer.post('/master_workplace/editSettingsFormSpeed', payload)
		} catch (error) {
			throw error
		}
	},
}
export default {
	namespaced: true,
	actions,
}
