import { defectsAdministrationApi } from '@/store/services/api'

const state = {
	defectsSecondLevelData: [],
}

const getters = {
	getSecondLevelDefectsData: state => state.defectsSecondLevelData,
}

const mutations = {
	SET_DEFECTS_SECOND_LEVEL(state, response) {
		state.defectsSecondLevelData = response
	},
}

const actions = {
	async fetchSecondLevelDefects({ commit }, payload) {
		try {
			const data = await defectsAdministrationApi.fetchSecondLevelDefects(
				payload
			)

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
