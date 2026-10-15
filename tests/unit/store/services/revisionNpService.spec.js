/**
 * @file revisionNpService.spec.js
 * @description Сервис API журнала НП: URL, тела запросов и заголовок Authorization
 * должны совпадать с теми, что раньше отправлял экран «Журнал НП» напрямую.
 */
import RevisionNpService from "@/store/services/api/revision-np/revisionNpService"

const BEARER_CONFIG = { headers: { Authorization: "Bearer test-jwt" } }

function createService(responseData = {}) {
	const http = { post: jest.fn().mockResolvedValue({ data: responseData }) }
	return { http, service: new RevisionNpService(http) }
}

describe("RevisionNpService", () => {
	beforeEach(() => {
		localStorage.jwt = "test-jwt"
	})

	afterEach(() => {
		delete localStorage.jwt
	})

	describe("запросы с заголовком Authorization (как было раньше)", () => {
		it("getJournalPage отправляет фильтры журнала", async () => {
			const { http, service } = createService({ dataModel: [], count_page: 3 })

			const result = await service.getJournalPage({
				layoutId: 5,
				areaId: "",
				page: 2,
				limit: 10,
				revisionStatus: "НЕ ПЕРЕСМОТРЕНО",
				dateStart: "2026-10-01",
				dateEnd: null,
			})

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np/revision_np_get",
				{
					layout_id: 5,
					area_id: "",
					page: 2,
					limit: 10,
					flag_revision_check: "НЕ ПЕРЕСМОТРЕНО",
					startDate: "2026-10-01",
					endDate: null,
				},
				BEARER_CONFIG
			)
			expect(result).toEqual({ dataModel: [], count_page: 3 })
		})

		it("getAreaContext запрашивает лейаут и названия по id участка", async () => {
			const { http, service } = createService({ layout_id: 7 })

			await service.getAreaContext("42")

			expect(http.post).toHaveBeenCalledWith(
				"/andon/get_area_2_id_title",
				{ id: "42" },
				BEARER_CONFIG
			)
		})

		it("getLayoutAreas просит только активные участки лейаута", async () => {
			const { http, service } = createService([])

			await service.getLayoutAreas(7)

			expect(http.post).toHaveBeenCalledWith(
				"/andon/getControlPoinsList",
				{ id: 7, status: "active" },
				BEARER_CONFIG
			)
		})

		it("getOkSum по умолчанию шлёт пустые участок и даты", async () => {
			const { http, service } = createService({ ok_sum: 12 })

			const result = await service.getOkSum({ layoutId: 9 })

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np_full/revision_np_ok_sum_get",
				{ layout_id: 9, area_id: "", startDate: "", endDate: "" },
				BEARER_CONFIG
			)
			expect(result).toEqual({ ok_sum: 12 })
		})

		it("getShiftNpDefects запрашивает дефекты НП смены", async () => {
			const { http, service } = createService({ data: [] })

			await service.getShiftNpDefects(88)

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np_full/revision_np_shift_defects",
				{ shift_id: 88 },
				BEARER_CONFIG
			)
		})
	})

	describe("запросы без заголовка Authorization (работают по cookie)", () => {
		it("getRevisionHistory", async () => {
			const { http, service } = createService({ history: {} })

			await service.getRevisionHistory(15)

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np/revision_np_history_get",
				{ revision_np_id: 15 }
			)
		})

		it("saveRevision переводит поля в имена бэкенда", async () => {
			const { http, service } = createService({ revision_np_id: 4 })

			const result = await service.saveRevision({
				revisionId: 3,
				reviewedQuantity: 10,
				defectId: 21,
				okQuantity: 6,
				scrapItems: [{ quantity: "4" }],
				editorId: 77,
				comment: "ок",
			})

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np/revision_np_set_defects",
				{
					id: 3,
					revision: 10,
					id_defect: 21,
					gp: 6,
					scrap: [{ quantity: "4" }],
					nrft_editor: 77,
					comment: "ок",
				}
			)
			expect(result).toEqual({ revision_np_id: 4 })
		})

		it("saveManualRevision передаёт id ручной записи", async () => {
			const { http, service } = createService({})

			await service.saveManualRevision({
				reviewedQuantity: 5,
				okQuantity: 5,
				scrapItems: [],
				manualDefectNrftId: 91,
				editorId: 77,
				comment: null,
			})

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np/revision_np_set_defects_typical",
				{
					revision: 5,
					gp: 5,
					scrap: [],
					id_defects_nrft: 91,
					nrft_editor: 77,
					comment: null,
				}
			)
		})

		it("addManualEntry раскладывает категорию на nrft и nrft_id", async () => {
			const { http, service } = createService({})

			await service.addManualEntry({
				areaId: "42",
				layoutId: 7,
				date: "2026-10-14",
				model: "Модель один",
				article: "ART-1",
				where: "Печь №1",
				categoryTitle: "Царапина",
				categoryId: 12,
				quantity: "3",
				masterId: 77,
				masterName: "Иванов Иван",
			})

			expect(http.post).toHaveBeenCalledWith(
				"/revision_np/revision_np_set_defects_typical_insert",
				{
					area_id: "42",
					layout_id: 7,
					date: "2026-10-14",
					model: "Модель один",
					article: "ART-1",
					where: "Печь №1",
					nrft: "Царапина",
					nrft_id: 12,
					quant_nrft: "3",
					master_id: 77,
					master_name: "Иванов Иван",
				}
			)
		})

		it("справочники запрашиваются с пустым телом или id участка", async () => {
			const { http, service } = createService([])

			await service.getAreaDefectCategories("42")
			await service.getWorkers()
			await service.getDefectsFirstLevel()
			await service.getDefectsSecondLevel()

			expect(http.post.mock.calls).toEqual([
				["/master_workplace/list_defects_area", { id_area: "42" }],
				["/ControlList/getWorkers", {}],
				["/defects/defects_1lvl_get", {}],
				["/defects/defects_2lvl_get", {}],
			])
		})
	})

	it("пробрасывает ошибку запроса вызывающему коду", async () => {
		const http = { post: jest.fn().mockRejectedValue(new Error("network")) }
		const service = new RevisionNpService(http)

		await expect(service.getWorkers()).rejects.toThrow("network")
	})
})
