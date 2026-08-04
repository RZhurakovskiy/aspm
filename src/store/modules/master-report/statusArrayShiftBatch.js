import { httpServer } from '@/api/httpClient'

const state = {
	arrayShiftBatch: [],
	status: false,
	/** Участок SNAP_AREA_ID: параллельные открытые смены и переход в ShiftInterfaceCopy */
	isSnapArea: false,
}

const mutations = {
	SET_ARRAY_SHIFT_DATA(state, response) {
		state.arrayShiftBatch = response
	},

	SET_STATUS(state, response) {
		state.status = response
	},

	SET_IS_SNAP_AREA(state, value) {
		state.isSnapArea = !!value
	},
}

const actions = {
	async fetchStatusArrayShiftBatch({ commit }, { areaId }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/status_array_shift_batch',
				{
					area_id: areaId,
				}
			)
			const arrayData = response.data.shift
			const status = response.data.status

			commit('SET_ARRAY_SHIFT_DATA', arrayData)
			commit('SET_STATUS', status)
			commit('SET_IS_SNAP_AREA', response.data.is_snap_area)
		} catch (error) {
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
}
