// shift-interface/saveCircleIteration.js

import { httpServer } from '@/api/httpClient'

const actions = {
	async saveChanges({ commit }, payload) {
		try {
			await httpServer.post('/master_workplace/save_circle_iteration', payload)
		} catch (error) {
			throw error
		}
	},
	async deleteCircle({ commit }, payload) {
		try {
			return await httpServer.post('/master_workplace/delete_last_circle', payload)
		} catch (error) {
			throw error
		}
	},
}
export default {
	namespaced: true,
	actions,
}
