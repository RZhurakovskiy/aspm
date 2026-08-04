import { shiftInterfaceApi } from "@/store/services/api"

const state = {
	currentModel: null,
	relatedStatus: false,
	statusWork: false,
	areaWorkBatch: [],
}

const getters = {
	getCurrentModel: state => state.currentModel,

	getStatusRelated: state => state.relatedStatus,

	getStatusWork: state => state.statusWork,

	getAreaWorkBatch: state => state.areaWorkBatch,

	selectedAreaID: state => {
		return state.areaWorkBatch
			.filter(area => area.status_work_batch)
			.map(area => area.id)
	},
}

const mutations = {
	SET_CURRENT_MODEL(state, response) {
		state.currentModel = response
	},
	SET_RELATED_STATUS(state, response) {
		state.relatedStatus = response
	},

	SET_STATUS_WORK(state, response) {
		state.statusWork = response
	},

	SET_AREA_WORK_BATCH(state, response) {
		state.areaWorkBatch = response
	},
}

const actions = {
	async fetchCurrentModelData({ commit }, modelId) {
		try {
			const data = await shiftInterfaceApi.getCurrentModelData(modelId)

			commit("SET_CURRENT_MODEL", data)

			commit("SET_RELATED_STATUS", data.status_related)

			commit("SET_STATUS_WORK", data.status_in_work)

			commit("SET_AREA_WORK_BATCH", data.area_work_batch)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	getters,
	actions,
	mutations,
}
