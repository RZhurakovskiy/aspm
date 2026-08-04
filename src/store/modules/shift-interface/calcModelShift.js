import { shiftInterfaceApi } from '@/store/services/api'

const actions = {
	async calcModelShift({ commit }, { shiftId }) {
		try {
			const payload = {
				shift_data: shiftId,
			}

			const data = await shiftInterfaceApi.calcModelShift(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,

	actions,
}
