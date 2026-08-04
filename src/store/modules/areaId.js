export default {
	state: {
		areaId: localStorage.getItem('areaId')
			? Number(localStorage.getItem('areaId'))
			: null,
	},
	getters: {},
	mutations: {
		setCurrentId(state, id) {
			state.areaId = id
			localStorage.setItem('areaId', id)
		},
	},
	actions: {
		updateCurrentId({ commit }, id) {
			commit('setCurrentId', id)
		},
	},
}
