import { masterReportApi } from '@/store/services/api'

const state = {
	previosShiftModelsData: [],
	data_h: [],
}

const getters = {
	getPreviosShiftModelsData: state => state.previosShiftModelsData, // данные моделей
	getPreviosShiftDataH: state => state.data_h, // данные кругов
}

const mutations = {
	SET_MODEL_DATA(state, response) {
		state.previosShiftModelsData = response.f_r || []
		state.data_h = response.data_h || []
	},
}

const actions = {
	async fetchPreviosModelShift({ commit }, { areaId }) {
		try {
			const payload = {
				id_area: areaId,
			}
			const response = await masterReportApi.getPreviosModelShift(payload)
			commit('SET_MODEL_DATA', response)
		} catch (error) {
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
