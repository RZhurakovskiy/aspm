import { httpServer } from '@/api/httpClient'

const state = {
	defectsSecondLevel: [],
	defectsSecondLevelActive: [],
	defectsSecondLevelNotActive: [],
}

const getters = {
	getDefectSecondLevel: state => state.defectsSecondLevel,
	getDefectsSecondLevelActive: state => state.defectsSecondLevelActive,
	getDefectsSecondLevelNotActive: state => state.defectsSecondLevelNotActive,
}

const mutations = {
	SET_DEFECTS_SECOND_LEVEL(state, data) {
		state.defectsSecondLevel = data
		state.defectsSecondLevelActive = data.filter(
			item => item.status_top === true
		)
		state.defectsSecondLevelNotActive = data.filter(
			item => item.status_top === false
		)
	},
}

const actions = {
	async fetchDefectsSecondLevel({ commit }, { payload }) {
		try {
			const response = await httpServer.post(
				'/defects/defects_get_area_2lvl',
				payload
			)

			const data = response.data
			commit('SET_DEFECTS_SECOND_LEVEL', data)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
