import { shiftInterfaceApi } from '@/store/services/api'

const initialState = () => ({
	data: null,
})

const state = initialState()

const getters = {
	getArticleBudgetDefaults: state => state.data,
}

const mutations = {
	SET_ARTICLE_BUDGET_DEFAULTS(state, payload) {
		state.data = payload
	},
	RESET_STATE(state) {
		Object.assign(state, initialState())
	},
}

const actions = {
	/**
	 * Подтягивает бюджетные Yield/KU/Speed по артиклю из plant-report.
	 * При недоступности интеграции/отсутствии данных по артиклю возвращает null,
	 * не бросая ошибку — вызывающий код (окно добавления модели) в этом
	 * случае остаётся на дефолтных значениях Andon.
	 */
	async fetchArticleBudgetDefaults({ commit }, { article }) {
		try {
			const data = await shiftInterfaceApi.fetchArticleBudgetDefaults({ article })
			commit('SET_ARTICLE_BUDGET_DEFAULTS', data || null)
			return data || null
		} catch (error) {
			console.error('[getArticleBudgetDefaults] Ошибка загрузки бюджета plant-report:', error)
			commit('SET_ARTICLE_BUDGET_DEFAULTS', null)
			return null
		}
	},
}

export default {
	namespaced: true,
	state,
	mutations,
	actions,
	getters,
	strict: process.env.APP_ENV !== 'production',
}
