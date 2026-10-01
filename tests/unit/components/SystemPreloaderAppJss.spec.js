import { createLocalVue, shallowMount } from "@vue/test-utils"

// на Jss вместо обычного лоадера показывается фирменный JssGlobalLoader
jest.mock("@/config/appEnv", () => ({ BASE_LOCATION: "Jss" }))

import SystemPreloaderApp from "@/components/common/SystemPreloaderApp.vue"
import JssGlobalLoader from "@/components/LoaderGromalJss/JssGlobalLoader.vue"
import { getNextOverlayZIndex } from "@/utils/overlayZIndex"

const localVue = createLocalVue()

describe("SystemPreloaderApp на локации Jss", () => {
	it("ничего не показывает, пока isLoading = false", () => {
		const wrapper = shallowMount(SystemPreloaderApp, {
			localVue,
			propsData: { isLoading: false },
		})
		expect(wrapper.findComponent(JssGlobalLoader).exists()).toBe(false)
		expect(wrapper.find(".industrial-preloader").exists()).toBe(false)
	})

	it("при загрузке показывает JssGlobalLoader с текстом и поверх открытого диалога", async () => {
		const dialogZIndex = getNextOverlayZIndex()
		const wrapper = shallowMount(SystemPreloaderApp, {
			localVue,
			propsData: { isLoading: false, title: "Открытие смены", subtitle: "Создание..." },
		})

		await wrapper.setProps({ isLoading: true })

		const loader = wrapper.findComponent(JssGlobalLoader)
		expect(loader.exists()).toBe(true)
		expect(loader.props("title")).toBe("Открытие смены")
		expect(loader.props("subtitle")).toBe("Создание...")
		expect(Number(loader.element.style.zIndex)).toBeGreaterThan(dialogZIndex)
		expect(wrapper.find(".industrial-preloader").exists()).toBe(false)
	})
})
