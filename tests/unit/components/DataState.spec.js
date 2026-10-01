import { createLocalVue, shallowMount } from "@vue/test-utils"
import DataState from "@/components/general-ui/DataState.vue"
import EmptyState from "@/components/general-ui/EmptyState.vue"
import { UI_MESSAGES } from "@/constants/uiMessages"

const localVue = createLocalVue()

function mountState(propsData = {}) {
	return shallowMount(DataState, {
		localVue,
		propsData,
		slots: { default: '<div class="content">данные</div>' },
		stubs: { "v-progress-circular": true },
	})
}

describe("DataState", () => {
	it("по умолчанию показывает содержимое слота", () => {
		const wrapper = mountState()
		expect(wrapper.find(".content").exists()).toBe(true)
		expect(wrapper.findComponent(EmptyState).exists()).toBe(false)
	})

	it("загрузка: только текст загрузки, без содержимого и без «пусто»", () => {
		const wrapper = mountState({ loading: true, empty: true })
		expect(wrapper.text()).toContain(UI_MESSAGES.loading)
		expect(wrapper.find(".content").exists()).toBe(false)
		expect(wrapper.findComponent(EmptyState).exists()).toBe(false)
	})

	it("загрузка конкретной сущности: «Загрузка моделей...»", () => {
		const wrapper = mountState({ loading: true, subject: "моделей" })
		expect(wrapper.text()).toContain("Загрузка моделей...")
	})

	it("пусто: сообщение «пусто» и нет содержимого", () => {
		const wrapper = mountState({ empty: true })
		expect(wrapper.findComponent(EmptyState).props("message")).toBe(UI_MESSAGES.empty)
		expect(wrapper.find(".content").exists()).toBe(false)
	})

	it("пустой список: «Список пуст»", () => {
		const wrapper = mountState({ empty: true, list: true })
		expect(wrapper.findComponent(EmptyState).props("message")).toBe(UI_MESSAGES.emptyList)
	})

	it("пусто со своим текстом", () => {
		const wrapper = mountState({ empty: true, emptyText: "Модели отсутствуют" })
		expect(wrapper.findComponent(EmptyState).props("message")).toBe("Модели отсутствуют")
	})

	it("ошибка важнее «пусто»", () => {
		const wrapper = mountState({ error: true, empty: true })
		expect(wrapper.findComponent(EmptyState).props("message")).toBe(UI_MESSAGES.error)
	})

	it("загрузка важнее ошибки", () => {
		const wrapper = mountState({ loading: true, error: true })
		expect(wrapper.text()).toContain(UI_MESSAGES.loading)
		expect(wrapper.findComponent(EmptyState).exists()).toBe(false)
	})
})
