import { shiftInterfaceApi } from "@/store/services/api"

const state = {
	modelInfoArray: [],
	modelInfoLabelObject: {},
	totalSumModelInfo: [],
	financeData: [],
	shiftNumber: null,
	flagManyArticleDowntime: false,
	flagTwoWay: false,
	loadingData: true,
	loadingLabel: true,
	selectedSeries: "Серия",
	error: null,
	flagSbs: null,
}

const getters = {
	getModelInfoArray: state => state.modelInfoArray,
	getLoadingData: state => state.loadingData,
	getModelInfoLabelObject: state => state.modelInfoLabelObject,
	getTotalSumModelInfo: state => state.totalSumModelInfo,
	getSelectedSeries: state => state.selectedSeries,
	getFlagManyArticleDowntime: state => state.flagManyArticleDowntime,
	getFlagTwoWay: state => state.flagTwoWay,
	getShiftNumber: state => state.shiftNumber,
	getLoadingLabel: state => state.loadingLabel,
	getError: state => state.error,
	getFlagSbs: state => state.flagSbs,
	getRelatedModelData: state => {
		return state.modelInfoArray.map(el => ({
			id: el.id,
			model: el.model,
			type: el.type,
		}))
	},

	getFinanceData: state => state.financeData,
}

const mutations = {
	ADD_MODEL_INFO_FOR_SHIFT(
		state,
		{ shiftId, models, label, totals, shiftNumber, flags, finance }
	) {
		state.modelInfoArray = state.modelInfoArray.filter(
			model => model.id_shift !== String(shiftId)
		)

		state.modelInfoArray.push(...models)

		state.modelInfoLabelObject = label
		state.totalSumModelInfo = totals
		state.shiftNumber = shiftNumber
		state.flagManyArticleDowntime = flags.flag_18_way
		state.flagTwoWay = flags.flag_two_way
		state.financeData = finance
		state.flagSbs = flags.flag_sbs
	},

	CLEAR_ALL_MODEL_INFO(state) {
		state.modelInfoArray = []
		state.modelInfoLabelObject = {}
		state.totalSumModelInfo = []
		state.shiftNumber = null
		state.flagManyArticleDowntime = false
		state.flagTwoWay = false
		state.financeData = []
		state.flagSbs = null
	},

	SET_LOADING_DATA(state, payload) {
		state.loadingData = payload
	},

	SET_MODEL_INFO_LABEL_OBJECT(state, payload) {
		state.modelInfoLabelObject = payload
	},
	SET_FLAG_SBS(state, payload) {
		state.flagSbs = payload
	},

	SET_TOTAL_SUM_MODEL_INFO(state, payload) {
		state.totalSumModelInfo = payload
	},

	SET_SHIFT_NUMBER(state, payload) {
		state.shiftNumber = payload
	},

	SET_LOADING_LABEL(state, payload) {
		state.loadingLabel = payload
	},

	SET_FLAG_MANY_ARTICLE_DOWNTIME(state, payload) {
		state.flagManyArticleDowntime = payload
	},

	SET_FLAG_TWO_WAY(state, payload) {
		state.flagTwoWay = payload
	},

	SET_ERROR(state, payload) {
		state.error = payload
	},

	SET_FINANCE_DATA(state, payload) {
		state.financeData = payload
	},
}

const actions = {
	async getModelShiftInformation(
		{ commit, state, dispatch },
		{ shiftId, seriesDevelopment = "Серия" }
	) {
		try {
			commit("SET_LOADING_DATA", true)
			commit("SET_LOADING_LABEL", true)
			commit("SET_ERROR", null)
			dispatch("shiftTimeDistribution/reset", null, { root: true })

			const data = await shiftInterfaceApi.getModelShiftInformation(shiftId)

			const resultRefract = data.result_refract
			const shiftData = data.shift_data
			const totalResult = data.total_result_refract

			const processedModels = resultRefract.map(el => ({
				...el,
				id_shift: String(shiftId),
				relatedStatusModel: el.related_model_id_point !== null,
			}))

			const processedTotals = totalResult.map(sumObj => {
				const processed = { ...sumObj }
				for (const key in processed) {
					if (
						processed[key] === null ||
						processed[key] === 0 ||
						processed[key] === ""
					) {
						processed[key] = "-"
					}
				}
				return processed
			})

			commit("ADD_MODEL_INFO_FOR_SHIFT", {
				shiftId,
				models: processedModels,
				label: shiftData,
				totals: processedTotals,
				shiftNumber: shiftData.shift,
				flags: {
					flag_18_way: shiftData.flag_18_way,
					flag_two_way: shiftData.flag_two_way,
					flag_sbs: shiftData.flag_sbs,
				},
				finance: shiftData.data_default_yiled_ku_np,
			})
			if (shiftData.flag_18_way) {
				await dispatch("shiftTimeDistribution/fetch", shiftId, { root: true })
			}
		} catch (error) {
			dispatch("shiftTimeDistribution/reset", null, { root: true })
			throw error
		} finally {
			commit("SET_LOADING_DATA", false)
			commit("SET_LOADING_LABEL", false)
		}
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
