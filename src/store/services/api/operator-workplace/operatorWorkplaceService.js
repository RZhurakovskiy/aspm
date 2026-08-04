// services/OperatorWorkplaceService.js
// import {
// 	GetModelWorkPayloadSchema,
// 	GetModelWorkResponseSchema,
// } from '../../../schemas/operator-workplace/getModelWorkToFixWorkBatchStatus.schema.js'

class OperatorWorkplaceService {
	constructor(httpClient, httpMaitanenceClient) {
		this.http = httpClient
		this.httpMaitanence = httpMaitanenceClient
	}

	async getModelWorkToFixWorkBatchStatus(payload) {
		// const validatedPayload = GetModelWorkPayloadSchema.parse(payload)

		const response = await this.http.post(
			"/master_workplace/model_work_2_fix_work_batch_status",
			payload,
		)

		return response.data
	}

	async completeBatchInOut(payload) {
		const response = await this.http.post(
			"/master_workplace/close_work_batch_model_in_out",
			payload,
		)
		return response.data
	}

	async fetchProblemListByArea(payload) {
		const response = await this.http.post(
			"/andon/getProblemListByArea",
			payload,
		)

		return response.data
	}

	async getIntervalWorkArea(id_area) {
		const response = await this.http.post(
			"/auto_downtime/get_interval_work_area",
			{ id_area: id_area },
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		const data = response.data || {}
		const rows = data.interval_dt || []
		const modelProductionRows = Array.isArray(data.model_work)
			? data.model_work
			: []
		return { ...data, rows, modelProductionRows }
	}

	async historyGetArea(areaId) {
		const response = await this.http.post("/andon/history_get_area", {
			area: areaId,
		})
		return response.data
	}

	async getAreaTitle(areaId) {
		const response = await this.http.post("/andon/get_area_2_id_title", {
			id: areaId,
		})
		return response.data
	}

	async getWorkersByPosition() {
		const response = await this.httpMaitanence.post(
			"/GET/maitanence/getWorkersByPosition",
		)
		return response.data
	}

	async getEquipmentsListStruct(structureId) {
		const response = await this.httpMaitanence.post(
			"/POST/maitanence/getEquipmentsListStruct",
			{
				prod_area_id: structureId,
			},
		)
		return response.data
	}

	async setRootCauseAndMaintData(payload) {
		const response = await this.http.post(
			"/andon/Set_rootcase_problem_comment_maint",
			payload,
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async changeStatusByProblem(id, status, showTimer) {
		const response = await this.http.post(
			"/andon/changeStatusByProblemTest",
			{
				id,
				status,
				show_timer: showTimer,
			},
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async maintProblem(areaId) {
		const response = await this.http.post(
			"/andon/maint_problem",
			{ id: areaId },
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async updateStatusActivityArea(areaId) {
		const response = await this.http.post(
			"/andon/update_status_activity_area",
			{ id: areaId },
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async setTimeMainWait(areaId) {
		const response = await this.http.post("/andon/SetTimeMain_wait", {
			id: areaId,
		})
		return response.data
	}

	async setTimeMainStart(areaId) {
		const response = await this.http.post(
			"/andon/SetTimeMain_start",
			{ id: areaId },
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async getOptions(operationId) {
		const response = await this.http.post(
			"/andon/pr_get_id",
			{ id: operationId },
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async addHistoryGetArea(id, history) {
		const response = await this.http.post("/andon/add_history_get_area", {
			id,
			history,
		})
		return response.data
	}

	async cancelMaintProblem(id) {
		const response = await this.http.post(
			"/andon/cancel_maint_problem_andon",
			{ id },
			{
				headers: {
					Authorization: `Bearer ${localStorage.jwt}`,
				},
			},
		)
		return response.data
	}

	async saveAutoDowntime(payload) {
		const response = await this.http.post("/auto_downtime/set_auto_dt", payload)
		return response.data
	}

	async listAutoDt(id_shift) {
		const response = await this.http.post("/auto_downtime/list_auto_dt", {
			id_shift,
		})
		return response.data
	}

	/**
	 * Сохранение нераспределённых простоев рабочего места (итоговая таблица окна «Нераспределенные простои»).
	 * @param {Object} payload
	 * @param {Array<Object>} payload.dt - Массив записей простоев.
	 * @param {string|number} payload.id_shift - id смены.
	 * @returns {Promise<Object>}
	 */
	async saveAutoDtWorkPlace({ dt, id_shift }) {
		const response = await this.http.post(
			"/auto_downtime/save_auto_dt_work_place",
			{ dt, id_shift },
		)
		return response.data
	}

	async addCommentDowntime(payload) {
		const response = await this.http.post(
			"/andon/add_comment_2_downtime",
			payload,
		)
		return response.data
	}

	async saveCircleIteration(payload) {
		const response = await this.http.post(
			"/master_workplace/save_circle_iteration",
			payload,
		)
		return response.data
	}

	async deleteLastCircle(payload) {
		const response = await this.http.post(
			"/master_workplace/delete_last_circle",
			payload,
		)
		return response.data
	}

	async saveBoxFormIteration(payload) {
		const response = await this.http.post(
			"/master_workplace/save_box_form_iteration",
			payload,
		)
		return response.data
	}

	async editSettingsFormSpeed(payload) {
		const response = await this.http.post(
			"/master_workplace/editSettingsFormSpeed",
			payload,
		)
		return response.data
	}

	async openWorkBatch(payload) {
		const response = await this.http.post(
			"/ControlList/work_batch_open",
			payload,
		)
		return response.data
	}

	async closeWorkBatch(payload) {
		const response = await this.http.post(
			"/ControlList/work_batch_close",
			payload,
		)
		return response.data
	}

	async startWorkBatchModel(payload) {
		const response = await this.http.post(
			"/master_workplace/work_batch_model_start",
			payload,
		)
		return response.data
	}

	async resumeWorkBatchModel(payload) {
		const response = await this.http.post(
			"/master_workplace/work_batch_model_resume",
			payload,
		)
		return response.data
	}

	async finishWorkBatchModel(payload) {
		const response = await this.http.post(
			"/master_workplace/work_batch_model_finish",
			payload,
		)
		return response.data
	}
}

export default OperatorWorkplaceService
