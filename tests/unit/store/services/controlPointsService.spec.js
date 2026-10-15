/**
 * @file controlPointsService.spec.js
 * @description Сервис API «Точки контроля»: URL, тела запросов (в том числе порядок полей) и заголовок
 * Authorization должны совпадать с теми, что раньше отправлял экран напрямую.
 */
import ControlPointsService from "@/store/services/api/control-points/controlPointsService"

const BEARER = { headers: { Authorization: "Bearer test-jwt" } }

function createService(responseData = {}) {
	const http = { post: jest.fn().mockResolvedValue({ data: responseData }) }
	return { http, service: new ControlPointsService(http) }
}

describe("ControlPointsService", () => {
	beforeEach(() => {
		localStorage.jwt = "test-jwt"
	})

	afterEach(() => {
		delete localStorage.jwt
	})

	describe("запросы с заголовком Authorization (как было раньше)", () => {
		it.each([
			["getLayoutById", "/andon/getLayoutById", [3], { id: 3 }],
			["getControlPoints", "/andon/getControlPoinsByLayoutId", ["3"], { id: "3" }],
			["getResponsibles", "/andon/responsibleArea", [35], { point_id: 35 }],
			["getFreeFirstLevelDefects", "/ControlList/defects_1lvl_get_area_free2add", [35], { area_id: 35 }],
			["getAreaFirstLevelDefects", "/ControlList/defects_1lvl_get_area", [35], { area_id: 35 }],
			["deleteDefect", "/ControlList/del_defects", [77], { id: 77 }],
			[
				"addDefectLevelOne",
				"/ControlList/add_defects_lvl1",
				[{ areaId: 35, firstLevelId: 4 }],
				{ prod_area_id: 35, id_lvl1: 4 },
			],
			[
				"addDefectLevelTwo",
				"/ControlList/add_defects_lvl2",
				[{ areaId: 35, name: "Скол", firstLevelId: 4 }],
				{ prod_area_id: 35, defects_name: "Скол", id_lvl1: 4 },
			],
		])("%s", async (method, url, args, body) => {
			const { http, service } = createService({ ok: true })

			const result = await service[method](...args)

			expect(http.post).toHaveBeenCalledWith(url, body, BEARER)
			expect(result).toEqual({ ok: true })
		})
	})

	describe("запросы без заголовка Authorization (работают по cookie)", () => {
		it.each([
			["changePointStatus", "/andon/changePointStatus", [{ pointId: 35, status: "not_active" }], { id: 35, status: "not_active" }],
			["getProblemsByArea", "/andon/getProblemListByArea", [35], { point_id: 35 }],
			[
				"addProblem",
				"/andon/newProblemByArea",
				[{ pointId: 35, downtimeId: 9, userIds: [1, 2] }],
				{ point_id: 35, id_downtime: 9, users: [1, 2] },
			],
			["deleteProblem", "/andon/deleteProblem", [852], { id: 852 }],
			["moveProblem", "/andon/moveProblem", [{ problemId: 852, position: 2 }], { id: 852, position: 2 }],
			[
				"changeResponsibles",
				"/andon/changeResponsibleArea",
				[{ problemId: 852, userIds: [5] }],
				{ id: 852, users: [5] },
			],
			["getAppsUsers", "/Auth/getAppsUsers", [1], { app_id: 1 }],
			[
				"setFirstVisibleDefects",
				"/ControlList/set_status_first_visible_defects",
				[{ areaId: 35, defectIds: [10, 11] }],
				{ array_id_defects: [10, 11], area_id: 35 },
			],
			["getEmails", "/andon/mailing_MW_get2area", [35], { area_id: 35 }],
			["addEmail", "/andon/mailing_MW_insert", [{ areaId: 35, mail: "a@b.ru" }], { area_id: 35, mail: "a@b.ru" }],
			["deleteEmail", "/andon/mailing_MW_delete", [30], { id: 30 }],
			["getDowntimeMailing", "/andon/downtimeMailingGetByArea", [35], { area_id: 35 }],
			[
				"addDowntimeMailing",
				"/andon/downtimeMailingAdd",
				[{ problemId: 852, email: "a@b.ru", notifyStart: true, notifyEnd: false }],
				{ problem_id: 852, email: "a@b.ru", notify_start: true, notify_end: false },
			],
			["deleteDowntimeMailing", "/andon/downtimeMailingDelete", [12], { id: 12 }],
			["fetchDefectsArea", "/defects/defects_get_area", [{ id_area: 35 }], { id_area: 35 }],
			["fetchEditDefectsArea", "/defects/defects_edit_area", [{ id: 1 }], { id: 1 }],
		])("%s", async (method, url, args, body) => {
			const { http, service } = createService({ ok: true })

			const result = await service[method](...args)

			expect(http.post).toHaveBeenCalledWith(url, body)
			expect(result).toEqual({ ok: true })
		})
	})

	it("тела запросов сериализуются с тем же порядком полей, что раньше", async () => {
		const { http, service } = createService()

		await service.addDowntimeMailing({ problemId: 1, email: "a@b.ru", notifyStart: true, notifyEnd: true })
		await service.setFirstVisibleDefects({ areaId: 35, defectIds: [1] })

		expect(JSON.stringify(http.post.mock.calls[0][1])).toBe(
			'{"problem_id":1,"email":"a@b.ru","notify_start":true,"notify_end":true}'
		)
		expect(JSON.stringify(http.post.mock.calls[1][1])).toBe('{"array_id_defects":[1],"area_id":35}')
	})

	it("пробрасывает ошибку запроса вызывающему коду", async () => {
		const http = { post: jest.fn().mockRejectedValue(new Error("network")) }
		const service = new ControlPointsService(http)

		await expect(service.getEmails(35)).rejects.toThrow("network")
	})
})
