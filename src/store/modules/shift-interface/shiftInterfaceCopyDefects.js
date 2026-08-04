import { httpServer } from "@/api/httpClient"



const state = {

	/** Сумма quant по ключу колонки snapshot (`snapshot-exit-N`) для текущей загрузки смены */

	totalsBySnapshotColumnKey: {},

}



const mutations = {

	SET_INTERFACE_COPY_DEFECT_TOTALS(state, totals) {

		state.totalsBySnapshotColumnKey =

			totals && typeof totals === "object" ? totals : {}

	},

}



const getters = {

	totalsBySnapshotColumnKey: s => s.totalsBySnapshotColumnKey,

}



const actions = {

	/**

	 * Загрузка дефектов из таблицы shift_interface_copy_defects для колонки snapshot.

	 * @returns {Promise<Array>}

	 */

	async fetchDefects(ctx, { id_shift, snapshot_column_key }) {

		const { data } = await httpServer.post(

			"/master_workplace/get_shift_interface_copy_defects",

			{

				id_shift,

				snapshot_column_key,

			},

		)

		return data.defects || []

	},



	/**

	 * Суммы quant по всем колонкам snapshot смены (для «Выход» в таблице).

	 */

	async fetchDefectTotalsForShift({ commit }, { id_shift }) {

		const { data } = await httpServer.post(

			"/master_workplace/get_shift_interface_copy_defect_totals",

			{ id_shift },

		)

		commit("SET_INTERFACE_COPY_DEFECT_TOTALS", data.totals || {})

	},



	/**

	 * Сохранение дефектов (полная замена строк по id_shift + snapshot_column_key).

	 */

	async saveDefects(ctx, payload) {

		return httpServer.post(

			"/master_workplace/save_shift_interface_copy_defects",

			payload,

		)

	},

}



export default {

	namespaced: true,

	state,

	mutations,

	getters,

	actions,

}

