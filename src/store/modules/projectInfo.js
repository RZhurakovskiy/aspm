export default {
	namespaced: true,
	state: {
		project: null,
		database: null,
		system: null,
		environment: null,
	},
	mutations: {
		SET_PROJECT_INFO(state, payload) {
			state.project = payload.project || null
			state.database = payload.database || null
			state.system = payload.system || null
			state.environment = payload.environment || null
		},
	},
	actions: {
		saveProjectInfo({ commit }, data) {
			commit('SET_PROJECT_INFO', data)
		},
	},
	getters: {
		getProject: state => state.project,
		getDatabase: state => state.database,
		getSystem: state => state.system,
		getEnvironment: state => state.environment,
	},
}
