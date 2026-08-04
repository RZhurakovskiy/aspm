import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"
import ChoosenLayout from "@/views/Andon/ChoosenLayout.vue"

const localVue = createLocalVue()
localVue.use(Vuex)

function createStore() {
	return new Vuex.Store({
		modules: {
			auth: {
				namespaced: true,
				getters: {
					fullname: () => "Тестовый погрузчик",
				},
			},
		},
	})
}

function mountComponent() {
	const getLayoutImageSpy = jest
		.spyOn(ChoosenLayout.methods, "getLayoutImage")
		.mockImplementation(() => {})
	const getButtonsListSpy = jest
		.spyOn(ChoosenLayout.methods, "getButtonsListByProduction")
		.mockImplementation(() => {})

	const wrapper = shallowMount(ChoosenLayout, {
		localVue,
		store: createStore(),
		mocks: {
			$route: { name: "ChoosenLayout", params: { id: 1 } },
			$router: { go: jest.fn() },
		},
	})

	return {
		wrapper,
		restore() {
			getLayoutImageSpy.mockRestore()
			getButtonsListSpy.mockRestore()
		},
	}
}

describe("ChoosenLayout.vue", () => {
	test("normalizeForkliftResponse maps legacy pashamoget to qr_data", () => {
		const { wrapper, restore } = mountComponent()

		const normalized = wrapper.vm.normalizeForkliftResponse([
			{
				materialoldid: "1234",
				productionline: "LAASY03",
				materialname: "Material",
				pashamoget: "C100001LAASY03",
			},
		])

		expect(normalized.lines).toHaveLength(1)
		expect(normalized.lines[0].qr_data).toBe("C100001LAASY03")

		restore()
	})

	test("open_shcode shows barcode when qr_data exists", () => {
		const { wrapper, restore } = mountComponent()

		wrapper.vm.open_shcode("C100001LAASY03")

		expect(wrapper.vm.text_code).toBe("C100001LAASY03")
		expect(wrapper.vm.shcode).toBe(true)

		restore()
	})
})
