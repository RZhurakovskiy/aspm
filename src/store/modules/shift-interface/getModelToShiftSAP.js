import { shiftInterfaceApi } from '@/store/services/api'
const state = {
	modelInfoArraySAP: [],
	modelInfoLabelObjectSAP: {},
	totalSumModelInfoSAP: [],

	// состояния загрузки
	isLoading: true,
}

const getters = {
	getModelInfoArraySAP: state => state.modelInfoArraySAP,

	getModelInfoLabelObjectSAP: state => state.modelInfoLabelObjectSAP,

	getTotalSumModelInfoSAP: state => state.totalSumModelInfoSAP,
}

const mutations = {
	SET_MODEL_INFO_ARRAY(state, payload) {
		state.modelInfoArraySAP = payload
	},
	SET_MODEL_INFO_LABEL_OBJECT(state, payload) {
		state.modelInfoLabelObjectSAP = payload
	},
	SET_TOTAL_SUM_MODEL_INFO(state, payload) {
		state.totalSumModelInfoSAP = payload
	},
	SET_IS_LOADING(state, payload) {
		state.isLoading = payload
	},
}

const actions = {
	/**
	 * Основной метод: получение данных по смене
	 */
	async fetchModelShiftInformationSAP({ commit, state }, { shiftId }) {
		commit('SET_IS_LOADING', true)

		try {
			const data = await shiftInterfaceApi.fetchModelShiftInformationSAP(
				shiftId
			)

			const resultRefract = data.result_refract || []
			const shiftData = data.shift_data
			const totalResult = data.total_result_refract || []

			if (!shiftData?.shift || typeof shiftData.status !== 'boolean') {
				throw new Error('API: некорректные данные о смене')
			}

			const processedModels = resultRefract.map(el => ({
				...el,
				relatedStatusModel: el.related_model_id_point !== null,
			}))

			const processedTotals = totalResult.map(sumObj => {
				const processed = { ...sumObj }
				Object.keys(processed).forEach(key => {
					if (processed[key] === null || processed[key] === 0) {
						processed[key] = '-'
					}
				})
				return processed
			})

			commit('SET_MODEL_INFO_ARRAY', processedModels)
			commit('SET_MODEL_INFO_LABEL_OBJECT', shiftData)
			commit('SET_TOTAL_SUM_MODEL_INFO', processedTotals)
		} catch (error) {
			const message =
				error.message ||
				error.response?.data?.message ||
				error.response?.statusText ||
				'Неизвестная ошибка при загрузке данных смены'
		} finally {
			commit('SET_IS_LOADING', false)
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
