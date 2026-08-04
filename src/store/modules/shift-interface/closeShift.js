import { shiftInterfaceApi } from '@/store/services/api'

const actions = {
	async closedShift({ commit }, { id, seriyaFinalTimeTotal }) {
		try {
			await shiftInterfaceApi.closedShift(id, { seriyaFinalTimeTotal })
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
