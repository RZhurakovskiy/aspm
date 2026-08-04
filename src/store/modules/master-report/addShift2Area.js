import { masterReportApi } from '@/store/services/api'

const state = {
	shiftId: null,
}

const getters = {
	getModelId: state => state.shiftId,
}

const mutations = {
	SET_SHIFT_ID(state, response) {
		state.shiftId = response
	},
}

const actions = {
	async openShiftEdit({ commit }, { areaId, payloadForm }) {
		try {
			const payload = {
				area_id: areaId,
				...payloadForm,
			}

			const dataId = await masterReportApi.openShift(payload)

			commit('SET_SHIFT_ID', dataId)
		} catch (error) {
			console.error('Ошибка в action:', error)
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
}
