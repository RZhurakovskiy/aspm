/**
 * @file controlPoints.spec.js
 * @description Vuex-модуль `controlPoints` (экран «Точки контроля»): загрузка точек, статус, вкладки карточки,
 * типы простоев, ответственные, рассылки. Сервис API замокан, проверяется логика модуля.
 */
import Vue from "vue"
import Vuex from "vuex"

jest.mock("@/store/services/api", () => ({
	controlPointsApi: {
		getAppsUsers: jest.fn(),
		getLayoutById: jest.fn(),
		getControlPoints: jest.fn(),
		changePointStatus: jest.fn(),
		getProblemsByArea: jest.fn(),
		addProblem: jest.fn(),
		deleteProblem: jest.fn(),
		moveProblem: jest.fn(),
		getResponsibles: jest.fn(),
		changeResponsibles: jest.fn(),
		getEmails: jest.fn(),
		addEmail: jest.fn(),
		deleteEmail: jest.fn(),
		getDowntimeMailing: jest.fn(),
		addDowntimeMailing: jest.fn(),
		deleteDowntimeMailing: jest.fn(),
	},
}))
jest.mock("@/api/downtime-directory/downtimeDirectoryService", () => ({
	fetchDowntimes: jest.fn(),
}))

import { controlPointsApi } from "@/store/services/api"
import { fetchDowntimes } from "@/api/downtime-directory/downtimeDirectoryService"
import controlPoints from "@/store/modules/control-points/controlPoints"

Vue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))
const fetchDefectsAreaMock = jest.fn()

function createStore() {
	return new Vuex.Store({
		modules: {
			controlPoints,
			getDefectsArea: {
				namespaced: true,
				actions: { fetchDefectsArea: (context, areaId) => fetchDefectsAreaMock(areaId) },
			},
		},
	})
}

const points = [
	{ id: 35, area_title: "ПЕЧЬ 1", status: "active" },
	{ id: 36, area_title: "ПЕЧЬ 2", status: "not_active" },
]

describe("controlPoints store", () => {
	let store

	beforeEach(() => {
		jest.clearAllMocks()
		jest.spyOn(console, "log").mockImplementation(() => {})
		jest.spyOn(console, "error").mockImplementation(() => {})
		store = createStore()
		controlPointsApi.getControlPoints.mockResolvedValue(points)
		controlPointsApi.getProblemsByArea.mockResolvedValue([{ id: 852, id_downtime: "37", title: "Простой" }])
	})

	afterEach(() => {
		console.log.mockRestore()
		console.error.mockRestore()
	})

	describe("открытие экрана", () => {
		it("init параллельно грузит пользователей, лейаут и точки", async () => {
			controlPointsApi.getAppsUsers.mockResolvedValue([{ id: 1 }])
			controlPointsApi.getLayoutById.mockResolvedValue({ id: 3, title: "BRL1" })

			store.dispatch("controlPoints/init", "3")
			await flushPromises()

			expect(controlPointsApi.getAppsUsers).toHaveBeenCalledWith(1)
			expect(controlPointsApi.getLayoutById).toHaveBeenCalledWith("3")
			expect(controlPointsApi.getControlPoints).toHaveBeenCalledWith("3")
			const state = store.state.controlPoints
			expect(state.appUsers).toEqual([{ id: 1 }])
			expect(state.layout).toEqual({ id: 3, title: "BRL1" })
			expect(state.points).toEqual(points)
			expect(state.isPointsLoading).toBe(false)
		})

		it("ошибки загрузки пользователей и лейаута не ломают экран", async () => {
			controlPointsApi.getAppsUsers.mockRejectedValue(new Error("network"))
			controlPointsApi.getLayoutById.mockRejectedValue(new Error("network"))

			store.dispatch("controlPoints/init", "3")
			await flushPromises()

			expect(store.state.controlPoints.appUsers).toEqual([])
			expect(store.state.controlPoints.layout).toEqual({})
			expect(store.state.controlPoints.points).toEqual(points)
		})

		it("resetScreen возвращает состояние к начальному", async () => {
			store.commit("controlPoints/SET_LAYOUT_ID", "3")
			await store.dispatch("controlPoints/fetchPoints")

			store.dispatch("controlPoints/resetScreen")

			expect(store.state.controlPoints.points).toEqual([])
			expect(store.state.controlPoints.isPointsLoading).toBe(true)
		})
	})

	describe("точки", () => {
		beforeEach(() => store.commit("controlPoints/SET_LAYOUT_ID", "3"))

		it("fetchPoints показывает индикатор, silent его не трогает", async () => {
			const loadingStates = []
			store.watch(
				state => state.controlPoints.isPointsLoading,
				value => loadingStates.push(value)
			)

			await store.dispatch("controlPoints/fetchPoints")
			await store.dispatch("controlPoints/fetchPoints", { silent: true })

			// true по умолчанию, поэтому единственное изменение - гашение после первой загрузки
			expect(loadingStates).toEqual([false])
		})

		it("ответ, пришедший после закрытия экрана, в store не попадает", async () => {
			let resolvePoints
			controlPointsApi.getControlPoints.mockReturnValue(
				new Promise(resolve => {
					resolvePoints = resolve
				})
			)
			const request = store.dispatch("controlPoints/fetchPoints")

			store.dispatch("controlPoints/resetScreen")
			resolvePoints(points)
			await request

			expect(store.state.controlPoints.points).toEqual([])
			expect(store.state.controlPoints.isPointsLoading).toBe(true)
		})

		it("ответ по прежнему лейауту не затирает точки нового лейаута", async () => {
			let resolveOld
			controlPointsApi.getControlPoints.mockReturnValueOnce(
				new Promise(resolve => {
					resolveOld = resolve
				})
			)
			const oldRequest = store.dispatch("controlPoints/fetchPoints")

			store.commit("controlPoints/SET_LAYOUT_ID", "4")
			controlPointsApi.getControlPoints.mockResolvedValueOnce([points[1]])
			await store.dispatch("controlPoints/fetchPoints")
			resolveOld(points)
			await oldRequest

			expect(store.state.controlPoints.points).toEqual([points[1]])
		})

		it("лейаут, пришедший после закрытия экрана, в store не попадает", async () => {
			let resolveLayout
			controlPointsApi.getLayoutById.mockReturnValue(
				new Promise(resolve => {
					resolveLayout = resolve
				})
			)
			const request = store.dispatch("controlPoints/fetchLayout")

			store.dispatch("controlPoints/resetScreen")
			resolveLayout({ id: 3, title: "BRL1" })
			await request

			expect(store.state.controlPoints.layout).toEqual({})
		})

		it("при ошибке точки не меняются, индикатор гаснет", async () => {
			controlPointsApi.getControlPoints.mockRejectedValue(new Error("network"))

			await store.dispatch("controlPoints/fetchPoints")

			expect(store.state.controlPoints.points).toEqual([])
			expect(store.state.controlPoints.isPointsLoading).toBe(false)
		})

		describe("togglePointStatus", () => {
			it("выключает активную точку, перечитывает список без индикатора и освобождает блокировку", async () => {
				controlPointsApi.changePointStatus.mockResolvedValue({})

				const done = await store.dispatch("controlPoints/togglePointStatus", {
					pointId: 35,
					currentStatus: "active",
				})
				await flushPromises()

				expect(done).toBe(true)
				expect(controlPointsApi.changePointStatus).toHaveBeenCalledWith({ pointId: 35, status: "not_active" })
				expect(controlPointsApi.getControlPoints).toHaveBeenCalledTimes(1)
				expect(store.state.controlPoints.togglingPointId).toBe(null)
			})

			it("блокировка держится, пока перечитывается список точек", async () => {
				controlPointsApi.changePointStatus.mockResolvedValue({})
				let resolvePoints
				controlPointsApi.getControlPoints.mockReturnValue(
					new Promise(resolve => {
						resolvePoints = resolve
					})
				)

				const request = store.dispatch("controlPoints/togglePointStatus", { pointId: 35, currentStatus: "active" })
				await flushPromises()
				expect(store.state.controlPoints.togglingPointId).toBe(35)

				resolvePoints(points)
				await request

				expect(store.state.controlPoints.togglingPointId).toBe(null)
			})

			it("включает неактивную точку", async () => {
				controlPointsApi.changePointStatus.mockResolvedValue({})

				await store.dispatch("controlPoints/togglePointStatus", { pointId: 36, currentStatus: "not_active" })

				expect(controlPointsApi.changePointStatus).toHaveBeenCalledWith({ pointId: 36, status: "active" })
			})

			it("пока идёт запрос, повторный клик игнорируется", async () => {
				store.commit("controlPoints/SET_TOGGLING_POINT_ID", 35)

				const done = await store.dispatch("controlPoints/togglePointStatus", {
					pointId: 35,
					currentStatus: "active",
				})

				expect(done).toBe(false)
				expect(controlPointsApi.changePointStatus).not.toHaveBeenCalled()
			})

			it("при ошибке пробрасывает её и всё равно снимает блокировку", async () => {
				controlPointsApi.changePointStatus.mockRejectedValue(new Error("network"))

				await expect(
					store.dispatch("controlPoints/togglePointStatus", { pointId: 35, currentStatus: "active" })
				).rejects.toThrow("network")

				expect(store.state.controlPoints.togglingPointId).toBe(null)
				expect(controlPointsApi.getControlPoints).not.toHaveBeenCalled()
			})
		})

		it("deletePoint ставит статус delete и перечитывает список", async () => {
			controlPointsApi.changePointStatus.mockResolvedValue({})

			await store.dispatch("controlPoints/deletePoint", 35)
			await flushPromises()

			expect(controlPointsApi.changePointStatus).toHaveBeenCalledWith({ pointId: 35, status: "delete" })
			expect(controlPointsApi.getControlPoints).toHaveBeenCalledTimes(1)
		})
	})

	describe("вкладки карточки точки", () => {
		const open = (tab, pointId = 35) => store.dispatch("controlPoints/openTab", { tab, pointId })

		it("«Типы простоев»: запрашивает список и показывает индикатор на время загрузки", async () => {
			const promise = open("type-downtime")
			expect(store.state.controlPoints.isTabLoading).toBe(true)
			await promise

			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(35)
			expect(store.state.controlPoints.activeTab).toBe("type-downtime")
			expect(store.state.controlPoints.activePointId).toBe(35)
			expect(store.state.controlPoints.problems).toHaveLength(1)
			expect(store.state.controlPoints.isTabLoading).toBe(false)
		})

		it("повторный клик по открытой вкладке сворачивает её без запросов", async () => {
			await open("type-downtime")
			controlPointsApi.getProblemsByArea.mockClear()

			await open("type-downtime")

			expect(store.state.controlPoints.activeTab).toBe("")
			expect(store.state.controlPoints.activePointId).toBe(null)
			expect(controlPointsApi.getProblemsByArea).not.toHaveBeenCalled()
		})

		it("та же вкладка на другой точке открывается, а не сворачивается", async () => {
			await open("type-downtime", 35)

			await open("type-downtime", 36)

			expect(store.state.controlPoints.activePointId).toBe(36)
			expect(controlPointsApi.getProblemsByArea).toHaveBeenLastCalledWith(36)
		})

		it("«Ответственный»: сначала типы простоев, затем ответственные", async () => {
			controlPointsApi.getResponsibles.mockResolvedValue([{ id: 852, people: [] }])

			await open("responsible")
			await flushPromises()

			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(35)
			expect(controlPointsApi.getResponsibles).toHaveBeenCalledWith(35)
			expect(store.state.controlPoints.responsibles).toEqual([{ id: 852, people: [] }])
			expect(store.state.controlPoints.isTabLoading).toBe(false)
		})

		it("«Ответственный»: если типы простоев не загрузились, ответственные не запрашиваются", async () => {
			controlPointsApi.getProblemsByArea.mockRejectedValue(new Error("network"))

			await open("responsible")

			expect(controlPointsApi.getResponsibles).not.toHaveBeenCalled()
			expect(store.state.controlPoints.isTabLoading).toBe(false)
		})

		it("«Типы дефектов»: грузит DefectsCard через модуль getDefectsArea", async () => {
			await open("types-downtime")

			expect(fetchDefectsAreaMock).toHaveBeenCalledWith(35)
			expect(store.state.controlPoints.activeTab).toBe("types-downtime")
		})

		it.each(["integrations", "settings"])("«%s»: только открывается, данные грузит сама панель", async tab => {
			await open(tab)

			expect(store.state.controlPoints.activeTab).toBe(tab)
			expect(controlPointsApi.getProblemsByArea).not.toHaveBeenCalled()
			expect(fetchDefectsAreaMock).not.toHaveBeenCalled()
		})

		it("«Рассылка отчёта»: берёт список из mailing_list", async () => {
			controlPointsApi.getEmails.mockResolvedValue({ mailing_list: [{ mailing_id: 30, mail_url: "a@b.ru" }] })

			await open("email-list")

			expect(controlPointsApi.getEmails).toHaveBeenCalledWith(35)
			expect(store.state.controlPoints.emails).toEqual([{ mailing_id: 30, mail_url: "a@b.ru" }])
		})

		it("«Рассылка простоев»: ошибка поднимает признак, следующий успех его снимает", async () => {
			controlPointsApi.getDowntimeMailing.mockRejectedValueOnce(new Error("network"))
			await open("downtime-mailing")
			expect(store.state.controlPoints.isDowntimeMailingLoadFailed).toBe(true)
			expect(store.state.controlPoints.isTabLoading).toBe(false)

			controlPointsApi.getDowntimeMailing.mockResolvedValue([{ id: 852, mailings: [] }])
			await store.dispatch("controlPoints/fetchDowntimeMailing", 35)

			expect(store.state.controlPoints.isDowntimeMailingLoadFailed).toBe(false)
			expect(store.state.controlPoints.downtimeMailing).toEqual([{ id: 852, mailings: [] }])
		})
	})

	describe("типы простоев", () => {
		beforeEach(async () => {
			await store.dispatch("controlPoints/openTab", { tab: "type-downtime", pointId: 35 })
			controlPointsApi.getProblemsByArea.mockClear()
		})

		it("диалог добавления скрывает вкладки (служебное значение new-type-downtime)", () => {
			store.dispatch("controlPoints/openAddDowntimeDialog", 35)

			expect(store.state.controlPoints.activeTab).toBe("new-type-downtime")
			expect(store.state.controlPoints.activePointId).toBe(35)
		})

		it("справочник простоев: успех и ошибка", async () => {
			fetchDowntimes.mockResolvedValueOnce([{ id: 37 }])
			await store.dispatch("controlPoints/fetchDowntimeDirectory")
			expect(store.state.controlPoints.downtimes).toEqual([{ id: 37 }])
			expect(store.state.controlPoints.isDowntimesLoading).toBe(false)

			fetchDowntimes.mockRejectedValueOnce(new Error("network"))
			await expect(store.dispatch("controlPoints/fetchDowntimeDirectory")).rejects.toThrow("network")
			expect(store.state.controlPoints.downtimes).toEqual([])
			expect(store.state.controlPoints.isDowntimesLoading).toBe(false)
		})

		it("addDowntimeType добавляет простой в открытую точку и перечитывает список", async () => {
			controlPointsApi.addProblem.mockResolvedValue({})

			await store.dispatch("controlPoints/addDowntimeType", { downtimeId: 9, userIds: [1, 2] })
			await flushPromises()

			expect(controlPointsApi.addProblem).toHaveBeenCalledWith({ pointId: 35, downtimeId: 9, userIds: [1, 2] })
			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(35)
		})

		it("addDowntimeType при ошибке пробрасывает её, но список всё равно перечитывается", async () => {
			controlPointsApi.addProblem.mockRejectedValue(new Error("duplicate"))

			await expect(
				store.dispatch("controlPoints/addDowntimeType", { downtimeId: 9, userIds: [] })
			).rejects.toThrow("duplicate")
			await flushPromises()

			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(35)
		})

		it("deleteDowntimeType удаляет и перечитывает список точки", async () => {
			controlPointsApi.deleteProblem.mockResolvedValue({})

			await store.dispatch("controlPoints/deleteDowntimeType", { problemId: 852, pointId: 35 })
			await flushPromises()

			expect(controlPointsApi.deleteProblem).toHaveBeenCalledWith(852)
			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(35)
		})

		it("deleteDowntimeType при ошибке не перечитывает список", async () => {
			controlPointsApi.deleteProblem.mockRejectedValue(new Error("network"))

			await expect(
				store.dispatch("controlPoints/deleteDowntimeType", { problemId: 852, pointId: 35 })
			).rejects.toThrow("network")

			expect(controlPointsApi.getProblemsByArea).not.toHaveBeenCalled()
		})

		it("перетаскивание: сохраняет позицию того типа, что оказался на новом месте", async () => {
			controlPointsApi.moveProblem.mockResolvedValue({})
			store.dispatch("controlPoints/setProblems", [
				{ id: 1, title: "A" },
				{ id: 852, title: "B" },
			])

			await store.dispatch("controlPoints/reorderDowntimeTypes", { position: 1 })

			expect(controlPointsApi.moveProblem).toHaveBeenCalledWith({ problemId: 852, position: 1 })
		})

		it("перетаскивание: при ошибке список восстанавливается с сервера, ошибка пробрасывается", async () => {
			controlPointsApi.moveProblem.mockRejectedValue(new Error("network"))
			store.dispatch("controlPoints/setProblems", [{ id: 1 }])

			await expect(store.dispatch("controlPoints/reorderDowntimeTypes", { position: 0 })).rejects.toThrow("network")
			await flushPromises()

			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(35)
		})

		it("usedDowntimeIds отдаёт id простоев открытой точки", () => {
			expect(store.getters["controlPoints/usedDowntimeIds"]).toEqual(["37"])
		})
	})

	describe("ответственные и рассылки (для открытой точки)", () => {
		beforeEach(() => {
			store.commit("controlPoints/SET_ACTIVE_TAB", { tab: "responsible", pointId: 35 })
		})

		it("saveResponsibles сохраняет и перечитывает ответственных точки", async () => {
			controlPointsApi.changeResponsibles.mockResolvedValue({})
			controlPointsApi.getResponsibles.mockResolvedValue([])

			await store.dispatch("controlPoints/saveResponsibles", { problemId: 852, userIds: [5] })
			await flushPromises()

			expect(controlPointsApi.changeResponsibles).toHaveBeenCalledWith({ problemId: 852, userIds: [5] })
			expect(controlPointsApi.getResponsibles).toHaveBeenCalledWith(35)
		})

		it("addEmail и deleteEmail работают с открытой точкой и обновляют список", async () => {
			controlPointsApi.addEmail.mockResolvedValue({})
			controlPointsApi.deleteEmail.mockResolvedValue({})
			controlPointsApi.getEmails.mockResolvedValue({ mailing_list: [] })

			await store.dispatch("controlPoints/addEmail", "a@b.ru")
			await store.dispatch("controlPoints/deleteEmail", 30)
			await flushPromises()

			expect(controlPointsApi.addEmail).toHaveBeenCalledWith({ areaId: 35, mail: "a@b.ru" })
			expect(controlPointsApi.deleteEmail).toHaveBeenCalledWith(30)
			expect(controlPointsApi.getEmails).toHaveBeenCalledTimes(2)
		})

		it("ошибка добавления email пробрасывается и список не перечитывается", async () => {
			controlPointsApi.addEmail.mockRejectedValue(new Error("network"))

			await expect(store.dispatch("controlPoints/addEmail", "a@b.ru")).rejects.toThrow("network")

			expect(controlPointsApi.getEmails).not.toHaveBeenCalled()
		})

		it("рассылка простоев: добавление и удаление обновляют список", async () => {
			controlPointsApi.addDowntimeMailing.mockResolvedValue({})
			controlPointsApi.deleteDowntimeMailing.mockResolvedValue({})
			controlPointsApi.getDowntimeMailing.mockResolvedValue([])

			await store.dispatch("controlPoints/addDowntimeMailing", {
				problemId: 852,
				email: "a@b.ru",
				notifyStart: true,
				notifyEnd: false,
			})
			await store.dispatch("controlPoints/deleteDowntimeMailing", 12)
			await flushPromises()

			expect(controlPointsApi.addDowntimeMailing).toHaveBeenCalledWith({
				problemId: 852,
				email: "a@b.ru",
				notifyStart: true,
				notifyEnd: false,
			})
			expect(controlPointsApi.deleteDowntimeMailing).toHaveBeenCalledWith(12)
			expect(controlPointsApi.getDowntimeMailing).toHaveBeenCalledTimes(2)
			expect(controlPointsApi.getDowntimeMailing).toHaveBeenLastCalledWith(35)
		})
	})
})
