const state = {
	isMinimized: false,
}

const getters = {
	// через геттер получу в родителе переменную из state
	getIsMinimized: state => state.isMinimized,
}

const mutations = {
	SET_IS_MINIMIZED(state, payload) {
		state.isMinimized = payload
	},
	// мутация state сворачивания
}

const actions = {
	// экшн для клика, получу через диспечера
	// одна функция для раскрытия меняет мутацию на !state.isMinimized
	toggleMinimize({ commit, state }) {
		commit('SET_IS_MINIMIZED', !state.isMinimized)
	},
}

export default {
	namespaced: true,
	state,
	actions,
	mutations,
	getters,
}
