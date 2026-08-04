/**
 * Vuex-модуль - getOneLevelDefects.js для получения дефектов первого уровня в компоненте DefectsAdministration (доступен в поиске по проекту по name: 'DefectsAdministration').
 *
 * Отвечает за:
 * - загрузку списка дефектов первого уровня
 * - поиск по названию
 * - пагинацию отображаемых данных
 *
 * Использует HTTP-сервис 'defectsAdministrationApi' из '@/store/services/api'
 * Вызывает метод 'fetchOneLevelDefects' этого сервиса
 * Класс сервиса доступен в поиске по проекту: class DefectsAdministrationService
 * Метод 'fetchOneLevelDefects' определён внутри этого класса как асинхронный запрос к API
 */
import { defectsAdministrationApi } from '@/store/services/api'

const state = {
	defectsOneLevelData: [],
	searchTerm: '',
	currentPage: 1,
	itemsPerPage: 10,
	paginatedData: [],
}

const getters = {
	getOneLevelDefectsData: state => state.defectsOneLevelData,
	getFilteredOneLevelDefectsData: state => {
		if (!state.searchTerm) {
			return state.defectsOneLevelData
		}

		const lowerSearchTerm = state.searchTerm.toLowerCase()

		return state.defectsOneLevelData.filter(item => {
			return item.title && item.title.toLowerCase().includes(lowerSearchTerm)
		})
	},
	getPaginatedData: state => state.paginatedData,
	getCurrentPage: state => state.currentPage,
	getItemsPerPage: state => state.itemsPerPage,
	getTotalPages: (state, getters) =>
		Math.ceil(
			getters.getFilteredOneLevelDefectsData.length / state.itemsPerPage
		),
}

const mutations = {
	SET_DEFECTS_ONE_LEVEL(state, response) {
		state.defectsOneLevelData = response
	},
	SET_SEARCH_TERM(state, term) {
		state.searchTerm = term
		state.currentPage = 1
	},
	SET_CURRENT_PAGE(state, page) {
		state.currentPage = page
	},
	SET_ITEMS_PER_PAGE(state, itemsPerPage) {
		state.itemsPerPage = itemsPerPage
		state.currentPage = 1
	},
	UPDATE_PAGINATED_DATA(state, getters) {
		const start = (state.currentPage - 1) * state.itemsPerPage
		const end = start + state.itemsPerPage
		const filteredData = getters.getFilteredOneLevelDefectsData
		state.paginatedData = filteredData.slice(start, end)
	},
}

const actions = {
	async fetchDefectsOneLevel({ commit, getters }) {
		try {
			const data = await defectsAdministrationApi.fetchOneLevelDefects()

			commit('SET_DEFECTS_ONE_LEVEL', data)
			commit('UPDATE_PAGINATED_DATA', getters)
		} catch (error) {
			throw error
		}
	},
	updateSearchTextField({ commit, dispatch }, term) {
		commit('SET_SEARCH_TERM', term)
		dispatch('recalculatePagination')
	},
	setCurrentPage({ commit, dispatch }, page) {
		commit('SET_CURRENT_PAGE', page)
		dispatch('recalculatePagination')
	},
	setItemsPerPage({ commit, dispatch }, itemsPerPage) {
		commit('SET_ITEMS_PER_PAGE', itemsPerPage)
		dispatch('recalculatePagination')
	},
	recalculatePagination({ commit, getters }) {
		commit('UPDATE_PAGINATED_DATA', getters)
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
