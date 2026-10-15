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
