import { httpServer } from '@/api/httpClient'
import mergeSnapshotFormsWithIteration from './mergeSnapshotWithIteration'

const state = {
	circleMainData: [],
	/** Ответ get_circle_iteration без merge со снимком BRL4 — для UI, где нужны «сырые» формы ASPM */
	circleIterationRaw: null,
	/** Метрики таблицы «Настройки» из snapshot (только get_period_results_snapshot) */
	snapshotTableMetrics: null,
}

const mutations = {
	SET_CIRCLE_MAIN_DATA(state, payload) {
		state.circleMainData = payload
	},
	SET_SNAPSHOT_TABLE_METRICS(state, payload) {
		state.snapshotTableMetrics = payload
	},
	SET_CIRCLE_ITERATION_RAW(state, payload) {
		state.circleIterationRaw = payload
	},
}

const getters = {
	getCircleMainData: state => state.circleMainData,
	/** Только ASPM; при открытии только снимка — null */
	getCircleIterationRaw: state => state.circleIterationRaw,
	getSnapshotTableMetrics: state => state.snapshotTableMetrics,
}

const actions = {
	/**
	 * @param {Object} payload
	 * @param {string|number} payload.shiftId
	 * @param {'iteration'|'snapshot'} [payload.source='iteration'] snapshot — только просмотр из brl4.period_results_snapshot (ShiftInterfaceCopy)
	 */
	async getCircleIteration({ commit }, { shiftId, source = 'iteration' }) {
		try {
			const url =
				source === 'snapshot'
					? '/master_workplace/get_period_results_snapshot'
					: '/master_workplace/get_circle_iteration'
			const response = await httpServer.post(url, {
				shift_id: shiftId,
			})
			const data = response.data.data

			commit('SET_CIRCLE_MAIN_DATA', data ?? {})
			if (source === 'snapshot') {
				commit('SET_CIRCLE_ITERATION_RAW', null)
				commit(
					'SET_SNAPSHOT_TABLE_METRICS',
					response.data.snapshotTableMetrics ?? null
				)
			} else {
				commit('SET_CIRCLE_ITERATION_RAW', data ?? {})
				commit('SET_SNAPSHOT_TABLE_METRICS', null)
			}
		} catch (error) {
			throw error
		}
	},

	/**
	 * Только `snapshotTableMetrics` из BRL4 (`get_period_results_snapshot`), без перезаписи `circleMainData`.
	 * Нужен после «живой» перезагрузки кругов (`getCircleIteration` с `iteration`), чтобы не затирать
	 * aspm-данные снимком period_results.
	 */
	async loadSnapshotTableMetrics({ commit }, { shiftId }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/get_period_results_snapshot',
				{ shift_id: shiftId }
			)
			commit('SET_SNAPSHOT_TABLE_METRICS', response.data.snapshotTableMetrics ?? null)
		} catch (err) {
			console.warn('getCircleIteration/loadSnapshotTableMetrics', err)
		}
	},

	/**
	 * ShiftInterfaceCopy: параллельно BRL4-снимок + ASPM-итерация, в стор — merge
	 * (имена моделей из snapshot, типы пропусков из iteration) и snapshotTableMetrics.
	 */
	async loadCopyInterfaceCircleData({ commit }, { shiftId }) {
		const [snapRes, iterRes] = await Promise.all([
			httpServer.post('/master_workplace/get_period_results_snapshot', {
				shift_id: shiftId,
			}),
			httpServer.post('/master_workplace/get_circle_iteration', {
				shift_id: shiftId,
			}),
		])
		const snapData = snapRes.data.data ?? {}
		const iterData = iterRes.data.data ?? {}
		commit('SET_CIRCLE_ITERATION_RAW', iterData)
		const merged = mergeSnapshotFormsWithIteration(snapData, iterData)
		commit('SET_CIRCLE_MAIN_DATA', merged)
		commit(
			'SET_SNAPSHOT_TABLE_METRICS',
			snapRes.data.snapshotTableMetrics ?? null
		)
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
}
