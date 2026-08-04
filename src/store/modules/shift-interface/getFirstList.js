import { shiftInterfaceApi } from '@/store/services/api'

const state = {
	showArticlesData: null,
	message: null,
}

const getters = {
	getArticlesData: state => state.showArticlesData,
}

const mutations = {
	SET_ARTICLES_DATA_ARRAY(state, response) {
		state.showArticlesData = response
	},

	SET_MESSAGE(state, response) {
		state.message = response
	},
}

const actions = {
	async fetchFirstList({ commit }, { modelArticle }) {
		try {
			const data = await shiftInterfaceApi.getFirstList(modelArticle)
			commit('SET_ARTICLES_DATA_ARRAY', data)
		} catch (error) {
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
