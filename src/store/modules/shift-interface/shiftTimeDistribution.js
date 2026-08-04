import { httpServer } from "@/api/httpClient"
import { DOWNTIME_TO_API_MAP } from "@/constants/downTimeTypes"

const state = {
	/**
	 * Сумма минут «Распределение времени» по apiTitle (plan_dt, maitanence_dt, …) для текущей смены.
	 * @type {Record<string, number>}
	 */
	sumsByApiTitle: {},
}

const mutations = {
	SET(state, payload) {
		state.sumsByApiTitle = payload && typeof payload === "object" ? { ...payload } : {}
	},
	RESET(state) {
		state.sumsByApiTitle = {}
	},
}

const getters = {
	/** @returns {Record<string, number>} */
	sumsByApiTitle: s => s.sumsByApiTitle,
	/** @returns (apiTitle: string) => number */
	sumByApiTitle: s => apiTitle => {
		const n = s.sumsByApiTitle[apiTitle]
		return n != null && Number.isFinite(n) ? n : 0
	},
	/** Сумма всех минут распределения (добавка к «Время итого, мин») */
	totalForFinal: s => {
		return Object.values(s.sumsByApiTitle).reduce(
			(a, v) => a + (Number.isFinite(v) ? v : 0),
			0
		)
	},
}

const actions = {
	/**
	 * Загрузка get_shift_time_distribution и агрегирование по DOWNTIME_TO_API_MAP.
	 * @param {string|number} shiftId
	 */
	async fetch({ commit }, shiftId) {
		if (shiftId == null || shiftId === "") {
			commit("RESET")
			return
		}
		try {
			const { data } = await httpServer.post(
				"/master_workplace/get_shift_time_distribution",
				{ id_shift: shiftId },
				{ headers: { Authorization: "Bearer " + (localStorage.jwt || "") } }
			)
			const rows = Array.isArray(data.rows) ? data.rows : []
			const sums = {}
			for (const r of rows) {
				const t = r.type_downtime
				if (t == null || t === "") continue
				const map = DOWNTIME_TO_API_MAP[t]
				if (!map || !map.apiTitle) continue
				const k = map.apiTitle
				const n = parseFloat(r.time_downtime)
				if (!Number.isFinite(n)) continue
				sums[k] = (sums[k] || 0) + n
			}
			for (const k of Object.keys(sums)) {
				sums[k] = Math.round(sums[k] * 100) / 100
			}
			commit("SET", sums)
		} catch (e) {
			console.warn("shiftTimeDistribution/fetch", e)
			commit("SET", {})
		}
	},
	reset({ commit }) {
		commit("RESET")
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	getters,
	actions,
}
