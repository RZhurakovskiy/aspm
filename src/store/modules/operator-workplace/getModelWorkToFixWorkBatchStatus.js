import { operatorWorkplaceApi } from '@/store/services/api'

const state = {
	allModelListData: [],
	inNextModelData: [],
	inWorkModelData: [],
	inOutModelData: [],
	shiftData: {},
	flag18Way: false,
	statusinNext: false,
	statusinWork: false,
	isLoading: false,
	defects: {},
	modelData: [],
	defectsArray: [],
}

const getters = {
	getAllModelListData: state => state.allModelListData,
	getInNextModelData: state => state.inNextModelData,
	getInWorkModelData: state => state.inWorkModelData,
	getInOutModelData: state => state.inOutModelData,
	getShiftData: state => state.shiftData,
	getStatusinNext: state => state.statusinNext,
	getStatusinWork: state => state.statusinWork,
	isLoading: state => state.isLoading,

	getFlag18Way: state => state.flag18Way,

	getDefects: state => state.defects,

	getModelData: state => state.modelData,
	getDefectsArray: state => state.defectsArray,
}

const mutations = {
	SET_ALL_MODEL_LIST_DATA(state, data) {
		state.allModelListData = data
	},
	SET_IN_NEXT_MODEL_DATA(state, data) {
		state.inNextModelData = data
	},
	SET_IN_WORK_MODEL_DATA(state, data) {
		state.inWorkModelData = data
	},
	SET_IN_OUT_MODEL_DATA(state, data) {
		state.inOutModelData = data
	},
	SET_SHIFT_DATA(state, data) {
		state.shiftData = data
	},
	SET_STATUS_IN_NEXT(state, status) {
		state.statusinNext = status
	},
	SET_STATUS_IN_WORK(state, status) {
		state.statusinWork = status
	},
	SET_LOADING(state, isLoading) {
		state.isLoading = isLoading
	},

	SET_FLAG_18_WAY(state, data) {
		state.flag18Way = data
	},

	SET_DEFECTS_DATA(state, data) {
		state.defects = data
	},

	SET_MODEL_DATA(state, data) {
		state.modelData = data
	},
	SET_DEFECTS_ARRAY(state, data) {
		state.defectsArray = data
	},
}

const actions = {
	async fetchModelWorkToFixWorkBatchStatus({ commit }, { areaId }) {
		commit('SET_LOADING', true)

		try {
			const payload = {
				area_id: areaId,
			}

			const data = await operatorWorkplaceApi.getModelWorkToFixWorkBatchStatus(
				payload
			)

			const {
				all_model_list,
				inNextModel,
				inWorkModel,
				in_out_model,
				shift_data,
				statusinNext,
				statusinWork,
				defects,
				model_data,
			} = data

			commit('SET_ALL_MODEL_LIST_DATA', all_model_list)
			commit('SET_IN_NEXT_MODEL_DATA', inNextModel)
			commit('SET_IN_WORK_MODEL_DATA', inWorkModel)
			commit('SET_IN_OUT_MODEL_DATA', in_out_model)
			commit('SET_STATUS_IN_NEXT', statusinNext)
			commit('SET_STATUS_IN_WORK', statusinWork)
			commit('SET_MODEL_DATA', model_data)
			commit('SET_DEFECTS_DATA', defects)

			commit('SET_DEFECTS_ARRAY', defects.defects) // массив который использовался для отрисовки дефектов

			if (Array.isArray(shift_data) && shift_data.length > 0) {
				const firstShift = shift_data[0]
				commit('SET_SHIFT_DATA', firstShift)
				commit('SET_FLAG_18_WAY', !!firstShift.flag_18_way)
			} else {
				commit('SET_SHIFT_DATA', {})
				commit('SET_FLAG_18_WAY', false)
			}
		} catch (error) {
			console.error(
				'Ошибка при вызове getModelWorkToFixWorkBatchStatus:',
				error
			)
			throw error
		} finally {
			commit('SET_LOADING', false)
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
