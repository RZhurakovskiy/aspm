/**
 * @file RevisionNp.spec.js
 * @description Экран «Журнал НП» работает через Vuex-модуль `revisionNp`: при открытии запрашивает данные,
 * фильтры пишутся в store, ручное добавление и справочник артикулов дают сообщения пользователю.
 * Реальный модуль store, API замокан, дочерние компоненты подменены заглушками.
 */
import { createLocalVue, shallowMount } from "@vue/test-utils"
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
		getWorkers: jest.fn(),
		addManualEntry: jest.fn(),
	},
}))

import { revisionNpApi } from "@/store/services/api"
import revisionNp from "@/store/modules/revision-np/revisionNp"
import RevisionNp from "@/views/Andon/RevisionNp.vue"

const localVue = createLocalVue()
localVue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))
const fetchArticlesMock = jest.fn()

function createStore() {
	return new Vuex.Store({
		modules: {
			revisionNp,
			getModelByArticle: {
				namespaced: true,
				actions: { fetchModelByArticle: (context, query) => fetchArticlesMock(query) },
			},
		},
	})
}

async function mountScreen() {
	const store = createStore()
	const wrapper = shallowMount(RevisionNp, {
		localVue,
		store,
		mocks: { $route: { params: { id: "42" } } },
	})
	await flushPromises()
	return { wrapper, store }
}

const filledJournal = { dataModel: [{ date: "2026-10-14", shift: [] }], count_page: 3 }

describe("RevisionNp: экран журнала", () => {
	beforeEach(() => {
		jest.clearAllMocks()
		jest.spyOn(console, "log").mockImplementation(() => {})
		jest.spyOn(console, "error").mockImplementation(() => {})
		mockLocation = "Jss"
		revisionNpApi.getAreaContext.mockResolvedValue({ layout_id: 7, area_title: "Печь №1" })
		revisionNpApi.getLayoutAreas.mockResolvedValue([{ areas: [[{ id: 42, area_title: "Печь №1" }]] }])
		revisionNpApi.getJournalPage.mockResolvedValue(filledJournal)
		revisionNpApi.getAreaDefectCategories.mockResolvedValue({ defects: [] })
		revisionNpApi.getWorkers.mockResolvedValue([])
		revisionNpApi.addManualEntry.mockResolvedValue({})
		fetchArticlesMock.mockResolvedValue([{ materialoldid: "ART-1", materialname: "Модель" }])
	})

	afterEach(() => {
		console.log.mockRestore()
		console.error.mockRestore()
	})

	it("при открытии грузит данные участка из маршрута и показывает журнал", async () => {
		const { wrapper, store } = await mountScreen()

		expect(revisionNpApi.getAreaContext).toHaveBeenCalledWith("42")
		expect(store.state.revisionNp.journalDays).toEqual(filledJournal.dataModel)
		expect(wrapper.vm.journalPageTitle).toBe("Журнал несоответствующей продукции / Печь №1")
		expect(wrapper.vm.isEmptyResultShown).toBe(false)
	})

	it("при уходе с экрана очищает состояние журнала", async () => {
		const { wrapper, store } = await mountScreen()

		wrapper.destroy()

		expect(store.state.revisionNp.journalDays).toEqual([])
		expect(store.state.revisionNp.layoutId).toBe(null)
	})

	it("на Бору надписи остаются прежними (НП)", async () => {
		mockLocation = "Bor"
		const { wrapper } = await mountScreen()
		wrapper.vm.isShowDialogAddJournal = true

		await wrapper.vm.submitManualEntry({
			date: "2026-10-14",
			where: "Печь №1",
			model: "Модель",
			article: "ART-1",
			quantity: "3",
			category: { id: 12, title: "Царапина" },
			workerId: 77,
		})

		expect(wrapper.vm.journalPageTitle).toBe("Журнал НП / Печь №1")
		expect(wrapper.vm.textSnackbarMessage).toBe("Успешное ручное добавление в журнал НП")
	})

	describe("фильтры", () => {
		it("смена участка и даты «ОТ» пишется в store и перезапрашивает журнал", async () => {
			const { wrapper, store } = await mountScreen()
			revisionNpApi.getJournalPage.mockClear()

			wrapper.vm.filterAreaId = "5"
			await flushPromises()
			wrapper.vm.dateStart = "2026-10-01"
			await flushPromises()

			expect(store.state.revisionNp.filters).toMatchObject({
				areaId: "5",
				dateStart: "2026-10-01",
			})
			expect(revisionNpApi.getJournalPage).toHaveBeenCalledTimes(2)
		})

		it("смена даты «ДО» перезапрашивает журнал", async () => {
			const { wrapper, store } = await mountScreen()
			wrapper.vm.dateStart = "2026-10-01"
			await flushPromises()
			revisionNpApi.getJournalPage.mockClear()

			wrapper.vm.dateEnd = "2026-10-31"
			await flushPromises()

			expect(revisionNpApi.getJournalPage).toHaveBeenCalledTimes(1)
			expect(store.state.revisionNp.filters.dateEnd).toBe("2026-10-31")
			expect(wrapper.vm.showSnackbar).toBe(false)
		})

		it("выбор диапазона целиком даёт один запрос, а не два", async () => {
			const { wrapper } = await mountScreen()
			revisionNpApi.getJournalPage.mockClear()

			wrapper.vm.dateStart = "2026-10-01"
			wrapper.vm.dateEnd = "2026-10-31"
			await flushPromises()

			expect(revisionNpApi.getJournalPage).toHaveBeenCalledTimes(1)
		})

		it("неверный диапазон дат предупреждает и журнал не запрашивает", async () => {
			const { wrapper } = await mountScreen()
			wrapper.vm.dateStart = "2026-10-20"
			await flushPromises()
			revisionNpApi.getJournalPage.mockClear()

			wrapper.vm.dateEnd = "2026-10-10"
			await flushPromises()

			expect(revisionNpApi.getJournalPage).not.toHaveBeenCalled()
			expect(wrapper.vm.showSnackbar).toBe(true)
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("orange")
			expect(wrapper.vm.textSnackbarMessage).toContain("скорректируйте выбор диапазона дат")
		})

		it("выбор только даты «ОТ» ничего не предупреждает", async () => {
			const { wrapper } = await mountScreen()

			wrapper.vm.dateStart = "2026-10-20"
			await flushPromises()

			expect(wrapper.vm.showSnackbar).toBe(false)
		})

		it("ошибка загрузки журнала показывает сообщение, индикатор не висит", async () => {
			const { wrapper, store } = await mountScreen()
			revisionNpApi.getJournalPage.mockRejectedValue(new Error("network"))

			wrapper.vm.filterAreaId = "5"
			await flushPromises()

			expect(store.state.revisionNp.isJournalLoading).toBe(false)
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
			expect(wrapper.vm.textSnackbarMessage).toBe("Не удалось загрузить журнал несоответствующей продукции")
		})

		it("переключатель «пересмотренные» запрашивает журнал с нужным статусом", async () => {
			const { wrapper } = await mountScreen()
			revisionNpApi.getJournalPage.mockClear()

			wrapper.vm.applyReviewedFilter(true)
			await flushPromises()

			expect(revisionNpApi.getJournalPage).toHaveBeenCalledWith(
				expect.objectContaining({ revisionStatus: "ПЕРЕСМОТРЕНО" })
			)
		})

		it("при пустом журнале переключатель показывает предупреждение", async () => {
			revisionNpApi.getJournalPage.mockResolvedValue({ dataModel: [], count_page: 0 })
			const { wrapper } = await mountScreen()

			wrapper.vm.applyReviewedFilter(true)

			expect(wrapper.vm.backgroundSnackbarMessage).toBe("orange")
			expect(wrapper.vm.textSnackbarMessage).toBe("Список данных для фильтрации пуст")
		})

		it("скрытие панели фильтров сбрасывает участок и обе даты", async () => {
			const { wrapper, store } = await mountScreen()
			wrapper.vm.toggleFilters()
			wrapper.vm.filterAreaId = "5"

			wrapper.vm.toggleFilters()

			expect(wrapper.vm.isShowFilter).toBe(false)
			expect(store.state.revisionNp.filters.areaId).toBe("")
			expect(store.state.revisionNp.filters.dateStart).toBe(null)
			expect(store.state.revisionNp.filters.dateEnd).toBe(null)
		})
	})

	describe("ручное добавление в журнал", () => {
		const manualEntry = {
			date: "2026-10-14",
			where: "Печь №1",
			model: "Модель",
			article: "ART-1",
			quantity: "3",
			category: { id: 12, title: "Царапина" },
			workerId: 77,
		}

		it("вне Бора при открытии диалога грузит мастеров и справочник артикулов", async () => {
			const { wrapper, store } = await mountScreen()

			await wrapper.vm.openManualEntryDialog()

			expect(wrapper.vm.isShowDialogAddJournal).toBe(true)
			expect(revisionNpApi.getWorkers).toHaveBeenCalled()
			expect(store.state.revisionNp.articles).toHaveLength(1)
		})

		it("на Бору справочник артикулов не грузится", async () => {
			mockLocation = "Bor"
			const { wrapper } = await mountScreen()

			await wrapper.vm.openManualEntryDialog()

			expect(fetchArticlesMock).not.toHaveBeenCalled()
			expect(wrapper.vm.isShowDialogAddJournal).toBe(true)
		})

		it("ошибка загрузки справочника показывает сообщение, диалог остаётся открытым", async () => {
			fetchArticlesMock.mockRejectedValue(new Error("network"))
			const { wrapper } = await mountScreen()

			await wrapper.vm.openManualEntryDialog()

			expect(wrapper.vm.isShowDialogAddJournal).toBe(true)
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
			expect(wrapper.vm.textSnackbarMessage).toBe("Не удалось загрузить справочник артикулов")
		})

		it("успешная отправка закрывает диалог и показывает сообщение об успехе", async () => {
			const { wrapper } = await mountScreen()
			wrapper.vm.isShowDialogAddJournal = true

			await wrapper.vm.submitManualEntry(manualEntry)

			expect(revisionNpApi.addManualEntry).toHaveBeenCalledWith(
				expect.objectContaining({ areaId: "42", layoutId: 7, article: "ART-1" })
			)
			expect(wrapper.vm.isShowDialogAddJournal).toBe(false)
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("success")
			expect(wrapper.vm.textSnackbarMessage).toBe("Успешное ручное добавление в журнал несоответствующей продукции")
		})

		it("ошибка отправки показывает сообщение, диалог остаётся открытым", async () => {
			revisionNpApi.addManualEntry.mockRejectedValue(new Error("network"))
			const { wrapper } = await mountScreen()
			wrapper.vm.isShowDialogAddJournal = true

			await wrapper.vm.submitManualEntry(manualEntry)

			expect(wrapper.vm.isShowDialogAddJournal).toBe(true)
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
			expect(wrapper.vm.textSnackbarMessage).toBe("Ошибка ручного добавления в журнал несоответствующей продукции")
		})
	})
})
