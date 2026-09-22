import { createLocalVue, shallowMount } from "@vue/test-utils"
import AdministrationModelsArticles from "@/views/Andon/AdministrationModelsArticles.vue"

jest.mock("@/api/httpClient", () => ({
	httpServer: {
		post: jest.fn().mockResolvedValue({ data: { list: [] } }),
	},
}))

const localVue = createLocalVue()

function mountComponent() {
	return shallowMount(AdministrationModelsArticles, {
		localVue,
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
	test("таблица содержит столбец стандартной тары и не содержит нестандартной", () => {
		const wrapper = mountComponent()
		const headerTexts = wrapper.vm.locationHeadersTable.map(h => h.text)

		expect(headerTexts).toContain("Стандартная тара")
		expect(headerTexts).not.toContain("Нестандартная тара")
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
})
