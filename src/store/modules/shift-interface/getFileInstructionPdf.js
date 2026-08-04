import { shiftInterfaceApi } from '@/store/services/api'

const state = {
	pdfData: null,
}

const getters = {
	getPdfData: state => state.pdfData,
}

const mutations = {
	SET_DATA(state, response) {
		state.pdfData = response
	},
}

const actions = {
	async getFileInstructionPdf({ commit }, img_url) {
		try {
			const data = await shiftInterfaceApi.getFileInstructionPdf(img_url)

			commit('SET_DATA', data)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	getters,
	actions,
}
