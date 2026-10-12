import { createLocalVue, shallowMount } from "@vue/test-utils"
import AdministrationModelsArticles from "@/views/Andon/AdministrationModelsArticles.vue"
import { httpServer } from "@/api/httpClient"

jest.mock("@/api/httpClient", () => ({
	httpServer: {
		post: jest.fn().mockResolvedValue({ data: { list: [] } }),
	},
}))

const localVue = createLocalVue()

function mountComponent() {
	return shallowMount(AdministrationModelsArticles, {
		localVue,
		mocks: { $toast: { success: jest.fn(), error: jest.fn() } },
		stubs: {
			PageHeader: { template: "<div><slot name='actions' /></div>" },
			AddButton: { template: "<button />" },
			BaseDialog: {
				props: ["value"],
				template:
					"<div v-if='value'><slot name='header' /><slot /><slot name='footer' /></div>",
			},
		},
	})
}

describe("AdministrationModelsArticles", () => {
	test("таблица содержит столбец стандартной тары (шт в таре) и не содержит нестандартной", () => {
		const wrapper = mountComponent()
		const headers = wrapper.vm.locationHeadersTable

		expect(headers).toContainEqual({
			text: "Стандартная тара, шт",
			value: "standard_tare_qty",
		})
		expect(headers.map(h => h.text).join()).not.toMatch(/Нестандартная/)
	})

	test("кнопка добавления не зависит от количества тары", async () => {
		const wrapper = mountComponent()

		await wrapper.setData({
			newItem: {
				model: "Модель",
				article: "Артикул",
				defectRate: "3",
				productionRate: "3",
				typeArticle: "Серия",
				tareQty: "",
			},
		})

		expect(wrapper.vm.isAddFormInvalid).toBe(false)
	})

	const filledItem = tareQty => ({
		model: "Модель",
		article: "Артикул",
		defectRate: "3",
		productionRate: "3",
		typeArticle: "Серия",
		tareQty,
	})

	test("неверное количество стандартной тары блокирует добавление", async () => {
		const wrapper = mountComponent()

		for (const bad of ["0", "-5", "1.5"]) {
			await wrapper.setData({ newItem: filledItem(bad) })
			expect(wrapper.vm.isAddFormInvalid).toBe(true)
		}
		await wrapper.setData({ newItem: filledItem("40") })
		expect(wrapper.vm.isAddFormInvalid).toBe(false)
	})

	test("добавление отправляет standard_tare_qty числом, пусто — null", async () => {
		const wrapper = mountComponent()
		httpServer.post.mockClear()

		await wrapper.setData({ newItem: filledItem("40") })
		await wrapper.vm.addItem()
		await wrapper.setData({ newItem: filledItem("") })
		await wrapper.vm.addItem()

		const createCalls = httpServer.post.mock.calls.filter(
			([url]) => url === "/sap_ep6/CreateArticleModel"
		)
		expect(createCalls.map(([, payload]) => payload.standard_tare_qty)).toEqual([
			40,
			null,
		])
	})

	test("редактирование подставляет количество из строки и отправляет его", async () => {
		const wrapper = mountComponent()
		httpServer.post.mockClear()

		wrapper.vm.openEditDialog({
			materialname: "Модель",
			materialoldid: "Артикул",
			acceptable_marriage: "3",
			production_rate: "3",
			type_article: "Серия",
			standard_tare_qty: 24,
		})
		expect(wrapper.vm.editedItem.tareQty).toBe("24")

		await wrapper.vm.saveChanges()

		const [, payload] = httpServer.post.mock.calls.find(
			([url]) => url === "/sap_ep6/UpdateArticleModel"
		)
		expect(payload.standard_tare_qty).toBe(24)
	})
})
