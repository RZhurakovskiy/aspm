import { httpServer } from "@/api/httpClient"

const state = () => ({
	show: false,
	missedReleases: [],
})

const mutations = {
	SET_MISSED(state, missedReleases) {
		state.missedReleases = missedReleases
	},
	SET_SHOW(state, value) {
		state.show = value
	},
	RESET(state) {
		state.show = false
		state.missedReleases = []
	},
}

const actions = {
	// сверяем с ответом CheckAuth на каждой навигации — сервер уже отдаёт
	// актуальный список непросмотренных релизов, свой флаг "уже проверяли"
	// тут не нужен и только блокирует показ новых релизов в открытой вкладке
	evaluate({ commit }, { missedReleases } = {}) {
		commit("SET_MISSED", missedReleases || [])
		commit("SET_SHOW", Boolean(missedReleases?.length))
	},
	async acknowledge({ commit }) {
		await httpServer.post("/Auth/ack_release_version", {})
		commit("SET_SHOW", false)
		commit("SET_MISSED", [])
	},
	reset({ commit }) {
		commit("RESET")
	},
}

const getters = {
	getShow: state => state.show,
	getMissedReleases: state => state.missedReleases,
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
}
