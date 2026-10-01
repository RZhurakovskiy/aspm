// src/store/services/api/shift-interface/ShiftInterfaceService.js
// import {
// 	GetModelToShiftResponseSchema,
// 	GetModelToShiftSchema,
// } from '../../../schemas/shift-interface/getModelToShift.schema.js'

/**
 * @typedef {Object} AddModelPayload
 * @property {string} modelName - Название модели
 * @property {number} shiftId - ID смены
 * @property {string} [article] - Артикул модели
 * @property {number} [relatedModelId] - ID связанной модели
 * @property {string} [yieldBud] - Бюджет Yield
 * @property {string} [kuBud] - Бюджет KU
 * @property {string} [speedBud] - Бюджет Speed
 * @property {number} [netPack] - Бюджет NetPack
 * @property {string} [time] - Время выполнения
 * @property {Array<Object>} [defects] - Список дефектов
 * @property {Array<Object>} [downTimers] - Список простоев
 * @property {Array<Object>} [areaInOut] - Данные по входу/выходу на участках
 * @property {number[]} [areaListWork] - Список ID рабочих участков
 */

/**
 * @typedef {Object} DeleteModelPayload
 * @property {number} modelId - ID модели для удаления
 */

/**
 * @typedef {Object} FetchAreaListPayload
 * @property {number} layoutId - ID лейаута
 * @property {number} areaId - ID участка
 */

/**
 * @typedef {Object} DeleteRelatedModelPayload
 * @property {number} id_model - ID модели, для которой удаляется связанная модель
 */

/**
 * @typedef {Object} GetPdfPayload
 * @property {string} img_url - Путь или URL к PDF-файлу инструкции
 */

class ShiftInterfaceService {
	constructor(httpClient, httpBlobClient) {
		this.http = httpClient
		this.httpBlob = httpBlobClient
	}

	/**
	 * Получение данных модели по ID
	 * @param {number} modelId - Уникальный идентификатор модели
	 * @returns {Promise<Object>} Объект с данными модели, включая артикул, название, бюджеты и пр.
	 * @throws {Error} Если модель не найдена или произошла ошибка запроса
	 */
	async getCurrentModelData(modelId) {
		const payload = {
			id_model: modelId,
		}
		const response = await this.http.post(
			'/master_workplace/getModel2id',
			payload
		)
		return response.data.model
	}

	/**
	 * Добавление модели на смену
	 * @param {AddModelPayload} payload - Данные для добавления модели на смену
	 * @returns {Promise<Object>} Ответ сервера с результатом операции (например, ID добавленной модели)
	 * @throws {Error} Если не удалось добавить модель (некорректные данные, дубликат и т.д.)
	 */
	async addModelToShift(payload) {
		const response = await this.http.post(
			'/master_workplace/addModel2Shift',
			payload
		)
		return response.data
	}

	/**
	 * Удаление модели по ID
	 * @param {DeleteModelPayload} payload - Объект с ID модели для удаления
	 * @returns {Promise<Object>} Результат операции (например, { success: true })
	 * @throws {Error} Если модель не существует или произошла ошибка при удалении
	 */
	async deleteModel(payload) {
		const response = await this.http.post(
			'/master_workplace/del_Model2id',
			payload
		)
		return response.data
	}

	/**
	 * Получение списка участков, доступных для привязки к модели
	 * @param {FetchAreaListPayload} payload - Объект с layoutId и areaId для фильтрации
	 * @returns {Promise<Array<Object>>} Массив объектов с информацией о доступных участках (например, { id, name, type })
	 * @throws {Error} Если участки не найдены или запрос не удался
	 */
	async fetchAreaListModelWork(payload) {
		const response = await this.http.post(
			'/master_workplace/get_area_list_2_model_work',
			payload
		)
		return response.data.message
	}

	/**
	 * Поиск моделей по артикулу (с поддержкой частичного совпадения)
	 * @param {string} article - Артикул для поиска (минимум 7 символов)
	 * @returns {Promise<Array<Object>>} Список моделей, соответствующих артикулу (например, { id, name, article })
	 * @throws {Error} Если поиск не дал результатов или произошла ошибка
	 */
	async fetchModelByArticle(article) {
		const payload = {
			article: article,
		}
		const response = await this.http.post(
			'/ControlList/getmaterialname2articlelike',
			payload
		)
		return response.data
	}

	/**
	 * Получение списка моделей, назначенных на указанную смену.
	 * Валидирует входящий payload и ответ сервера с помощью Zod.
	 *
	 * @param {string} shiftId - ID смены (должен быть строкой согласно схеме)
	 * @returns {Promise<import('@/schemas/operatorWorkplace/getModelToShift.schema.js').GetModelToShiftResponseSchema>}
	 *          Распарсенные и валидированные данные ответа сервера.
	 * @throws {z.ZodError} Если payload или ответ сервера не прошли валидацию.
	 * @throws {Error} Если HTTP-запрос завершился ошибкой.
	 */
	async getModelShiftInformation(shiftId) {
		const validatedPayload = {
			id_shift: String(shiftId),
		}

		const response = await this.http.post(
			'/master_workplace/getModel2Shift',
			validatedPayload
		)

		return response.data
	}

	/**
	 * Получение списка технических инструкций, соответствующих началу артикула модели
	 * @param {string} modelArticle - Артикул модели (используются первые 7 символов для поиска)
	 * @returns {Promise<Array<Object>>} Список файлов инструкций с полями: name, path, size и т.д.
	 * @throws {Error} Если инструкции не найдены или запрос не удался
	 */
	async getFirstList(modelArticle) {
		const payload = {
			text: modelArticle.substring(0, 7),
		}
		const response = await this.http.post(
			'/documentation/get_file_instruction_name_search',
			payload
		)
		return response.data.result
	}

	/**
	 * Получение данных моделей на смене в формате, совместимом с SAP
	 * @param {number} shiftId - ID смены
	 * @returns {Promise<Object>} Объект с данными для SAP, включая массив моделей и метаданные
	 * @throws {Error} Если данные не могут быть преобразованы или запрошены
	 */
	async fetchModelShiftInformationSAP(shiftId) {
		const payload = {
			id_shift: shiftId,
		}
		const response = await this.http.post(
			'/master_workplace/getModel2Shift2SAP',
			payload
		)
		return response.data
	}

	/**
	 * Удаление привязки связанной модели
	 * @param {DeleteRelatedModelPayload} payload - Объект с id_model, для которого удаляется связь
	 * @returns {Promise<Object>} Результат операции (например, { success: true, message: "..." })
	 * @throws {Error} Если связь не существует или произошла ошибка при удалении
	 */
	async deleteRelatedModel(payload) {
		const response = await this.http.post(
			'/master_workplace/delete_related_model',
			payload
		)
		return response.data
	}

	/**
	 * Получение PDF-файла технической инструкции по указанному пути
	 * @param {string} img_url - Путь к PDF-файлу на сервере
	 * @returns {Promise<Blob>} PDF-файл в формате Blob для скачивания или отображения
	 * @throws {Error} Если файл не найден или произошла ошибка загрузки
	 */
	async getFileInstructionPdf(img_url) {
		const response = await this.httpBlob.post(
			'/documentation/get_file_instruction_pdf',
			{ img_url }
		)
		return response.data
	}

	/**
	 * Закрытие смены по ID
	 * @param {string|number} id - ID смены, которую необходимо закрыть
	 * @returns {Promise<Object>} Объект с сообщением о результате операции (например, { message: "Shift closed" })
	 * @throws {Error} Если смена уже закрыта или произошла ошибка при закрытии
	 */
	async closedShift(id, opts = {}) {
		const body = { id }
		if (
			opts.seriyaFinalTimeTotal != null &&
			opts.seriyaFinalTimeTotal !== ''
		) {
			const n = Number(opts.seriyaFinalTimeTotal)
			if (Number.isFinite(n)) {
				body.seriyaFinalTimeTotal = n
			}
		}
		const response = await this.http.post(
			'/master_workplace/statusSwitchShift',
			body
		)
		return response.data
	}

	/**
	 * Получение списка дефектов для указанного участка и модели
	 * @param {Object} payload - Объект с параметрами запроса (ожидается наличие areaId, modelId и т.п.)
	 * @returns {Promise<Array<Object>>} Массив дефектов с полями: id, name, description, count и т.д.
	 * @throws {Error} Если дефекты не найдены или запрос не удался
	 */
	// async fetchDefectsList(payload) {
	// 	const response = await this.http.post(
	// 		'/master_workplace/list_defects_area',
	// 		payload
	// 	)
	// 	return response.data.defects
	// }

	/**
	 * Получение списка дефектов первого уровня для указанного участка и модели
	 * @param {Object} payload - Объект с параметрами запроса (ожидается наличие areaId, modelId и т.п.)
	 * @returns {Promise<Array<Object>>} Массив дефектов с полями: id, name, description, count и т.д.
	 * @throws {Error} Если дефекты не найдены или запрос не удался
	 */

	async fetchDefectsFirstLevel(payload) {
		const response = await this.http.post('/defects/defects_1lvl_get ', payload)
		return response.data
	}

	async fetchDefectsSecondLevel(payload) {
		const response = await this.http.post(
			'/defects/defects_2lvl_get2id_1lvl',
			payload
		)
		return response.data
	}

	/**
	 * Получение настроек для форм
	 * @param {Object} payload
	 * @returns {Promise<Array<Object>>}
	 * @throws {Error}
	 */
	async fetchSettings(payload) {
		const response = await this.http.post(
			'/master_workplace/getSettingsFormSpeed',
			payload
		)
		return response.data
	}

	/**
	 * Пересчитывает данные моделей
	 * @param {Object} payload
	 * @returns {Promise<Array<Object>>}
	 * @throws {Error}
	 */
	async calcModelShift(payload) {
		const response = await this.http.post(
			'/master_workplace/calc_model_shift_day_week',
			payload
		)
		return response.data
	}

	/**
	 * Бюджетные Yield/KU/Speed по артиклю из plant-report (getBudgetFlex_model),
	 * для подстановки полей в окне добавления модели.
	 * @param {{article: string}} payload
	 * @returns {Promise<{yeld:number, ku:number, speed:number}|null>}
	 */
	async fetchArticleBudgetDefaults(payload) {
		const response = await this.http.post(
			'/master_workplace/getArticleBudgetDefaults',
			payload
		)
		return response.data.data
	}
}

export default ShiftInterfaceService
