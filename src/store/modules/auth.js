const state = {
	role: localStorage.getItem('role') || '',
	fullname: localStorage.getItem('fullname') || '',
	isAuthenticated: false,
	expiresIn: localStorage.getItem('expiresIn') || null,
	flagDefectsAdmin: false,
}

const mutations = {
	SET_USER_DATA(state, { role, fullname, expiresIn, flagDefectsAdmin }) {
		state.role = role
		state.fullname = fullname
		state.expiresIn = expiresIn
		state.isAuthenticated = true
		state.flagDefectsAdmin = flagDefectsAdmin.flag_defects_admin
		localStorage.setItem('role', role)
		localStorage.setItem('fullname', fullname)
		localStorage.setItem('expiresIn', expiresIn)
	},
	CLEAR_USER_DATA(state) {
		state.role = ''
		state.fullname = ''
		state.expiresIn = null
		state.isAuthenticated = false
		localStorage.removeItem('role')
		localStorage.removeItem('fullname')
		localStorage.removeItem('expiresIn')
	},
}

const actions = {
	updateUser({ commit }, userData) {
		commit('SET_USER_DATA', userData)
	},
	clearUser({ commit }) {
		commit('CLEAR_USER_DATA')
	},
}

const getters = {
	role: state => state.role,
	fullname: state => state.fullname,
	isAuthenticated: state => state.isAuthenticated,
	expiresIn: state => state.expiresIn,
	getFlagDefectsAdmin: state => state.flagDefectsAdmin,
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
}
