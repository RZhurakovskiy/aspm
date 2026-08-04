// stateModalWindow.js
const state = {
	showModalWindowEdit: false,
	showModalWindowAdd: false,
	showModalWindowSecondLevel: false,
	showModalWindowAddSecondLevelDefect: false,
	showModalWindowEditOneLevelDefect: false,
	currentEditItem: null,
	currentEditItemSecondLevelDefect: null,
}

const getters = {
	getStateWindowEdit: state => state.showModalWindowEdit,
	getCurrentEditItem: state => state.currentEditItem,
	getCurrentEditItemSecondLevelDefect: state =>
		state.currentEditItemSecondLevelDefect,
	getStateWindowAdd: state => state.showModalWindowAdd,
	getStateWindowAddSecondLevelDefect: state =>
		state.showModalWindowAddSecondLevelDefect,
	getStateWindowEditOneLevelDefect: state =>
		state.showModalWindowEditOneLevelDefect,
}

const mutations = {
	SET_STATE_WINDOW_EDIT(state, data) {
		state.showModalWindowEdit = data
	},
	SET_STATE_WINDOW_ADD(state, data) {
		state.showModalWindowAdd = data
	},
	SET_STATE_WINDOW_ADD_SECOND_DEFECT(state, data) {
		state.showModalWindowAddSecondLevelDefect = data
	},

	SET_CURRENT_ITEM(state, item) {
		state.currentEditItem = item
	},
	SET_CURRENT_ITEM_SECOND_LEVEL_DEFECT(state, defect) {
		state.currentEditItemSecondLevelDefect = defect
	},
	CLEAR_CURRENT_ITEM(state) {
		state.currentEditItem = null
	},
	SET_STATE_WINDOW_EDIT_ONE_LEVEL_DEFECT(state, data) {
		state.showModalWindowEditOneLevelDefect = data
	},
}

const actions = {
	toggleModalAdd({ commit, state }) {
		const newValue = !state.showModalWindowAdd
		commit('SET_STATE_WINDOW_ADD', newValue)
	},
	toggleModalEdit({ commit, state }) {
		const newValue = !state.showModalWindowEdit
		commit('SET_STATE_WINDOW_EDIT', newValue)
	},

	toggleModalAddSecondDefect({ commit, state }) {
		const newValue = !state.showModalWindowAddSecondLevelDefect
		commit('SET_STATE_WINDOW_ADD_SECOND_DEFECT', newValue)
	},

	setCurrentEditItem({ commit }, item) {
		commit('SET_CURRENT_ITEM', item)
	},
	setCurrentEditItemSecondLevelDefect({ commit }, defect) {
		commit('SET_CURRENT_ITEM_SECOND_LEVEL_DEFECT', defect)
	},
	clearCurrentEditItemAndClose({ commit }) {
		commit('CLEAR_CURRENT_ITEM')
		commit('SET_STATE_WINDOW_EDIT', false)
	},
	toggleModalEditOneLevelDefect({ commit, state }) {
		const newValue = !state.showModalWindowEditOneLevelDefect
		commit('SET_STATE_WINDOW_EDIT_ONE_LEVEL_DEFECT', newValue)
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
