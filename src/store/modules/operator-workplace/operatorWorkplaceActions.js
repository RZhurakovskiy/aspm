import { operatorWorkplaceApi } from "@/store/services/api"

const state = {}

const getters = {}

const mutations = {}

const actions = {
	async fetchIntervalWorkArea(_context, { id_area }) {
		return operatorWorkplaceApi.getIntervalWorkArea(id_area)
	},
	async fetchHistoryArea(_context, { areaId }) {
		return operatorWorkplaceApi.historyGetArea(areaId)
	},
	async fetchAreaTitle(_context, { areaId }) {
		return operatorWorkplaceApi.getAreaTitle(areaId)
	},
	async fetchWorkersByPosition() {
		return operatorWorkplaceApi.getWorkersByPosition()
	},
	async fetchEquipmentsListStruct(_context, { structureId }) {
		return operatorWorkplaceApi.getEquipmentsListStruct(structureId)
	},
	async saveRootCauseAndMaintData(_context, payload) {
		return operatorWorkplaceApi.setRootCauseAndMaintData(payload)
	},
	async changeStatusByProblem(_context, { id, status, showTimer }) {
		return operatorWorkplaceApi.changeStatusByProblem(id, status, showTimer)
	},
	async fetchMaintProblem(_context, { areaId }) {
		return operatorWorkplaceApi.maintProblem(areaId)
	},
	async updateStatusActivityArea(_context, { areaId }) {
		return operatorWorkplaceApi.updateStatusActivityArea(areaId)
	},
	async setTimeMainWait(_context, { areaId }) {
		return operatorWorkplaceApi.setTimeMainWait(areaId)
	},
	async setTimeMainStart(_context, { areaId }) {
		return operatorWorkplaceApi.setTimeMainStart(areaId)
	},
	async fetchOptions(_context, { operationId }) {
		return operatorWorkplaceApi.getOptions(operationId)
	},
	async addHistoryGetArea(_context, { id, history }) {
		return operatorWorkplaceApi.addHistoryGetArea(id, history)
	},
	async cancelMaintProblem(_context, { id }) {
		return operatorWorkplaceApi.cancelMaintProblem(id)
	},
	async saveAutoDowntime(_context, payload) {
		return operatorWorkplaceApi.saveAutoDowntime(payload)
	},
	async fetchListAutoDt(_context, { id_shift }) {
		return operatorWorkplaceApi.listAutoDt(id_shift)
	},
	async saveAutoDtWorkPlace(_context, { dt, id_shift }) {
		return operatorWorkplaceApi.saveAutoDtWorkPlace({ dt, id_shift })
	},
	async addCommentDowntime(_context, payload) {
		return operatorWorkplaceApi.addCommentDowntime(payload)
	},
	async saveCircleIteration(_context, payload) {
		return operatorWorkplaceApi.saveCircleIteration(payload)
	},
	async deleteLastCircle(_context, payload) {
		return operatorWorkplaceApi.deleteLastCircle(payload)
	},
	async saveBoxFormIteration(_context, payload) {
		return operatorWorkplaceApi.saveBoxFormIteration(payload)
	},
	async editSettingsFormSpeed(_context, payload) {
		return operatorWorkplaceApi.editSettingsFormSpeed(payload)
	},
	async openWorkBatch(_context, payload) {
		return operatorWorkplaceApi.openWorkBatch(payload)
	},
	async closeWorkBatch(_context, payload) {
		return operatorWorkplaceApi.closeWorkBatch(payload)
	},
	async startWorkBatchModel(_context, payload) {
		return operatorWorkplaceApi.startWorkBatchModel(payload)
	},
	async resumeWorkBatchModel(_context, payload) {
		return operatorWorkplaceApi.resumeWorkBatchModel(payload)
	},
	async finishWorkBatchModel(_context, payload) {
		return operatorWorkplaceApi.finishWorkBatchModel(payload)
	},
	async fetchModelWorkToFixWorkBatchStatusRaw(_context, payload) {
		return operatorWorkplaceApi.getModelWorkToFixWorkBatchStatus(payload)
	},
	async fetchProblemListByAreaRaw(_context, payload) {
		return operatorWorkplaceApi.fetchProblemListByArea(payload)
	},
}

export default {
	namespaced: true,
	state,
	getters,
	mutations,
	actions,
}
