// store/modules/masterReport.js
import { httpServer } from '@/api/httpClient'

const state = {
	// Данные для таблицы отчета мастера
	masterReportDataWeek: [],
	daysObject: {},
	loadingData: false,

	// Данные для модели
	modelInfoArray: [],
	modelInfoLabelObject: {},

	// Список мастеров
	mastersList: [],

	// Детальная информация
	scrapDetailData: [],
	nrftDetailData: [],

	// Loading состояния
	loadingDataWeek: false,
	loadingDataDay: false,

	previosModelShift: [],

	// для Сани
	data_h: [],

	// статус кнопки окрытия смены
	isOpenShiftButton: false,

	openShiftData: [],
}

const getters = {
	// Данные для таблицы отчета мастера
	masterReportDataWeek: state => state.masterReportDataWeek,
	daysObject: state => state.daysObject,
	loadingData: state => state.loadingData,

	// Данные для модели
	modelInfoArray: state => state.modelInfoArray,
	modelInfoLabelObject: state => state.modelInfoLabelObject,

	// Список мастеров
	mastersList: state => state.mastersList,

	// Детальная информация
	scrapDetailData: state => state.scrapDetailData,
	nrftDetailData: state => state.nrftDetailData,

	// Loading состояния
	loadingDataWeek: state => state.loadingDataWeek,
	loadingDataDay: state => state.loadingDataDay,

	previosModelShift: state => state.previosModelShift,

	// для Сани
	data_h: state => state.data_h,

	// статус кнопки окрытия смены
	isOpenShiftButton: state => state.isOpenShiftButton,

	getOpenShiftData: state => state.openShiftData,
}

const mutations = {
	// Установка данных списка смен по неделям
	SET_SHIFT_LIST_DATA(state, data) {
		state.masterReportDataWeek = data.week.sort((a, b) => b.week - a.week)
		state.daysObject = data.day
		state.loadingData = false
	},

	// Установка состояния загрузки
	SET_LOADING(state, loading) {
		state.loadingData = loading
	},

	// Установка списка мастеров
	SET_MASTERS_LIST(state, masters) {
		state.mastersList = masters
	},

	// Установка данных модели для смены
	SET_MODEL_DATA(state, data) {
		state.modelInfoArray = data.result_refract
		state.modelInfoLabelObject = data.shift_data
	},

	// Установка данных SCRAP
	SET_SCRAP_DETAIL_DATA(state, data) {
		state.scrapDetailData = data
	},

	// Установка данных NRFT
	SET_NRFT_DETAIL_DATA(state, data) {
		state.nrftDetailData = data
	},

	// Установка состояния загрузки дней
	SET_LOADING_DATA_DAY(state, loading) {
		state.loadingDataDay = loading
	},

	// Установка состояния загрузки недели
	SET_LOADING_DATA_WEEK(state, loading) {
		state.loadingDataWeek = loading
	},

	// Установка предыдущих моделей смены
	SET_PREVIOUS_MODEL_SHIFT(state, data) {
		state.previosModelShift = data.f_r
		state.data_h = data.data_h
	},

	// Установка статуса кнопки открытия смены
	SET_OPEN_SHIFT_STATUS(state, data) {
		state.openShiftData = data.shift
		state.isOpenShiftButton = data.status
	},

	// Установка данных предыдущих моделей
	SET_PREVIOUS_MODEL_DATA(state, data) {
		state.previosModelShift = data
	},

	// Очистка детальных данных
	CLEAR_DETAIL_DATA(state) {
		state.scrapDetailData = []
		state.nrftDetailData = []
	},
}

const actions = {
	// Получение списка смен по неделям
	async getShiftList({ commit }, { areaId, year = '2025' }) {
		commit('SET_LOADING', true)
		try {
			const response = await httpServer.post(
				'/master_workplace/getShift2Area_week',
				{
					area_id: areaId,
					year: year,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_SHIFT_LIST_DATA', response.data)
			return response.data
		} catch (error) {
			commit('SET_LOADING', false)
			console.log(error)
			throw error
		}
	},

	// Получение списка мастеров
	async getMastersList({ commit }) {
		try {
			const response = await httpServer.post(
				'/ControlList/getWorkers',
				{},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_MASTERS_LIST', response.data)
			return response.data
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Получение данных модели для смены
	async getModelData({ commit }, shiftId) {
		try {
			const response = await httpServer.post(
				'/master_workplace/getModel2Shift',
				{ id_shift: shiftId },
				{ headers: { Authorization: 'Bearer ' + localStorage.jwt } }
			)

			commit('SET_MODEL_DATA', response.data)
			if (shiftId != null && String(shiftId).trim() !== '') {
				try {
					sessionStorage.setItem(
						'andon.snapShiftModelsForId',
						String(shiftId)
					)
				} catch (_) {
					/* ignore */
				}
			}
			return response.data
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Открытие новой смены
	async addShift({ commit }, { areaId, payload }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/addShift2Area',
				{
					area_id: areaId,
					...payload,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			return response.data
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Редактирование смены
	async editShift({ commit }, { areaId, shiftId, payload }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/editShift2Area',
				{
					area_id: areaId,
					id: Number(shiftId),
					...payload,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			return response.data
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Получение данных по SCRAP для недели
	async getScrapDataForWeek({ commit }, { daysArray, areaId }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/get_scrap_2_day',
				{
					day: daysArray,
					area_id: areaId,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_SCRAP_DETAIL_DATA', response.data.result)
			return response.data.result
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Получение данных по downtime для недели
	async getDowntimeDataForWeek({ commit }, { daysArray, areaId }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/get_downtime_2_day',
				{
					day: daysArray,
					area_id: areaId,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_SCRAP_DETAIL_DATA', response.data.result)
			return response.data.result
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Получение данных по NRFT для недели
	async getNrftDataForWeek({ commit }, { daysArray, areaId }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/get_nrft_2_day',
				{
					day: daysArray,
					area_id: areaId,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_NRFT_DETAIL_DATA', response.data.result)
			return response.data.result
		} catch (error) {
			console.log(error)
			throw error
		}
	},

	// Получение данных по сменам для дня
	async getShiftsForDay({ commit }, { week, areaId }) {
		commit('SET_LOADING_DATA_DAY', true)
		try {
			const response = await httpServer.post(
				'/master_workplace/getShift2Area_shift',
				{
					day: week,
					area_id: areaId,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_LOADING_DATA_DAY', false)
			return response.data.shift
		} catch (error) {
			commit('SET_LOADING_DATA_DAY', false)
			console.log(error)
			throw error
		}
	},

	// Получение данных по дням для недели
	async getDaysForWeek({ commit }, { daysArray, areaId }) {
		commit('SET_LOADING_DATA_WEEK', true)
		try {
			const response = await httpServer.post(
				'/master_workplace/getShift2Area_day',
				{
					day: daysArray,
					area_id: areaId,
				},
				{
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				}
			)

			commit('SET_LOADING_DATA_WEEK', false)
			return response.data.shift
		} catch (error) {
			commit('SET_LOADING_DATA_WEEK', false)
			console.log(error)
			throw error
		}
	},

	async fetchPreviosModelShift({ commit }, areaId) {
		try {
			const response = await httpServer.post(
				'/master_workplace/get_previos_model_shift',
				{
					id_area: areaId,
				}
			)

			commit('SET_PREVIOUS_MODEL_SHIFT', response.data)
		} catch (err) {
			console.log(err)
		}
	},

	async insertPreviosModelShift({ commit }, { idShift, modelArr, data_h }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/insert_previos_model_2_shift',
				{
					id_shift: idShift,
					model_arr: modelArr,
					data_h: data_h,
				}
			)
		} catch (err) {
			console.log(err)
		}
	},

	async fetchStatusArrayBatch({ commit }, { areaId }) {
		try {
			const response = await httpServer.post(
				'/master_workplace/status_array_shift_batch',
				{
					area_id: areaId,
				}
			)

			commit('SET_OPEN_SHIFT_STATUS', response.data)
			if (typeof response.data.is_snap_area !== 'undefined') {
				commit(
					'statusArrayShiftBatch/SET_IS_SNAP_AREA',
					response.data.is_snap_area,
					{ root: true }
				)
			}
		} catch (error) {
			console.error(error)
		}
	},

	// Очистка данных
	clearDetailData({ commit }) {
		commit('CLEAR_DETAIL_DATA')
	},

	async deleteShift(context, { id }) {
		const response = await httpServer.post(
			'/master_workplace/deleteShift',
			{ id },
			{
				headers: {
					Authorization: 'Bearer ' + localStorage.jwt,
				},
			}
		)
		return response.data
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
