/**
 * @file revisionNp.spec.js
 * @description Vuex-модуль `revisionNp` (журнал НП): загрузка журнала и фильтры, история,
 * диалог пересмотра, ручное добавление, артикулы на Бору и вне Бора.
 * Сервис API замокан - проверяется только логика модуля.
 */
import Vue from "vue"
import Vuex from "vuex"

let mockLocation = "Jss"
jest.mock("@/config/appEnv", () => ({
	get BASE_LOCATION() {
		return mockLocation
	},
}))

jest.mock("@/store/services/api", () => ({
	revisionNpApi: {
		getAreaContext: jest.fn(),
		getLayoutAreas: jest.fn(),
		getAreaDefectCategories: jest.fn(),
		getJournalPage: jest.fn(),
		getRevisionHistory: jest.fn(),
		saveRevision: jest.fn(),
		saveManualRevision: jest.fn(),
		addManualEntry: jest.fn(),
		getWorkers: jest.fn(),
		getDefectsSecondLevel: jest.fn(),
		getOkSum: jest.fn(),
		getShiftNpDefects: jest.fn(),
	},
	defectsAdministrationApi: {
		fetchOneLevelDefects: jest.fn(),
	},
}))

import { defectsAdministrationApi, revisionNpApi } from "@/store/services/api"
import revisionNp from "@/store/modules/revision-np/revisionNp"

Vue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))

const fetchArticlesMock = jest.fn()

function createStore() {
	return new Vuex.Store({
		modules: {
			revisionNp,
			getModelByArticle: {
				namespaced: true,
				actions: {
					fetchModelByArticle: (context, query) => fetchArticlesMock(query),
				},
			},
		},
	})
}

const filledJournal = {
	dataModel: [{ date: "2026-10-14", shift: [] }],
	count_page: 4,
}

describe("revisionNp store", () => {
	let store

	beforeEach(() => {
		jest.clearAllMocks()
		jest.spyOn(console, "log").mockImplementation(() => {})
		mockLocation = "Jss"
		store = createStore()
	})

	afterEach(() => {
		console.log.mockRestore()
	})

	describe("открытие экрана", () => {
		beforeEach(() => {
			revisionNpApi.getAreaContext.mockResolvedValue({
				layout_id: 7,
				layouts_titlle: "Линия A",
				area_title: "Печь №1",
			})
			revisionNpApi.getLayoutAreas.mockResolvedValue([
				{ areas: [[{ id: 42, area_title: "Печь №2" }, { id: 43, title: "Печь №3" }]] },
			])
			revisionNpApi.getJournalPage.mockResolvedValue(filledJournal)
			revisionNpApi.getAreaDefectCategories.mockResolvedValue({
				defects: [{ id: 1, title: "Царапина" }],
			})
		})

		it("initJournal собирает контекст участка, список участков, журнал и категории брака", async () => {
			await store.dispatch("revisionNp/initJournal", "42")
			await flushPromises()

			const state = store.state.revisionNp
			expect(revisionNpApi.getAreaContext).toHaveBeenCalledWith("42")
			expect(state.layoutId).toBe(7)
			expect(state.productionTitle).toBe("Линия A")
			expect(state.layoutAreas).toHaveLength(2)
			expect(state.areaTitle).toBe("Печь №2")
			expect(state.journalDays).toEqual(filledJournal.dataModel)
			expect(state.pagesCount).toBe(4)
			expect(state.isJournalLoading).toBe(false)
			expect(state.areaDefectCategories).toEqual([{ id: 1, title: "Царапина" }])
		})

		it("запрашивает журнал с лейаутом, фильтрами и размером страницы 10", async () => {
			await store.dispatch("revisionNp/initJournal", "42")

			expect(revisionNpApi.getJournalPage).toHaveBeenCalledWith({
				layoutId: 7,
				areaId: "",
				page: 1,
				limit: 10,
				revisionStatus: "НЕ ПЕРЕСМОТРЕНО",
				dateStart: "",
				dateEnd: "",
			})
		})

		it("если лейаут не определился, список участков не запрашивается", async () => {
			revisionNpApi.getAreaContext.mockResolvedValue({})

			await store.dispatch("revisionNp/initJournal", "42")

			expect(revisionNpApi.getLayoutAreas).not.toHaveBeenCalled()
			expect(store.state.revisionNp.layoutAreas).toEqual([])
		})

		it("при ошибке контекста сохраняет прежние значения и не падает", async () => {
			revisionNpApi.getAreaContext.mockRejectedValue(new Error("network"))

			await expect(store.dispatch("revisionNp/fetchAreaContext")).resolves.toBeUndefined()

			expect(store.state.revisionNp.layoutId).toBe(null)
		})

		it("resetJournal возвращает состояние к начальному", async () => {
			await store.dispatch("revisionNp/initJournal", "42")

			store.dispatch("revisionNp/resetJournal")

			expect(store.state.revisionNp.layoutId).toBe(null)
			expect(store.state.revisionNp.journalDays).toEqual([])
			expect(store.state.revisionNp.filters.page).toBe(1)
		})
	})

	describe("журнал и фильтры", () => {
		beforeEach(() => {
			revisionNpApi.getJournalPage.mockResolvedValue(filledJournal)
		})

		it("статус пересмотра зависит от переключателя «пересмотрено»", () => {
			expect(store.getters["revisionNp/revisionStatus"]).toBe("НЕ ПЕРЕСМОТРЕНО")

			store.commit("revisionNp/SET_REVIEWED_SHOWN", true)

			expect(store.getters["revisionNp/revisionStatus"]).toBe("ПЕРЕСМОТРЕНО")
		})

		it("флаг пустого списка отражает последний ответ и снимается, когда данные появились", async () => {
			revisionNpApi.getJournalPage.mockResolvedValueOnce({ dataModel: [], count_page: 0 })
			await store.dispatch("revisionNp/fetchJournal")
			expect(store.state.revisionNp.isEmptyResultShown).toBe(true)

			await store.dispatch("revisionNp/fetchJournal")

			expect(store.state.revisionNp.journalDays).toEqual(filledJournal.dataModel)
			expect(store.state.revisionNp.isEmptyResultShown).toBe(false)
		})

		it("при ошибке запроса индикатор гаснет, признак ошибки поднимается, данные не трогаются", async () => {
			await store.dispatch("revisionNp/fetchJournal")
			revisionNpApi.getJournalPage.mockRejectedValue(new Error("network"))

			await store.dispatch("revisionNp/fetchJournal")

			expect(store.state.revisionNp.isJournalLoading).toBe(false)
			expect(store.state.revisionNp.isJournalLoadFailed).toBe(true)
			expect(store.state.revisionNp.journalDays).toEqual(filledJournal.dataModel)
		})

		it("следующий успешный запрос снимает признак ошибки", async () => {
			revisionNpApi.getJournalPage.mockRejectedValueOnce(new Error("network"))
			await store.dispatch("revisionNp/fetchJournal")
			expect(store.state.revisionNp.isJournalLoadFailed).toBe(true)

			await store.dispatch("revisionNp/fetchJournal")

			expect(store.state.revisionNp.isJournalLoadFailed).toBe(false)
		})

		it("ответ без списка дней считается ошибкой и не затирает данные", async () => {
			await store.dispatch("revisionNp/fetchJournal")
			revisionNpApi.getJournalPage.mockResolvedValue({ count_page: 1 })

			await store.dispatch("revisionNp/fetchJournal")

			expect(store.state.revisionNp.isJournalLoadFailed).toBe(true)
			expect(store.state.revisionNp.journalDays).toEqual(filledJournal.dataModel)
		})

		it("changePage запоминает страницу и перезапрашивает журнал", async () => {
			await store.dispatch("revisionNp/changePage", 3)

			expect(store.state.revisionNp.filters.page).toBe(3)
			expect(revisionNpApi.getJournalPage).toHaveBeenCalledWith(
				expect.objectContaining({ page: 3 })
			)
		})

		it("RESET_FILTERS сбрасывает участок и обе даты", () => {
			store.commit("revisionNp/SET_FILTER_AREA_ID", "5")
			store.commit("revisionNp/SET_FILTER_DATE_START", "2026-10-01")
			store.commit("revisionNp/SET_FILTER_DATE_END", "2026-10-31")

			store.commit("revisionNp/RESET_FILTERS")

			expect(store.state.revisionNp.filters).toMatchObject({
				areaId: "",
				dateStart: null,
				dateEnd: null,
			})
		})

		it("isDateRangeInvalid истинно, когда дата «ОТ» позже даты «ДО»", () => {
			store.commit("revisionNp/SET_FILTER_DATE_START", "2026-10-20")
			store.commit("revisionNp/SET_FILTER_DATE_END", "2026-10-10")

			expect(store.getters["revisionNp/isDateRangeInvalid"]).toBe(true)
		})

		it("isDateRangeInvalid ложно, пока задана одна дата или диапазон верный", () => {
			expect(store.getters["revisionNp/isDateRangeInvalid"]).toBe(false)

			store.commit("revisionNp/SET_FILTER_DATE_START", "2026-10-20")
			expect(store.getters["revisionNp/isDateRangeInvalid"]).toBe(false)

			store.commit("revisionNp/SET_FILTER_DATE_END", "2026-10-25")
			expect(store.getters["revisionNp/isDateRangeInvalid"]).toBe(false)
		})

		it("на Бору заголовок страницы остаётся «Журнал НП»", () => {
			mockLocation = "Bor"
			store.commit("revisionNp/SET_AREA_TITLE", "Печь №1")

			expect(store.getters["revisionNp/journalPageTitle"]).toBe("Журнал НП / Печь №1")
		})

		it("заголовок страницы: участок из фильтра, иначе производство, иначе участок", () => {
			expect(store.getters["revisionNp/journalPageTitle"]).toBe("Журнал несоответствующей продукции / ")

			store.commit("revisionNp/SET_AREA_TITLE", "Печь №1")
			expect(store.getters["revisionNp/journalPageTitle"]).toBe("Журнал несоответствующей продукции / Печь №1")

			store.commit("revisionNp/SET_AREA_CONTEXT", {
				layoutId: 7,
				areaTitle: "Печь №1",
				productionTitle: "Линия A",
			})
			expect(store.getters["revisionNp/journalPageTitle"]).toBe("Журнал несоответствующей продукции / Линия A")

			store.commit("revisionNp/SET_LAYOUT_AREAS", [{ id: 5, area_title: "Печь №5" }])
			store.commit("revisionNp/SET_FILTER_AREA_ID", 5)
			expect(store.getters["revisionNp/journalPageTitle"]).toBe("Журнал несоответствующей продукции / Печь №5")
		})
	})

	describe("история пересмотров", () => {
		it("загружает историю один раз и не дублирует запрос", async () => {
			revisionNpApi.getRevisionHistory.mockResolvedValue({ history: { qty_ok_total: 5 } })

			await store.dispatch("revisionNp/fetchHistory", 15)
			await store.dispatch("revisionNp/fetchHistory", 15)

			expect(revisionNpApi.getRevisionHistory).toHaveBeenCalledTimes(1)
			expect(store.state.revisionNp.historyByRevisionId[15]).toEqual({
				history: { qty_ok_total: 5 },
			})
			expect(store.state.revisionNp.historyLoadingByRevisionId[15]).toBe(false)
		})

		it("не запрашивает историю без id и пока идёт загрузка", async () => {
			store.commit("revisionNp/SET_HISTORY_LOADING", { revisionNpId: 9, isLoading: true })

			await store.dispatch("revisionNp/fetchHistory", null)
			await store.dispatch("revisionNp/fetchHistory", 9)

			expect(revisionNpApi.getRevisionHistory).not.toHaveBeenCalled()
		})

		it("при ошибке снимает признак загрузки", async () => {
			revisionNpApi.getRevisionHistory.mockRejectedValue(new Error("network"))

			await store.dispatch("revisionNp/fetchHistory", 15)

			expect(store.state.revisionNp.historyLoadingByRevisionId[15]).toBe(false)
			expect(store.state.revisionNp.historyByRevisionId[15]).toBeUndefined()
		})

		it("refreshHistory сбрасывает кэш и запрашивает историю заново", async () => {
			revisionNpApi.getRevisionHistory
				.mockResolvedValueOnce({ history: { version: 1 } })
				.mockResolvedValueOnce({ history: { version: 2 } })
			await store.dispatch("revisionNp/fetchHistory", 15)

			await store.dispatch("revisionNp/refreshHistory", 15)

			expect(store.state.revisionNp.historyByRevisionId[15]).toEqual({
				history: { version: 2 },
			})
		})
	})

	describe("диалог пересмотра", () => {
		const model = {
			id: 3,
			flag_manual: false,
			manual_id_defects_nrft: 91,
			model: "Модель один",
			article: "ART-1",
		}
		const shift = { shift: 2, title_master: "Иванов" }
		const defect = { id: 21, quant: 10 }
		const openArguments = { model, shift, defect, date: "2026-10-14" }

		beforeEach(() => {
			revisionNpApi.getWorkers.mockResolvedValue([])
			defectsAdministrationApi.fetchOneLevelDefects.mockResolvedValue([])
			revisionNpApi.getDefectsSecondLevel.mockResolvedValue([])
			revisionNpApi.getJournalPage.mockResolvedValue(filledJournal)
			revisionNpApi.saveRevision.mockResolvedValue({ revision_np_id: 4 })
			revisionNpApi.saveManualRevision.mockResolvedValue({})
			revisionNpApi.getRevisionHistory.mockResolvedValue({ history: {} })
		})

		const reviewPayload = {
			reviewedQuantity: 10,
			okQuantity: 6,
			scrapItems: [{ quantity: "4" }],
			editorId: 77,
			comment: "ок",
		}

		it("openRevisionDialog запоминает запись, открывает диалог и грузит справочники", async () => {
			await store.dispatch("revisionNp/openRevisionDialog", openArguments)
			await flushPromises()

			expect(store.state.revisionNp.isRevisionDialogOpen).toBe(true)
			expect(store.state.revisionNp.revisionItem).toMatchObject({
				date: "2026-10-14",
				revisionId: 3,
				quantity: 10,
			})
			expect(revisionNpApi.getWorkers).toHaveBeenCalled()
			expect(defectsAdministrationApi.fetchOneLevelDefects).toHaveBeenCalled()
		})

		it("closeRevisionDialog закрывает диалог и очищает запись", async () => {
			await store.dispatch("revisionNp/openRevisionDialog", openArguments)

			store.dispatch("revisionNp/closeRevisionDialog")

			expect(store.state.revisionNp.isRevisionDialogOpen).toBe(false)
			expect(store.state.revisionNp.revisionItem.revisionId).toBe(null)
			expect(store.state.revisionNp.revisionItem.model).toBe("")
		})

		it("обычная запись сохраняется через saveRevision, затем обновляются история и журнал", async () => {
			await store.dispatch("revisionNp/openRevisionDialog", openArguments)

			await store.dispatch("revisionNp/submitRevision", reviewPayload)
			await flushPromises()

			expect(revisionNpApi.saveRevision).toHaveBeenCalledWith({
				revisionId: 3,
				reviewedQuantity: 10,
				defectId: 21,
				okQuantity: 6,
				scrapItems: [{ quantity: "4" }],
				editorId: 77,
				comment: "ок",
			})
			expect(revisionNpApi.saveManualRevision).not.toHaveBeenCalled()
			expect(revisionNpApi.getRevisionHistory).toHaveBeenCalledWith(4)
			expect(revisionNpApi.getJournalPage).toHaveBeenCalled()
			expect(store.state.revisionNp.isRevisionDialogOpen).toBe(false)
		})

		it("ручная запись сохраняется через saveManualRevision с id ручного дефекта", async () => {
			await store.dispatch("revisionNp/openRevisionDialog", {
				...openArguments,
				model: { ...model, flag_manual: true },
			})

			await store.dispatch("revisionNp/submitRevision", reviewPayload)

			expect(revisionNpApi.saveManualRevision).toHaveBeenCalledWith({
				reviewedQuantity: 10,
				okQuantity: 6,
				scrapItems: [{ quantity: "4" }],
				manualDefectNrftId: 91,
				editorId: 77,
				comment: "ок",
			})
			expect(revisionNpApi.saveRevision).not.toHaveBeenCalled()
		})

		it("если сохранение не удалось, диалог всё равно закрывается", async () => {
			revisionNpApi.saveRevision.mockRejectedValue(new Error("network"))
			await store.dispatch("revisionNp/openRevisionDialog", openArguments)

			await store.dispatch("revisionNp/submitRevision", reviewPayload)

			expect(store.state.revisionNp.isRevisionDialogOpen).toBe(false)
			expect(revisionNpApi.getJournalPage).not.toHaveBeenCalled()
		})

		it("справочники дефектов: группировка 2 уровня по родителю", async () => {
			defectsAdministrationApi.fetchOneLevelDefects.mockResolvedValue([{ id: 1, title: "Механика" }])
			revisionNpApi.getDefectsSecondLevel.mockResolvedValue([
				{ id: 10, id_1lvl: 1 },
				{ id: 11, defect_1lvl_id: 1 },
				{ id: 12 },
			])

			await store.dispatch("revisionNp/fetchDefectCatalogs")

			expect(store.state.revisionNp.defectsFirstLevel).toEqual([{ id: 1, title: "Механика" }])
			expect(store.state.revisionNp.defectsSecondLevelByParentId).toEqual({
				1: [
					{ id: 10, id_1lvl: 1 },
					{ id: 11, defect_1lvl_id: 1 },
				],
			})
		})

		it("ошибка 1 уровня очищает его и не запрашивает 2 уровень", async () => {
			defectsAdministrationApi.fetchOneLevelDefects.mockRejectedValue(new Error("network"))

			await store.dispatch("revisionNp/fetchDefectCatalogs")

			expect(store.state.revisionNp.defectsFirstLevel).toEqual([])
			expect(revisionNpApi.getDefectsSecondLevel).not.toHaveBeenCalled()
		})

		it("ошибка 2 уровня очищает только его", async () => {
			defectsAdministrationApi.fetchOneLevelDefects.mockResolvedValue([{ id: 1 }])
			revisionNpApi.getDefectsSecondLevel.mockRejectedValue(new Error("network"))

			await store.dispatch("revisionNp/fetchDefectCatalogs")

			expect(store.state.revisionNp.defectsFirstLevel).toEqual([{ id: 1 }])
			expect(store.state.revisionNp.defectsSecondLevelByParentId).toEqual({})
		})
	})

	describe("ручное добавление в журнал", () => {
		it("fetchWorkers добавляет полное имя", async () => {
			revisionNpApi.getWorkers.mockResolvedValue([{ id: 77, surname: "Иванов", name: "Иван" }])

			await store.dispatch("revisionNp/fetchWorkers")

			expect(store.state.revisionNp.workers).toEqual([
				{ id: 77, surname: "Иванов", name: "Иван", fullName: "Иванов Иван" },
			])
		})

		it("при ошибке fetchWorkers прежний список сохраняется", async () => {
			store.commit("revisionNp/SET_WORKERS", [{ id: 1, fullName: "Старый" }])
			revisionNpApi.getWorkers.mockRejectedValue(new Error("network"))

			await store.dispatch("revisionNp/fetchWorkers")

			expect(store.state.revisionNp.workers).toEqual([{ id: 1, fullName: "Старый" }])
		})

		describe("категории брака участка", () => {
			it("без аргумента грузит категории участка открытой страницы", async () => {
				store.commit("revisionNp/SET_CURRENT_AREA_ID", "42")
				revisionNpApi.getAreaDefectCategories.mockResolvedValue({ defects: [{ id: 1 }] })

				await store.dispatch("revisionNp/fetchAreaDefectCategories")

				expect(revisionNpApi.getAreaDefectCategories).toHaveBeenCalledWith("42")
				expect(store.state.revisionNp.areaDefectCategories).toEqual([{ id: 1 }])
			})

			it("с аргументом грузит категории выбранного участка", async () => {
				store.commit("revisionNp/SET_CURRENT_AREA_ID", "42")
				revisionNpApi.getAreaDefectCategories.mockResolvedValue({ defects: [{ id: 2 }] })

				await store.dispatch("revisionNp/fetchAreaDefectCategories", 6)

				expect(revisionNpApi.getAreaDefectCategories).toHaveBeenCalledWith(6)
				expect(store.state.revisionNp.areaDefectCategories).toEqual([{ id: 2 }])
			})

			it("пока идёт запрос, признак загрузки поднят, после ответа и после ошибки снят", async () => {
				let resolveRequest
				revisionNpApi.getAreaDefectCategories.mockReturnValueOnce(new Promise(resolve => (resolveRequest = resolve)))

				const request = store.dispatch("revisionNp/fetchAreaDefectCategories", 6)
				expect(store.state.revisionNp.isAreaDefectCategoriesLoading).toBe(true)
				resolveRequest({ defects: [] })
				await request
				expect(store.state.revisionNp.isAreaDefectCategoriesLoading).toBe(false)
				expect(store.state.revisionNp.areaDefectCategories).toEqual([])

				revisionNpApi.getAreaDefectCategories.mockRejectedValueOnce(new Error("network"))
				await store.dispatch("revisionNp/fetchAreaDefectCategories", 7)
				expect(store.state.revisionNp.isAreaDefectCategoriesLoading).toBe(false)
			})

			it("ответ по прежнему участку не снимает признак загрузки нового", async () => {
				let resolveSlow
				let resolveNew
				revisionNpApi.getAreaDefectCategories
					.mockReturnValueOnce(new Promise(resolve => (resolveSlow = resolve)))
					.mockReturnValueOnce(new Promise(resolve => (resolveNew = resolve)))

				const slow = store.dispatch("revisionNp/fetchAreaDefectCategories", 5)
				const current = store.dispatch("revisionNp/fetchAreaDefectCategories", 6)
				resolveSlow({ defects: [{ id: "старый" }] })
				await slow
				expect(store.state.revisionNp.isAreaDefectCategoriesLoading).toBe(true)

				resolveNew({ defects: [] })
				await current
				expect(store.state.revisionNp.isAreaDefectCategoriesLoading).toBe(false)
			})

			it("устаревший ответ по ранее выбранному участку отбрасывается", async () => {
				let resolveSlow
				revisionNpApi.getAreaDefectCategories
					.mockReturnValueOnce(new Promise(resolve => (resolveSlow = resolve)))
					.mockResolvedValueOnce({ defects: [{ id: "новый" }] })

				const slow = store.dispatch("revisionNp/fetchAreaDefectCategories", 5)
				await store.dispatch("revisionNp/fetchAreaDefectCategories", 6)
				resolveSlow({ defects: [{ id: "старый" }] })
				await slow

				expect(store.state.revisionNp.areaDefectCategories).toEqual([{ id: "новый" }])
			})

			it("resetManualEntryDraft возвращает категории участка страницы, если выбирали другой", async () => {
				store.commit("revisionNp/SET_CURRENT_AREA_ID", "42")
				revisionNpApi.getAreaDefectCategories.mockResolvedValue({ defects: [] })
				await store.dispatch("revisionNp/fetchAreaDefectCategories", 6)
				revisionNpApi.getAreaDefectCategories.mockClear()

				await store.dispatch("revisionNp/resetManualEntryDraft")
				await flushPromises()

				expect(revisionNpApi.getAreaDefectCategories).toHaveBeenCalledWith("42")
			})

			it("resetManualEntryDraft не перезапрашивает, если категории уже участка страницы (id строкой и числом)", async () => {
				store.commit("revisionNp/SET_CURRENT_AREA_ID", "42")
				revisionNpApi.getAreaDefectCategories.mockResolvedValue({ defects: [] })
				await store.dispatch("revisionNp/fetchAreaDefectCategories", 42)
				revisionNpApi.getAreaDefectCategories.mockClear()

				await store.dispatch("revisionNp/resetManualEntryDraft")
				await flushPromises()

				expect(revisionNpApi.getAreaDefectCategories).not.toHaveBeenCalled()
			})
		})

		describe("addManualEntry", () => {
			const entry = {
				date: "2026-10-14",
				where: "Печь №1",
				model: "Модель один",
				article: "ART-1",
				quantity: "3",
				category: { id: 12, title: "Царапина" },
				workerId: 77,
			}

			beforeEach(() => {
				revisionNpApi.addManualEntry.mockResolvedValue({})
				revisionNpApi.getJournalPage.mockResolvedValue(filledJournal)
				store.commit("revisionNp/SET_CURRENT_AREA_ID", "42")
				store.commit("revisionNp/SET_AREA_CONTEXT", {
					layoutId: 7,
					areaTitle: "",
					productionTitle: "",
				})
			})

			it("отправляет запись с именем мастера и обновляет журнал", async () => {
				store.commit("revisionNp/SET_WORKERS", [{ id: 77, fullName: "Иванов Иван" }])

				await store.dispatch("revisionNp/addManualEntry", entry)
				await flushPromises()

				expect(revisionNpApi.addManualEntry).toHaveBeenCalledWith({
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
				expect(revisionNpApi.getJournalPage).toHaveBeenCalled()
			})

			it("запись сохраняется на участок, выбранный в диалоге", async () => {
				await store.dispatch("revisionNp/addManualEntry", { ...entry, areaId: 6 })

				expect(revisionNpApi.addManualEntry).toHaveBeenCalledWith(
					expect.objectContaining({ areaId: 6, where: "Печь №1" })
				)
			})

			it("если мастер не найден в списке, имя уходит как null", async () => {
				await store.dispatch("revisionNp/addManualEntry", entry)

				expect(revisionNpApi.addManualEntry).toHaveBeenCalledWith(
					expect.objectContaining({ masterId: 77, masterName: null })
				)
			})

			it("при ошибке пробрасывает её и не обновляет журнал", async () => {
				revisionNpApi.addManualEntry.mockRejectedValue(new Error("network"))

				await expect(store.dispatch("revisionNp/addManualEntry", entry)).rejects.toThrow(
					"network"
				)
				expect(revisionNpApi.getJournalPage).not.toHaveBeenCalled()
			})
		})
	})

	describe("артикулы вне Бора: справочник целиком", () => {
		const catalog = [
			{ materialoldid: "ART-1", materialname: "Модель один" },
			{ materialoldid: "ART-2", materialname: "Модель два" },
		]

		it("грузит справочник пустым запросом", async () => {
			fetchArticlesMock.mockResolvedValue(catalog)

			await store.dispatch("revisionNp/fetchArticlesCatalog")

			expect(fetchArticlesMock).toHaveBeenCalledWith("")
			expect(store.state.revisionNp.articles).toEqual(catalog)
			expect(store.state.revisionNp.isArticlesLoading).toBe(false)
		})

		it("повторно не запрашивает, если справочник уже загружен", async () => {
			store.commit("revisionNp/SET_ARTICLES", catalog)

			await store.dispatch("revisionNp/fetchArticlesCatalog")

			expect(fetchArticlesMock).not.toHaveBeenCalled()
		})

		it("не запускает вторую загрузку, пока идёт первая", async () => {
			store.commit("revisionNp/SET_ARTICLES_LOADING", true)

			await store.dispatch("revisionNp/fetchArticlesCatalog")

			expect(fetchArticlesMock).not.toHaveBeenCalled()
		})

		it("при ошибке очищает список, снимает загрузку и пробрасывает ошибку", async () => {
			fetchArticlesMock.mockRejectedValue(new Error("network"))

			await expect(store.dispatch("revisionNp/fetchArticlesCatalog")).rejects.toThrow("network")

			expect(store.state.revisionNp.articles).toEqual([])
			expect(store.state.revisionNp.isArticlesLoading).toBe(false)
		})

		it("если пришёл не массив, остаётся пустой список", async () => {
			fetchArticlesMock.mockResolvedValue(null)

			await store.dispatch("revisionNp/fetchArticlesCatalog")

			expect(store.state.revisionNp.articles).toEqual([])
		})

		it("поиск по вводу вне Бора ничего не запрашивает", async () => {
			await store.dispatch("revisionNp/searchArticles", "1234567890")

			expect(fetchArticlesMock).not.toHaveBeenCalled()
		})

		it("на Бору справочник целиком не грузится", async () => {
			mockLocation = "Bor"

			await store.dispatch("revisionNp/fetchArticlesCatalog")

			expect(fetchArticlesMock).not.toHaveBeenCalled()
		})
	})

	describe("артикулы на Бору: поиск по SAP номеру", () => {
		beforeEach(() => {
			mockLocation = "Bor"
		})

		const found = [
			{ materialoldid: "1234567", materialname: "Первая" },
			{ materialoldid: "12345678", materialname: "Вторая" },
		]

		it("короткий ввод (меньше 7 символов) не запускает запрос", async () => {
			await store.dispatch("revisionNp/searchArticles", "123456")
			await store.dispatch("revisionNp/searchArticles", null)

			expect(fetchArticlesMock).not.toHaveBeenCalled()
		})

		it("от 7 символов запрашивает артикулы и берёт модель первого найденного", async () => {
			fetchArticlesMock.mockResolvedValue(found)

			await store.dispatch("revisionNp/searchArticles", "1234567")

			expect(fetchArticlesMock).toHaveBeenCalledWith("1234567")
			expect(store.state.revisionNp.articles).toEqual(found)
			expect(store.state.revisionNp.manualEntryModelName).toBe("Первая")
		})

		it("пустой результат оставляет прежний список и модель", async () => {
			store.commit("revisionNp/SET_ARTICLES", found)
			store.commit("revisionNp/SET_MANUAL_ENTRY_MODEL_NAME", "Первая")
			fetchArticlesMock.mockResolvedValue([])

			await store.dispatch("revisionNp/searchArticles", "9999999")

			expect(store.state.revisionNp.articles).toEqual(found)
			expect(store.state.revisionNp.manualEntryModelName).toBe("Первая")
		})

		it("ошибка запроса не ломает экран", async () => {
			fetchArticlesMock.mockRejectedValue(new Error("Артикль не найден"))

			await expect(
				store.dispatch("revisionNp/searchArticles", "1234567")
			).resolves.toBeUndefined()
		})

		it("resetManualEntryDraft сбрасывает подставленную модель, найденные артикулы остаются", () => {
			store.commit("revisionNp/SET_ARTICLES", found)
			store.commit("revisionNp/SET_MANUAL_ENTRY_MODEL_NAME", "Первая")

			store.dispatch("revisionNp/resetManualEntryDraft")

			expect(store.state.revisionNp.manualEntryModelName).toBe("")
			expect(store.state.revisionNp.articles).toEqual(found)
		})
	})

	describe("данные для других экранов", () => {
		it("fetchOkSum передаёт параметры в сервис как есть и возвращает число", async () => {
			revisionNpApi.getOkSum.mockResolvedValue({ ok_sum: "12" })

			const okSum = await store.dispatch("revisionNp/fetchOkSum", { layoutId: 9 })

			expect(revisionNpApi.getOkSum).toHaveBeenCalledWith({ layoutId: 9 })
			expect(okSum).toBe(12)
		})

		it("fetchOkSum без ok_sum возвращает 0", async () => {
			revisionNpApi.getOkSum.mockResolvedValue({})

			expect(await store.dispatch("revisionNp/fetchOkSum", { layoutId: 9 })).toBe(0)
		})

		it("fetchShiftNpDefects без id смены возвращает пустой список без запроса", async () => {
			expect(await store.dispatch("revisionNp/fetchShiftNpDefects", null)).toEqual([])
			expect(revisionNpApi.getShiftNpDefects).not.toHaveBeenCalled()
		})

		it("fetchShiftNpDefects отдаёт массив дефектов смены", async () => {
			revisionNpApi.getShiftNpDefects.mockResolvedValue({ data: [{ id: 1 }] })

			expect(await store.dispatch("revisionNp/fetchShiftNpDefects", 88)).toEqual([{ id: 1 }])
		})

		it("fetchShiftNpDefects при неожиданном ответе возвращает пустой список", async () => {
			revisionNpApi.getShiftNpDefects.mockResolvedValue({ data: "oops" })

			expect(await store.dispatch("revisionNp/fetchShiftNpDefects", 88)).toEqual([])
		})
	})
})
