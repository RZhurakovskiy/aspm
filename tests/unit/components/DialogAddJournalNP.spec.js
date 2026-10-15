/**
 * @file DialogAddJournalNP.spec.js
 * @description Поле «Артикль» в диалоге «Добавление в ручной журнал НП»:
 * - на Бору — удалённый поиск по вводу (поведение не меняется);
 * - на остальных локациях — справочник целиком в выпадающем списке с поиском,
 *   «Модель» подставляется из выбранного артикула.
 */
import { createLocalVue, shallowMount } from "@vue/test-utils"

let mockLocation = "Jss"
jest.mock("@/config/appEnv", () => ({
	get BASE_LOCATION() {
		return mockLocation
	},
}))

import DialogAddJournalNP from "@/components/revision-np/DialogAddJournalNP.vue"

const localVue = createLocalVue()

const AutocompleteStub = {
	name: "AutocompleteStub",
	props: ["items", "value", "itemText", "itemValue", "noDataText", "loading"],
	template: "<div />",
}

const catalog = [
	{ materialoldid: "ART-1", materialname: "Модель один" },
	{ materialoldid: "ART-2", materialname: "" },
]

// диалог рендерит содержимое только после смены isShowDialogAddJournal (так работает сам компонент)
async function mountDialog(location, propsData = {}) {
	mockLocation = location
	const wrapper = shallowMount(DialogAddJournalNP, {
		localVue,
		propsData: {
			isShowDialogAddJournal: false,
			articles: [],
			articlesLoading: false,
			workers: [],
			areasList: [],
			categories: [],
			...propsData,
		},
		stubs: { "v-autocomplete": AutocompleteStub },
	})
	await wrapper.setProps({ isShowDialogAddJournal: true })
	return wrapper
}

function findArticleField(wrapper) {
	return wrapper
		.findAllComponents(AutocompleteStub)
		.wrappers.find((field) => field.props("itemValue") === "materialoldid")
}

describe("DialogAddJournalNP: артикль вне Бора (Jss)", () => {
	it("отдаёт в выпадающий список весь справочник", async () => {
		const wrapper = await mountDialog("Jss", { articles: catalog })
		expect(findArticleField(wrapper).props("items")).toEqual(catalog)
	})

	it("текст элемента — «артикул — название», поиск идёт по обеим частям", async () => {
		const wrapper = await mountDialog("Jss", { articles: catalog })
		const itemText = findArticleField(wrapper).props("itemText")
		expect(typeof itemText).toBe("function")
		expect(itemText(catalog[0])).toBe("ART-1 — Модель один")
		expect(itemText(catalog[1])).toBe("ART-2")
	})

	it("показывает загрузку и подходящий текст при пустом списке", async () => {
		const wrapper = await mountDialog("Jss", { articlesLoading: true })
		let field = findArticleField(wrapper)
		expect(field.props("loading")).toBe(true)
		expect(field.props("noDataText")).toBe("Загрузка справочника...")

		await wrapper.setProps({ articlesLoading: false })
		field = findArticleField(wrapper)
		expect(field.props("loading")).toBe(false)
		expect(field.props("noDataText")).toBe("Справочник пуст")
	})

	it("при выборе артикула подставляет модель, при очистке сбрасывает её", async () => {
		const wrapper = await mountDialog("Jss", { articles: catalog })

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
		const wrapper = await mountDialog("Bor", {
			articles: catalog,
			articlesLoading: true,
		})
		const field = findArticleField(wrapper)
		expect(field.props("itemText")).toBe("materialoldid")
		expect(field.props("noDataText")).toBe("Введите артикль")
		expect(field.props("loading")).toBe(false)
	})

	it("выбор артикула не трогает модель — её задаёт родитель по результату поиска", async () => {
		const wrapper = await mountDialog("Bor", {
			articles: catalog,
			model: "Из поиска",
		})
		wrapper.vm.onArticleChange("ART-1")
		expect(wrapper.vm.localModel).toBe("Из поиска")
	})
})

describe("DialogAddJournalNP: порядок полей", () => {
	it.each(["Bor", "Jss"])(
		"на %s «Артикль» стоит выше «Модели», которая подставляется автоматически",
		async (location) => {
			const wrapper = await mountDialog(location)
			const text = wrapper.text()
			expect(text.indexOf("Артикль:")).toBeGreaterThan(-1)
			expect(text.indexOf("Модель:")).toBeGreaterThan(text.indexOf("Артикль:"))
		}
	)
})
