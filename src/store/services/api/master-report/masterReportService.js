// src/store/services/api/master-report/MasterReportService.js

/**
 * @typedef {Object} DownTimePayload
 * @property {number} shiftId - ID смены (для запросов по смене)
 * @property {string} dateStart - Начальная дата в формате YYYY-MM-DD (для day/week)
 * @property {string} dateEnd - Конечная дата в формате YYYY-MM-DD (для day/week)
 * @property {number} [areaId] - Опционально: ID участка для фильтрации
 * @property {number} [lineId] - Опционально: ID линии для фильтрации
 */

/**
 * @typedef {Object} ScrapOrNrftPayload
 * @property {number} shiftId - ID смены (для запросов по смене)
 * @property {string} dateStart - Начальная дата в формате YYYY-MM-DD (для day/week)
 * @property {string} dateEnd - Конечная дата в формате YYYY-MM-DD (для day/week)
 * @property {number} [areaId] - Опционально: ID участка
 * @property {number} [modelId] - Опционально: ID модели
 * @property {number} [defectTypeId] - Опционально: ID типа дефекта
 */

class MasterReportService {
	constructor(httpClient, httpBlobClient) {
		this.http = httpClient
		this.httpBlob = httpBlobClient
	}

	/**
	 * Получение данных по неплановым простоям за смену
	 * @param {DownTimePayload} payload - Параметры фильтрации (shiftId, опционально areaId/lineId)
	 * @returns {Promise<Array<Object>>} Массив записей простоев с полями: id, reason, duration, start_time и т.д.
	 * @throws {Error} Если данные не найдены или произошла ошибка запроса
	 */
	async getDownTimeShift(payload) {
		const response = await this.http.post(
			'/master_workplace/get_down_time_shift',
			payload
		)
		return response.data.dt
	}

	/**
	 * Получение данных по неплановым простоям за неделю
	 * @param {DownTimePayload} payload - Параметры: dateStart, dateEnd, опционально areaId/lineId
	 * @returns {Promise<Array<Object>>} Массив записей простоев с агрегацией по дням/сменам
	 * @throws {Error} Если запрос не удался или данные отсутствуют
	 */
	async getDownTimeWeek(payload) {
		const response = await this.http.post(
			'/master_workplace/get_down_time_week',
			payload
		)
		return response.data.dt
	}

	/**
	 * Получение данных по неплановым простоям за день
	 * @param {DownTimePayload} payload - Параметры: dateStart (и dateEnd, если нужно), опционально areaId/lineId
	 * @returns {Promise<Array<Object>>} Массив записей простоев за указанный день
	 * @throws {Error} При ошибке запроса или отсутствии данных
	 */
	async getDownTimeDay(payload) {
		const response = await this.http.post(
			'/master_workplace/get_down_time_day',
			payload
		)
		return response.data.dt
	}

	/**
	 * Получение данных по плановым простоям за неделю
	 * @param {DownTimePayload} payload - Параметры: dateStart, dateEnd, опционально areaId/lineId
	 * @returns {Promise<Array<Object>>} Массив записей плановых простоев с метаданными
	 * @throws {Error} Если запрос не удался
	 */
	async getDownTimePlanWeek(payload) {
		const response = await this.http.post(
			'/master_workplace/get_down_time_plan_week',
			payload
		)
		return response.data.dt
	}

	/**
	 * Получение данных по плановым простоям за день
	 * @param {DownTimePayload} payload - Параметры: dateStart, опционально areaId/lineId
	 * @returns {Promise<Array<Object>>} Массив записей плановых простоев за день
	 * @throws {Error} При ошибке запроса
	 */
	async getDownTimePlanDay(payload) {
		const response = await this.http.post(
			'/master_workplace/get_down_time_plan_day',
			payload
		)
		return response.data.dt
	}

	/**
	 * Получение данных по плановым простоям за смену
	 * @param {DownTimePayload} payload - Параметры: shiftId, опционально areaId/lineId
	 * @returns {Promise<Array<Object>>} Массив записей плановых простоев в рамках смены
	 * @throws {Error} Если смена не найдена или данные недоступны
	 */
	async getDownTimePlanShift(payload) {
		const response = await this.http.post(
			'/master_workplace/get_down_time_plan_shift',
			payload
		)
		return response.data.dt
	}

	/**
	 * Получение данных по браку (scrap) за неделю
	 * @param {ScrapOrNrftPayload} payload - Параметры: dateStart, dateEnd, опционально areaId, modelId, defectTypeId
	 * @returns {Promise<Array<Object>>} Массив дефектов с полями: id, name, count, model, area и т.д.
	 * @throws {Error} Если запрос не удался или данных нет
	 */
	async getScrapWeek(payload) {
		const response = await this.http.post(
			'/master_workplace/get_scrap_week',
			payload
		)
		return response.data.defects
	}

	/**
	 * Получение данных по браку (scrap) за день
	 * @param {ScrapOrNrftPayload} payload - Параметры: dateStart, опционально areaId, modelId, defectTypeId
	 * @returns {Promise<Array<Object>>} Массив дефектов за указанный день
	 * @throws {Error} При ошибке запроса
	 */
	async getScrapDay(payload) {
		const response = await this.http.post(
			'/master_workplace/get_scrap_day',
			payload
		)
		return response.data.defects
	}

	/**
	 * Получение данных по браку (scrap) за смену
	 * @param {ScrapOrNrftPayload} payload - Параметры: shiftId, опционально areaId, modelId, defectTypeId
	 * @returns {Promise<Array<Object>>} Массив дефектов, зарегистрированных в смену
	 * @throws {Error} Если смена не найдена или дефекты отсутствуют
	 */
	async getScrapShift(payload) {
		const response = await this.http.post(
			'/master_workplace/get_scrap_shift',
			payload
		)
		return response.data.defects
	}

	/**
	 * Получение данных по NRFT за неделю
	 * @param {ScrapOrNrftPayload} payload - Параметры: dateStart, dateEnd, опционально areaId, modelId, defectTypeId
	 * @returns {Promise<Array<Object>>} Массив записей NRFT с детализацией по моделям и участкам
	 * @throws {Error} При ошибке запроса
	 */
	async getNrftWeek(payload) {
		const response = await this.http.post(
			'/master_workplace/get_nrft_week',
			payload
		)
		return response.data.defects
	}

	/**
	 * Получение данных по NRFT за день
	 * @param {ScrapOrNrftPayload} payload - Параметры: dateStart, опционально areaId, modelId, defectTypeId
	 * @returns {Promise<Array<Object>>} Массив записей NRFT за день
	 * @throws {Error} Если данные недоступны
	 */
	async getNrftDay(payload) {
		const response = await this.http.post(
			'/master_workplace/get_nrft_day',
			payload
		)
		return response.data.defects
	}

	/**
	 * Получение данных по NRFT за смену
	 * @param {ScrapOrNrftPayload} payload - Параметры: shiftId, опционально areaId, modelId, defectTypeId
	 * @returns {Promise<Array<Object>>} Массив записей NRFT, зарегистрированных в смену
	 * @throws {Error} При ошибке запроса или отсутствии данных
	 */
	async getNrftShift(payload) {
		const response = await this.http.post(
			'/master_workplace/get_nrft_shift',
			payload
		)
		return response.data.defects
	}

	/**
	 * Получение данных моделей с предыдущей наработки
	 * @param {areaId} payload - Параметры: areaId
	 * @returns {Promise<Array<Object>>} Массив моделей из предыдущей наработки
	 * @throws {Error} При ошибке запроса или отсутствии данных
	 */
	async getPreviosModelShift(payload) {
		const response = await this.http.post(
			'/master_workplace/get_previos_model_shift',
			payload
		)
		return response.data
	}

	// api используется в других частях приложения. Вынести в дальнейшем в общий сервис
	async getAreaTitle(payload) {
		const response = await this.http.post('/andon/get_area_2_id_title', payload)
		return response.data
	}

	async openShift(payload) {
		const response = await this.http.post(
			'/master_workplace/addShift2Area',
			payload
		)
		return response.data.id
	}

	async insertPreviosModelShift(payload) {
		const response = await this.http.post(
			'/master_workplace/insert_previos_model_2_shift',
			payload
		)
		return response.data
	}

	async deleteShift(id) {
		const response = await this.http.post('/master_workplace/deleteShift', {
			id,
		})
		return response.data
	}

	/**
	 * Недели участка за год — те же строки, что верхний уровень отчёта мастера.
	 * @param {{areaId: string|number, year: string|number}} payload
	 * @returns {Promise<Array<Object>>}
	 */
	async getWeeks({ areaId, year }) {
		const response = await this.http.post(
			'/master_workplace/getShift2Area_week',
			{
				area_id: areaId,
				year: String(year),
			}
		)
		return response.data.week
	}

	/**
	 * Дни недели участка — второй уровень отчёта мастера.
	 * @param {{weekId: string|number, areaId: string|number}} payload
	 * @returns {Promise<Array<Object>>}
	 */
	async getDaysForWeek({ weekId, areaId }) {
		const response = await this.http.post(
			'/master_workplace/getShift2Area_day',
			{
				id_week: weekId,
				area_id: areaId,
			}
		)
		return response.data.day
	}

	/**
	 * Смены дня участка — ячейки `time_downtime` / `time_downtime_plan`.
	 * @param {{dayId: string|number, areaId: string|number}} payload
	 * @returns {Promise<Array<Object>>}
	 */
	async getShiftsForDay({ dayId, areaId }) {
		const response = await this.http.post(
			'/master_workplace/getShift2Area_shift',
			{
				id_day: dayId,
				area_id: areaId,
			}
		)
		return response.data.shift
	}

	/**
	 * Смены дня по календарной дате (если бэкенд принимает `day` вместо `id_day`).
	 * @param {{date: string, areaId: string|number}} payload
	 * @returns {Promise<Array<Object>>}
	 */
	async getShiftsForDayByDate({ date, areaId }) {
		const response = await this.http.post(
			'/master_workplace/getShift2Area_shift',
			{
				day: date,
				area_id: areaId,
			}
		)
		return response.data.shift
	}
}

export default MasterReportService
