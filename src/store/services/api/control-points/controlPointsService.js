/**
 * Сервис API экрана «Точки контроля»: участок и точки, типы простоев, ответственные,
 * дефекты точки, рассылки.
 *
 * Принимает параметры в camelCase и сам превращает их в имена полей бэкенда.
 * Возвращает «сырой» `response.data`, разбором ответа занимается Vuex-модуль `controlPoints`.
 */

// Эндпоинты, которые исторически вызывались с заголовком Authorization.
// Остальные работают по cookie (withCredentials), для них заголовок не передаётся.
const withBearerAuthorization = () => ({
	headers: { Authorization: 'Bearer ' + localStorage.jwt },
})

class ControlPointsService {
	constructor(httpClient) {
		this.http = httpClient
	}

	// ───── Дефекты участка (используются модулями getDefectsArea и editDefectsArea) ─────

	async fetchDefectsArea(payload) {
		const response = await this.http.post('/defects/defects_get_area', payload)

		return response.data
	}

	async fetchEditDefectsArea(payload) {
		const response = await this.http.post('/defects/defects_edit_area', payload)

		return response.data
	}

	// ───── Участок и точки ─────

	/** Лейаут (название и данные для шапки). */
	async getLayoutById(layoutId) {
		const response = await this.http.post(
			'/andon/getLayoutById',
			{ id: layoutId },
			withBearerAuthorization()
		)
		return response.data
	}

	/** Контрольные точки лейаута. */
	async getControlPoints(layoutId) {
		const response = await this.http.post(
			'/andon/getControlPoinsByLayoutId',
			{ id: layoutId },
			withBearerAuthorization()
		)
		return response.data
	}

	/**
	 * Меняет статус точки: `active`, `not_active` или `delete`.
	 * @param {{pointId: number, status: string}} params
	 */
	async changePointStatus({ pointId, status }) {
		const response = await this.http.post('/andon/changePointStatus', {
			id: pointId,
			status,
		})
		return response.data
	}

	// ───── Типы простоев ─────

	/** Типы простоев точки по порядку. */
	async getProblemsByArea(pointId) {
		const response = await this.http.post('/andon/getProblemListByArea', {
			point_id: pointId,
		})
		return response.data
	}

	/** Добавляет в точку простой из справочника. */
	async addProblem({ pointId, downtimeId, userIds }) {
		const response = await this.http.post('/andon/newProblemByArea', {
			point_id: pointId,
			id_downtime: downtimeId,
			users: userIds,
		})
		return response.data
	}

	async deleteProblem(problemId) {
		const response = await this.http.post('/andon/deleteProblem', { id: problemId })
		return response.data
	}

	/** Сохраняет новую позицию типа простоя после перетаскивания. */
	async moveProblem({ problemId, position }) {
		const response = await this.http.post('/andon/moveProblem', {
			id: problemId,
			position,
		})
		return response.data
	}

	// ───── Ответственные ─────

	/** Типы простоев точки вместе с ответственными. */
	async getResponsibles(pointId) {
		const response = await this.http.post(
			'/andon/responsibleArea',
			{ point_id: pointId },
			withBearerAuthorization()
		)
		return response.data
	}

	async changeResponsibles({ problemId, userIds }) {
		const response = await this.http.post('/andon/changeResponsibleArea', {
			id: problemId,
			users: userIds,
		})
		return response.data
	}

	/** Сотрудники приложения (для выбора ответственных). */
	async getAppsUsers(appId) {
		const response = await this.http.post('/Auth/getAppsUsers', { app_id: appId })
		return response.data
	}

	// ───── Дефекты точки ─────

	/** Дефекты 1 уровня, которые ещё можно добавить в точку. */
	async getFreeFirstLevelDefects(areaId) {
		const response = await this.http.post(
			'/ControlList/defects_1lvl_get_area_free2add',
			{ area_id: areaId },
			withBearerAuthorization()
		)
		return response.data
	}

	/** Дефекты 1 уровня, уже добавленные в точку. */
	async getAreaFirstLevelDefects(areaId) {
		const response = await this.http.post(
			'/ControlList/defects_1lvl_get_area',
			{ area_id: areaId },
			withBearerAuthorization()
		)
		return response.data
	}

	async addDefectLevelOne({ areaId, firstLevelId }) {
		const response = await this.http.post(
			'/ControlList/add_defects_lvl1',
			{ prod_area_id: areaId, id_lvl1: firstLevelId },
			withBearerAuthorization()
		)
		return response.data
	}

	async addDefectLevelTwo({ areaId, name, firstLevelId }) {
		const response = await this.http.post(
			'/ControlList/add_defects_lvl2',
			{ prod_area_id: areaId, defects_name: name, id_lvl1: firstLevelId },
			withBearerAuthorization()
		)
		return response.data
	}

	async deleteDefect(defectId) {
		const response = await this.http.post(
			'/ControlList/del_defects',
			{ id: defectId },
			withBearerAuthorization()
		)
		return response.data
	}

	/** Сохраняет, какие дефекты показываются на экране оператора первыми. */
	async setFirstVisibleDefects({ areaId, defectIds }) {
		const response = await this.http.post(
			'/ControlList/set_status_first_visible_defects',
			{ array_id_defects: defectIds, area_id: areaId }
		)
		return response.data
	}

	// ───── Рассылка отчёта по email ─────

	async getEmails(areaId) {
		const response = await this.http.post('/andon/mailing_MW_get2area', { area_id: areaId })
		return response.data
	}

	async addEmail({ areaId, mail }) {
		const response = await this.http.post('/andon/mailing_MW_insert', {
			area_id: areaId,
			mail,
		})
		return response.data
	}

	async deleteEmail(mailingId) {
		const response = await this.http.post('/andon/mailing_MW_delete', { id: mailingId })
		return response.data
	}

	// ───── Рассылка по простоям ─────

	async getDowntimeMailing(areaId) {
		const response = await this.http.post('/andon/downtimeMailingGetByArea', {
			area_id: areaId,
		})
		return response.data
	}

	async addDowntimeMailing({ problemId, email, notifyStart, notifyEnd }) {
		const response = await this.http.post('/andon/downtimeMailingAdd', {
			problem_id: problemId,
			email,
			notify_start: notifyStart,
			notify_end: notifyEnd,
		})
		return response.data
	}

	async deleteDowntimeMailing(mailingId) {
		const response = await this.http.post('/andon/downtimeMailingDelete', { id: mailingId })
		return response.data
	}
}

export default ControlPointsService
