/**
 * Сервис для управления дефектами первого и второго уровня.
 * Предоставляет методы для получения, добавления, редактирования и удаления дефектов.
 */
class DefectsAdministrationService {
	constructor(httpServer) {
		this.http = httpServer
	}

	/**
	 * Метод получения данных дефектов первого уровня.
	 * @async
	 * @returns {Promise<array>} Массив данных дефектов первого уровня.
	 * @description Используется в Vuex-модуле: getOneLevelDefects.js
	 */
	async fetchOneLevelDefects() {
		const response = await this.http.post("/defects/defects_1lvl_get")
		return response.data
	}

	/**
	 * Метод добавления нового дефекта первого уровня.
	 * @async
	 * @param {string} payload - Заголовок нового дефекта первого уровня.
	 * @returns {Promise<string>} Данные, возвращенные сервером после добавления в виде сообщения.
	 * @description Используется в Vuex-модуле: [Указать название модуля]
	 */
	async fetchAddOneLevelDefects(payload) {
		const response = await this.http.post("/defects/defects_1lvl_add", {
			title: payload,
		})
		return response.data
	}

	/**
	 * Метод редактирования (обновления) дефекта второго уровня.
	 * @async
	 * @param {Object} payload - Объект с данными для обновления дефекта.
	 * @returns {Promise<string>} Данные, возвращенные сервером после обновления в виде сообщения.
	 * @description Используется в Vuex-модуле: [Указать название модуля]
	 */
	async fetchEditSecondLevelDefects(payload) {
		const response = await this.http.post(
			"/defects/defects_2lvl_update",
			payload
		)
		return response.data
	}

	/**
	 * Метод удаления дефекта второго уровня.
	 * @async
	 * @param {number|string} id - Идентификатор дефекта второго уровня для удаления.
	 * @returns {Promise<string>} Данные, возвращенные сервером после удаления в виде сообщения.
	 * @description Используется в Vuex-модуле: [Указать название модуля]
	 */
	async fetchDeleteSecondLevelDefect(id) {
		const response = await this.http.post("/defects/defects_2lvl_delete", {
			id: id,
		})
		return response.data
	}

	/**
	 * Метод получения данных дефектов второго уровня, связанных с дефектом первого уровня.
	 * @async
	 * @param {Object} payload - Объект, содержащий идентификатор дефекта первого уровня.
	 * @returns {Promise<array>} Массив данных дефектов второго уровня.
	 * @description Используется в Vuex-модуле: [Указать название модуля]
	 */
	async fetchSecondLevelDefects(payload) {
		const response = await this.http.post(
			"/defects/defects_2lvl_get2id_1lvl",
			payload
		)
		return response.data
	}

	/**
	 * Метод добавления нового дефекта второго уровня.
	 * @async
	 * @param {Object} payload - Объект с данными нового дефекта второго уровня.
	 * @returns {Promise<string>} Данные, возвращенные сервером после добавления в виде сообщения.
	 * @description Используется в Vuex-модуле: [Указать название модуля]
	 */
	async fetchAddSecondLevelDefects(payload) {
		const response = await this.http.post("/defects/defects_2lvl_add", payload)
		return response.data
	}

	/**
	 * Метод редактирования дефекта первого уровня.
	 * @async
	 * @param {Object} payload - Объект с { id, title }.
	 * @returns {Promise<string>}
	 */
	async fetchEditOneLevelDefect(payload) {
		const response = await this.http.post(
			"/defects/defects_1lvl_update",
			payload
		)
		return response.data
	}

	/**
	 * Метод удаления дефекта первого уровня.
	 * @async
	 * @param {number|string} id - Идентификатор дефекта первого уровня.
	 * @returns {Promise<string>}
	 */
	async fetchDeleteOneLevelDefect(id) {
		const response = await this.http.post("/defects/defects_1lvl_delete", {
			id: id,
		})
		return response.data
	}
}

export default DefectsAdministrationService
