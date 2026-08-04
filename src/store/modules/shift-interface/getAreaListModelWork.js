import { shiftInterfaceApi } from '@/store/services/api'

const state = {
	areasData: [],
}

const getters = {
	areasData: state => state.areasData,

	selectedAreaID: state => {
		return state.areasData.filter(area => area.status).map(area => area.id)
	},
}

const mutations = {
	SET_AREAS_ARRAY(state, payload) {
		state.areasData = payload.map(area => ({
			...area,
			status: Boolean(area.status),
		}))
	},
	UPDATE_AREA_STATUS(state, { id, status }) {
		const area = state.areasData.find(area => area.id === id)
		if (area) {
			area.status = status
		}
	},
}

const actions = {
	async fetchAreaListModelWork({ commit }, { layoutId, areaId }) {
		try {
			const payload = {
				layout_id: layoutId,
				area_id: areaId,
			}

			const data = await shiftInterfaceApi.fetchAreaListModelWork(payload)

			commit('SET_AREAS_ARRAY', data)
		} catch (error) {
			console.error('Ошибка загрузки списка участков:', error)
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
