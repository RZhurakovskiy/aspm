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
	test("таблица содержит столбцы стандартной и нестандартной тары", () => {
		const wrapper = mountComponent()
		const headerTexts = wrapper.vm.locationHeadersTable.map(h => h.text)

		expect(headerTexts).toContain("Стандартная тара")
		expect(headerTexts).toContain("Нестандартная тара")
	})

	test("кнопка добавления недоступна без количества нестандартной тары", async () => {
		const wrapper = mountComponent()

		await wrapper.setData({
			newItem: {
				model: "Модель",
				article: "Артикул",
				defectRate: "3",
				productionRate: "3",
				typeArticle: "Серия",
				tareType: "non_standard",
				nonStandardTareQty: "",
			},
		})

		expect(wrapper.vm.isAddFormInvalid).toBe(true)

		await wrapper.setData({
			newItem: {
				...wrapper.vm.newItem,
				nonStandardTareQty: "10",
			},
		})

		expect(wrapper.vm.isAddFormInvalid).toBe(false)
	})

	test("в таблице нестандартная тара показывает количество", () => {
		const wrapper = mountComponent()

		expect(wrapper.vm.formatNonStandardTare({})).toBe("—")
		expect(
			wrapper.vm.formatNonStandardTare({
				non_standard_tare: true,
				non_standard_tare_qty: 12,
			})
		).toBe(12)
	})

	test("нестандартная и стандартная тара не выбираются одновременно", () => {
		const wrapper = mountComponent()
		const formItem = {
			tareType: "non_standard",
			nonStandardTareQty: "8",
		}

		formItem.tareType = "standard"
		wrapper.vm.onTareTypeChange(formItem)

		expect(formItem.tareType).toBe("standard")
		expect(formItem.nonStandardTareQty).toBe("")
	})
})
