/**
 * @file DialogAddJournalNP.spec.js
 * @description Диалог «Добавление в ручной журнал НП»: данные берутся из Vuex-модуля `revisionNp`.
 * Поле «Артикль»:
 * - на Бору — удалённый поиск по вводу (поведение не меняется), модель приходит из результатов поиска;
 * - на остальных локациях — справочник целиком в выпадающем списке с поиском,
 *   «Модель» подставляется из выбранного артикула.
 */
import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"

let mockLocation = "Jss"
jest.mock("@/config/appEnv", () => ({
	get BASE_LOCATION() {
		return mockLocation
	},
}))

import DialogAddJournalNP from "@/components/revision-np/DialogAddJournalNP.vue"

const localVue = createLocalVue()
localVue.use(Vuex)

const AutocompleteStub = {
	name: "AutocompleteStub",
	props: ["items", "value", "itemText", "itemValue", "noDataText", "loading"],
	template: "<div />",
}

const catalog = [
	{ materialoldid: "ART-1", materialname: "Модель один" },
	{ materialoldid: "ART-2", materialname: "" },
]

let searchArticles
let resetManualEntryDraft

function createStore(state = {}) {
	searchArticles = jest.fn()
	resetManualEntryDraft = jest.fn()
	return new Vuex.Store({
		modules: {
			revisionNp: {
				namespaced: true,
				state: {
					layoutAreas: [],
					workers: [],
					areaDefectCategories: [],
					articles: [],
					isArticlesLoading: false,
					manualEntryModelName: "",
					...state,
				},
				actions: { searchArticles, resetManualEntryDraft },
			},
		},
	})
}

// диалог рендерит содержимое только после смены isShowDialogAddJournal на true
async function mountDialog(location, state = {}) {
	mockLocation = location
	const store = createStore(state)
	const wrapper = shallowMount(DialogAddJournalNP, {
		localVue,
		store,
		propsData: { isShowDialogAddJournal: false },
		stubs: { "v-autocomplete": AutocompleteStub },
	})
	await wrapper.setProps({ isShowDialogAddJournal: true })
	return { wrapper, store }
}

function findArticleField(wrapper) {
	return wrapper
		.findAllComponents(AutocompleteStub)
		.wrappers.find((field) => field.props("itemValue") === "materialoldid")
}

describe("DialogAddJournalNP: артикль вне Бора (Jss)", () => {
	it("отдаёт в выпадающий список весь справочник из store", async () => {
		const { wrapper } = await mountDialog("Jss", { articles: catalog })
		expect(findArticleField(wrapper).props("items")).toEqual(catalog)
	})

	it("текст элемента — «артикул — название», поиск идёт по обеим частям", async () => {
		const { wrapper } = await mountDialog("Jss", { articles: catalog })
		const itemText = findArticleField(wrapper).props("itemText")
		expect(typeof itemText).toBe("function")
		expect(itemText(catalog[0])).toBe("ART-1 — Модель один")
		expect(itemText(catalog[1])).toBe("ART-2")
	})

	it("показывает загрузку и подходящий текст при пустом списке", async () => {
		const { wrapper, store } = await mountDialog("Jss", { isArticlesLoading: true })
		let field = findArticleField(wrapper)
		expect(field.props("loading")).toBe(true)
		expect(field.props("noDataText")).toBe("Загрузка справочника...")

		store.state.revisionNp.isArticlesLoading = false
		await wrapper.vm.$nextTick()
		field = findArticleField(wrapper)
		expect(field.props("loading")).toBe(false)
		expect(field.props("noDataText")).toBe("Справочник пуст")
	})

	it("при выборе артикула подставляет модель, при очистке сбрасывает её", async () => {
		const { wrapper } = await mountDialog("Jss", { articles: catalog })

		wrapper.vm.onArticleChange("ART-1")
		expect(wrapper.vm.localModel).toBe("Модель один")

		wrapper.vm.onArticleChange("ART-2")
		expect(wrapper.vm.localModel).toBe(null)

		wrapper.vm.onArticleChange(null)
		expect(wrapper.vm.localModel).toBe(null)
	})
})

describe("DialogAddJournalNP: артикль на Бору", () => {
	it("остаётся удалённый поиск по вводу, без индикатора загрузки справочника", async () => {
		const { wrapper } = await mountDialog("Bor", {
			articles: catalog,
			isArticlesLoading: true,
		})
		const field = findArticleField(wrapper)
		expect(field.props("itemText")).toBe("materialoldid")
		expect(field.props("noDataText")).toBe("Введите артикль")
		expect(field.props("loading")).toBe(false)
	})

	it("выбор артикула не трогает модель — её задаёт результат поиска", async () => {
		const { wrapper, store } = await mountDialog("Bor", { articles: catalog })
		store.state.revisionNp.manualEntryModelName = "Из поиска"
		await wrapper.vm.$nextTick()

		wrapper.vm.onArticleChange("ART-1")

		expect(wrapper.vm.localModel).toBe("Из поиска")
	})
})

describe("DialogAddJournalNP: поиск артикулов", () => {
	it("ввод в поле артикула отправляется в store, а там решают, искать ли (Бор, от 7 символов)", async () => {
		const { wrapper } = await mountDialog("Bor")

		await wrapper.setData({ localSearchInput: "1234567" })

		expect(searchArticles).toHaveBeenCalledTimes(1)
		expect(searchArticles.mock.calls[0][1]).toBe("1234567")
	})
})

describe("DialogAddJournalNP: отправка и закрытие", () => {
	const filledForm = {
		localDate: "2026-10-14",
		localWhere: "Печь №1",
		localWorker: 77,
		localModel: "Модель один",
		localArticle: "ART-1",
		localRevisionQuantity: "3",
		localSelectedItem: { id: 12, title: "Царапина" },
	}

	it("кнопка недоступна, пока форма не заполнена", async () => {
		const { wrapper } = await mountDialog("Jss")

		expect(wrapper.vm.isFormValid).toBe(false)

		await wrapper.setData(filledForm)
		expect(wrapper.vm.isFormValid).toBe(true)

		await wrapper.setData({ localRevisionQuantity: "0" })
		expect(wrapper.vm.isFormValid).toBe(false)
	})

	it("submit отдаёт запись одним объектом и очищает форму", async () => {
		const { wrapper } = await mountDialog("Jss")
		await wrapper.setData(filledForm)

		wrapper.vm.submit()

		expect(wrapper.emitted("submit")[0][0]).toEqual({
			date: "2026-10-14",
			where: "Печь №1",
			model: "Модель один",
			article: "ART-1",
			quantity: "3",
			category: { id: 12, title: "Царапина" },
			workerId: 77,
		})
		expect(wrapper.vm.localArticle).toBe(null)
		expect(wrapper.vm.localRevisionQuantity).toBe(null)
	})

	it("незаполненная форма ничего не отправляет", async () => {
		const { wrapper } = await mountDialog("Jss")

		wrapper.vm.submit()

		expect(wrapper.emitted("submit")).toBeUndefined()
	})

	it("отмена сообщает родителю, что диалог нужно скрыть", async () => {
		const { wrapper } = await mountDialog("Jss")

		wrapper.vm.isLocalDialogVisible = false

		expect(wrapper.emitted("update:isShowDialogAddJournal")).toEqual([[false]])
	})

	it("при закрытии диалога форма и подставленная модель сбрасываются", async () => {
		const { wrapper } = await mountDialog("Bor")
		await wrapper.setData({ ...filledForm })

		await wrapper.setProps({ isShowDialogAddJournal: false })

		expect(wrapper.vm.localArticle).toBe(null)
		expect(wrapper.vm.localModel).toBe(null)
		expect(resetManualEntryDraft).toHaveBeenCalled()
	})
})

describe("DialogAddJournalNP: порядок полей", () => {
	it.each(["Bor", "Jss"])(
		"на %s «Артикль» стоит выше «Модели», которая подставляется автоматически",
		async (location) => {
			const { wrapper } = await mountDialog(location)
			const text = wrapper.text()
			expect(text.indexOf("Артикль:")).toBeGreaterThan(-1)
			expect(text.indexOf("Модель:")).toBeGreaterThan(text.indexOf("Артикль:"))
		}
	)
})
