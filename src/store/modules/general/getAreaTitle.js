import { masterReportApi } from '@/store/services/api'

const state = {
	fag18Way: false,
}

const getters = {
	getFlag18Way: state => state.fag18Way,
}

const mutations = {
	SET_FLAG_18_WAY(state, response) {
		state.fag18Way = response
	},
}

const actions = {
	async fetchAreaTitle({ commit }, { areaId }) {
		try {
			const payload = {
				id: areaId,
			}
			const data = await masterReportApi.getAreaTitle(payload)
			commit('SET_FLAG_18_WAY', data.flag_18_way)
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
