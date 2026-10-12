// src/store/services/api/production-panel/productionPanelService.js

/**
 * @typedef {Object} WorkBatchStatusPayload
 * @property {string|number} area_id - ID участка
 */

/**
 * @typedef {Object} CreateTareLabelPayload
 * @property {number} model_work_id - id модели в наработке (andon_master_workplace.model.id)
 * @property {'standard'|'non_standard'} tare_type - какая кнопка: стандартная тара (количество из
 *   справочника артикула) или нестандартная (количество вводит оператор)
 * @property {number} [quantity] - штук в таре, только для нестандартной
 * @property {string} [printer] - id принтера в локальном драйвере, для журнала
 */

/**
 * @typedef {Object} StartWorkBatchPayload
 * @property {string|number} area_id - ID участка
 * @property {Array<Object>} innext - Список запланированных (следующих) моделей участка,
 *   с которых начинается наработка
 */

/**
 * @typedef {Object} CompleteWorkBatchPayload
 * @property {string|number} area_id - ID участка
 * @property {Array<Object>} inwork - Список моделей, находящихся в наработке, которые
 *   необходимо завершить
 */

/**
 * @typedef {Object} CloseWorkBatchModelInOutPayload
 * @property {string|number} area_id - ID участка (backend использует его для поиска смены и
 *   пересчёта кэша по ней — обязателен, см. `close_work_batch_model_in_out` в
 *   `master_workplace/controller.js`)
 * @property {number} id - ID записи наработки (article_id)
 * @property {number} in_value - Количество на входе
 * @property {number} out_value - Количество на выходе
 */

/**
 * @typedef {Object} ChangeDowntimeStatusPayload
 * @property {number} id - ID простоя (problem.id)
 * @property {string} status - Новый статус простоя
 * @property {boolean} showTimer - Показывать ли таймер простоя после смены статуса
 */

/**
 * @typedef {Object} SetRootCauseAndMaintDataPayload
 * @property {string|number} id - ID участка
 * @property {string} root_case - Корневая причина простоя
 * @property {string} problem_description - Описание проблемы (обязательное поле оператора)
 * @property {string} comment - Краткосрочные действия
 * @property {string|number} worker - ID работника, открывшего наряд-заказ (обязательное поле)
 * @property {string|number} equip - ID оборудования
 * @property {Date|string} time - Время возникновения простоя (обязательное поле)
 * @property {number} shift - Номер смены (обязательное поле)
 * @property {string} glass_model - Модель продукции на момент простоя
 * @property {string} status_line_in_time_problem - Состояние линии на момент аварии
 * @property {string} malfunction - Неисправность (обязательно для стадий end_repair/start_line)
 * @property {number} laborcosts - Трудозатраты, человеко-часы (обязательно для
 *   end_repair/start_line)
 * @property {Array<{sapNumber: string|number, name: string, value: number}>} spare -
 *   Использованные материалы (обязательно для end_repair/start_line)
 * @property {number} impactOee - Влияние на OEE, мин. (обязательно только для start_line)
 * @property {number} emergencyMarriage - Аварийный брак, шт. (обязательно только для start_line)
 */

/**
 * @typedef {Object} AddCommentDowntimePayload
 * @property {number} problem_id - ID простоя
 * @property {string} title - Текст комментария
 */

/**
 * @typedef {Object} SaveAutoDowntimePayload
 * @property {number} id_downtime - ID строки простоя без типа (`time_end` = null, `type` = null)
 * @property {number} id_dt - ID выбранного вида простоя из каталога `list_auto_dt`
 */

/**
 * @typedef {Object} TimelineDowntimeRow
 * @property {number|null} id - ID интервала
 * @property {number|null} id_model_work - ID наработки, к которой относится интервал
 * @property {string|null} time_start - Время начала интервала
 * @property {string|null} time_end - Время окончания интервала
 * @property {number|null} timer_id_currents - ID текущего таймера
 * @property {string|null} type_downtime - Вид простоя
 * @property {number|null} time_downtime - Длительность интервала, мин.
 * @property {string|null} description - Описание
 * @property {string|null} root_cause - Корневая причина
 * @property {string|null} measures_taken - Принятые меры
 * @property {string|null} area - Участок
 * @property {number|null} losses - Потери, шт.
 */

/**
 * @typedef {Object} SaveAutoDtWorkPlacePayload
 * @property {Array<TimelineDowntimeRow>} dt - Полный список интервалов простоя смены
 * @property {string|number} id_shift - ID смены
 */

/**
 * @typedef {Object} DefectsCatalogPayload
 * @property {string|number} id_area - ID участка
 * @property {number|null} id_defects_1lvl - ID дефекта первого уровня (null для корневого
 *   каталога участка)
 */

/**
 * @typedef {Object} RegisterDefectPayload
 * @property {number|string} id_model - ID наработки (model_work_id)
 * @property {string|number} id_area - ID участка
 * @property {number} [quant] - Количество (не передаётся при одиночной фиксации)
 * @property {'nrft'|'scrap'} type_defect - Тип дефекта
 * @property {number|string} id_defect - ID дефекта второго уровня
 * @property {'current'|'previous'} type_area - Участок фиксации: текущий или предыдущий
 */

/**
 * @typedef {Object} RegisterMassDefectPayload
 * @property {number|string} id_model - ID наработки (model_work_id)
 * @property {string|number} id_area - ID участка
 * @property {number} quant - Количество дефектов
 * @property {'nrft'|'scrap'} type_defect - Тип дефекта
 * @property {number|string} id_defect - ID дефекта второго уровня
 * @property {'current'|'previous'} type_area - Участок фиксации: текущий или предыдущий
 */

/**
 * @typedef {Object} CancelLastDefectPayload
 * @property {Array<Object>} currentModel - Модель(и) в наработке, по которым отменяется
 *   последняя зафиксированная запись дефекта
 */

/**
 * Сервис для нового объединённого экрана «Наработка + Простои + Брак + Доработка»
 * (`ProductionPanel`). Только HTTP-обёртки над существующими backend-эндпоинтами — без
 * бизнес-логики, без обращений к Vuex. Создаётся один раз через DI в `services/api/index.js`.
 */
class ProductionPanelService {
	/**
	 * @param {import('axios').AxiosInstance} httpClient - Основной HTTP-клиент (см. httpClient.js)
	 * @param {import('axios').AxiosInstance} httpMaitanenceClient - HTTP-клиент сервиса
	 *   обслуживания (workers/equipment для диалога ремонта, пункт 10f)
	 */
	constructor(httpClient, httpMaitanenceClient) {
		this.http = httpClient
		this.httpMaitanence = httpMaitanenceClient
	}

	// ---------------------------------------------------------------------
	// Наработка (work batch)
	// ---------------------------------------------------------------------

	/**
	 * Получение статуса наработки участка: текущая/следующая модель, флаги, а также
	 * счётчики зафиксированных дефектов (nrft/scrap) для панелей «Брак»/«Доработка» —
	 * backend отдаёт всё одним ответом.
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Объект с полями all_model_list, inNextModel, inWorkModel,
	 *   in_out_model, shift_data, statusinNext, statusinWork, defects, model_data
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getWorkBatchStatus(areaId) {
		const payload = { area_id: areaId }
		const response = await this.http.post(
			"/master_workplace/model_work_2_fix_work_batch_status",
			payload
		)
		return response.data
	}

	/**
	 * Начало наработки по запланированным моделям участка
	 * @param {StartWorkBatchPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если наработку не удалось начать
	 */
	async startWorkBatch(payload) {
		const response = await this.http.post("/ControlList/work_batch_open", payload)
		return response.data
	}

	/**
	 * Завершение наработки по моделям, находящимся в работе
	 * @param {CompleteWorkBatchPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если наработку не удалось завершить
	 */
	async completeWorkBatch(payload) {
		const response = await this.http.post("/ControlList/work_batch_close", payload)
		return response.data
	}

	/**
	 * Сохранение количества на входе/выходе при завершении наработки по конкретной модели
	 * @param {CloseWorkBatchModelInOutPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если сохранение не удалось
	 */
	async closeWorkBatchModelInOut(payload) {
		const response = await this.http.post(
			"/master_workplace/close_work_batch_model_in_out",
			payload
		)
		return response.data
	}

	// ---------------------------------------------------------------------
	// Простои
	// ---------------------------------------------------------------------

	/**
	 * Получение списка простоев участка
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Array<Object>>} Массив простоев участка
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getDowntimesList(areaId) {
		const payload = { point_id: areaId }
		const response = await this.http.post("/andon/getProblemListByArea", payload)
		return response.data
	}

	/**
	 * Смена статуса простоя (включение/выключение точки простоя)
	 * @param {ChangeDowntimeStatusPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если смена статуса не удалась
	 */
	async changeDowntimeStatus({ id, status, showTimer }) {
		const response = await this.http.post(
			"/andon/changeStatusByProblemTest",
			{ id, status, show_timer: showTimer },
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Сохранение корневой причины и данных ремонта простоя
	 * @param {SetRootCauseAndMaintDataPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если сохранение не удалось
	 */
	async setRootCauseAndMaintData(payload) {
		const response = await this.http.post(
			"/andon/Set_rootcase_problem_comment_maint",
			payload,
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Добавление комментария к простою
	 * @param {AddCommentDowntimePayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если сохранение не удалось
	 */
	async addCommentDowntime(payload) {
		const response = await this.http.post(
			"/andon/add_comment_2_downtime",
			payload
		)
		return response.data
	}

	/**
	 * Получение текущей стадии конечного автомата ремонта по участку
	 * (`repair` → `end_repair` → `start_line`)
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Ответ backend с полем `message` — текущая стадия
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async maintProblem(areaId) {
		const response = await this.http.post(
			"/andon/maint_problem",
			{ id: areaId },
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Фиксация времени «дежурный подтвердил, ожидание начала ремонта»
	 * (кнопка «Дежурный приступил к ремонту»)
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async setTimeMainWait(areaId) {
		const response = await this.http.post("/andon/SetTimeMain_wait", {
			id: areaId,
		})
		return response.data
	}

	/**
	 * Фиксация времени начала ремонта (кнопка «ОКОНЧАНИЕ РЕМОНТА» — перевод в стадию
	 * `start_line`)
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async setTimeMainStart(areaId) {
		const response = await this.http.post(
			"/andon/SetTimeMain_start",
			{ id: areaId },
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Отмена/закрытие текущего workflow ремонта по простою (кнопка «ОТМЕНИТЬ» в диалоге
	 * ремонта, после подтверждения)
	 * @param {number} id - ID простоя
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async cancelMaintProblem(id) {
		const response = await this.http.post(
			"/andon/cancel_maint_problem_andon",
			{ id },
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Справочник работников (для поля «Открыл наряд заказ» в диалоге ремонта)
	 * @returns {Promise<Array<Object>>} Массив работников ({id, fullname, ...})
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getWorkersByPosition() {
		const response = await this.httpMaitanence.post(
			"/GET/maitanence/getWorkersByPosition"
		)
		return response.data
	}

	/**
	 * Справочник оборудования участка (для поля «Добавить оборудование» в диалоге ремонта)
	 * @param {number} structureId - ID структуры участка
	 * @returns {Promise<Array<Object>>} Массив оборудования ({id, prod_equipment_title, ...})
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getEquipmentsListStruct(structureId) {
		const response = await this.httpMaitanence.post(
			"/POST/maitanence/getEquipmentsListStruct",
			{ prod_area_id: structureId }
		)
		return response.data
	}

	// ---------------------------------------------------------------------
	// Таймлайн смены и авто-простои
	// ---------------------------------------------------------------------

	/**
	 * Получение названия участка и его флагов (в т.ч. `flag_auto_downtime` — виден ли для
	 * участка таймлайн смены с автоматическим определением простоев)
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Объект с полями area_title, flag_18_way,
	 *   flag_many_article_downtime, flag_auto_downtime, structure_area
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getAreaTitle(areaId) {
		const response = await this.http.post("/andon/get_area_2_id_title", {
			id: areaId,
		})
		return response.data
	}

	/**
	 * Отмечает присутствие оператора на экране участка (`andon_areas.last_activity_time`) —
	 * от этого зависит цвет точки участка на лейауте (см. `resolveColorBySourceAreaActivity` в
	 * backend `customLayoutControlPointsService.js` и аналогичную логику в
	 * `getControlPoinsByLayoutIdWithColor`). Тот же эндпоинт, что использует старый
	 * `OperatorWorkPlace.vue` (`operatorWorkplaceApi.updateStatusActivityArea`) — вызывается
	 * оттуда раз в 15 сек, пока экран открыт.
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async updateStatusActivityArea(areaId) {
		const response = await this.http.post(
			"/andon/update_status_activity_area",
			{ id: areaId },
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Получение интервалов статуса линии (работа/простой) и наработки моделей для таймлайна
	 * смены
	 * @param {string|number} areaId - ID участка
	 * @returns {Promise<Object>} Объект с полями interval_dt (интервалы простоя) и
	 *   model_work (интервалы наработки моделей)
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getIntervalWorkArea(areaId) {
		const response = await this.http.post(
			"/auto_downtime/get_interval_work_area",
			{ id_area: areaId },
			{ headers: { Authorization: `Bearer ${localStorage.jwt}` } }
		)
		return response.data
	}

	/**
	 * Получение каталога видов простоя, доступных для выбора при автоматически
	 * зафиксированном (но ещё не типизированном) простое
	 * @param {string|number} idShift - ID смены
	 * @returns {Promise<Array<Object>>} Список видов простоя
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async listAutoDt(idShift) {
		const response = await this.http.post("/auto_downtime/list_auto_dt", {
			id_shift: idShift,
		})
		return response.data
	}

	/**
	 * Присваивает вид простоя автоматически зафиксированному интервалу (диалог выбора
	 * авто-простоя)
	 * @param {SaveAutoDowntimePayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если сохранение не удалось
	 */
	async saveAutoDowntime(payload) {
		const response = await this.http.post("/auto_downtime/set_auto_dt", payload)
		return response.data
	}

	/**
	 * Сохраняет вид простоя для интервала, отредактированного прямо в таймлайне (клик по
	 * сегменту простоя)
	 * @param {SaveAutoDtWorkPlacePayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если сохранение не удалось
	 */
	async saveAutoDtWorkPlace({ dt, id_shift }) {
		const response = await this.http.post(
			"/auto_downtime/save_auto_dt_work_place",
			{ dt, id_shift }
		)
		return response.data
	}

	// ---------------------------------------------------------------------
	// Дефекты (Брак / Доработка)
	// ---------------------------------------------------------------------

	/**
	 * Получение каталога дефектов первого уровня для участка (список типов дефектов,
	 * которые можно фиксировать — независимо от типа scrap/nrft)
	 * @param {DefectsCatalogPayload} payload
	 * @returns {Promise<Array<Object>>} Массив дефектов участка
	 * @throws {Error} Если запрос завершился ошибкой
	 */
	async getDefectsCatalog(payload) {
		const response = await this.http.post(
			"/defects/defects_get_area_2lvl",
			payload
		)
		return response.data
	}

	/**
	 * Регистрация одного дефекта (клик по карточке)
	 * @param {RegisterDefectPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если фиксация не удалась
	 */
	async registerDefect(payload) {
		const response = await this.http.post(
			"/ControlList/scrap_nrft_defect",
			payload
		)
		return response.data
	}

	/**
	 * Регистрация массового дефекта (несколько штук одним действием)
	 * @param {RegisterMassDefectPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если фиксация не удалась
	 */
	async registerMassDefect(payload) {
		const response = await this.http.post(
			"/ControlList/massive_scrap_nrft_defect",
			payload
		)
		return response.data
	}

	/**
	 * Отмена последней зафиксированной записи дефекта по модели в наработке
	 * @param {CancelLastDefectPayload} payload
	 * @returns {Promise<Object>} Результат операции
	 * @throws {Error} Если отмена не удалась
	 */
	async cancelLastDefect(payload) {
		const response = await this.http.post(
			"/ControlList/delete_maxId_by_checklist_id",
			payload
		)
		return response.data
	}

	/**
	 * Новая этикетка тары: бэк заводит запись в журнале печати (её id — номер этикетки) и
	 * собирает поля этикетки (артикул, название, количество, завод, оператор).
	 * @param {CreateTareLabelPayload} payload
	 * @returns {Promise<{id: number, fields: Object}>} fields — для Mark3Label.render
	 * @throws {Error} 400 — нет стандартной тары в справочнике / неверное количество / артикул
	 *   нельзя напечатать штрихкодом; 404 — модели нет
	 */
	async createTareLabel(payload) {
		const response = await this.http.post("/tare-labels", payload)
		return response.data
	}

	/**
	 * Итог печати этикетки тары — для журнала печати.
	 * @param {number} id - номер этикетки (id из createTareLabel)
	 * @param {{printed: boolean, error?: string}} result
	 * @returns {Promise<Object>}
	 */
	async finishTareLabel(id, result) {
		const response = await this.http.post(`/tare-labels/${id}/result`, result)
		return response.data
	}
}

export default ProductionPanelService
