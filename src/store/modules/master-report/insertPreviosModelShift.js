import { masterReportApi } from '@/store/services/api'

const actions = {
	async fetchInsertPreviosModelShift({ commit }, payload) {
		try {
			await masterReportApi.insertPreviosModelShift(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
