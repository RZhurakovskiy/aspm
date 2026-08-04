export default {
	namespaced: true,

	state: {
		modelListToSelected: [],
	},

	mutations: {
		SET_MODEL_LIST(state, payload) {
			state.modelListToSelected = payload
		},
	},

	actions: {
		updateModelList({ commit }, data) {
			commit('SET_MODEL_LIST', data)
		},
	},

	getters: {
		getModelListToSelected: state => state.modelListToSelected,
	},
}
