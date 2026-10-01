import { createLocalVue, shallowMount } from "@vue/test-utils"

// локация, на которой обычный лоадер отрисовывается (на Jss он скрыт)
jest.mock("@/config/appEnv", () => ({ BASE_LOCATION: "Kaluga" }))

import SystemPreloaderApp from "@/components/common/SystemPreloaderApp.vue"
import { getNextOverlayZIndex } from "@/utils/overlayZIndex"

const localVue = createLocalVue()

function mountPreloader(propsData = {}) {
	return shallowMount(SystemPreloaderApp, { localVue, propsData })
}

describe("SystemPreloaderApp: z-index относительно диалогов", () => {
	it("не показывается, пока isLoading = false", () => {
		const wrapper = mountPreloader({ isLoading: false })
		expect(wrapper.find(".industrial-preloader").exists()).toBe(false)
	})

	it("при показе выше диалога, открытого до него", async () => {
		const dialogZIndex = getNextOverlayZIndex()
		const wrapper = mountPreloader({ isLoading: false })

		await wrapper.setProps({ isLoading: true })

		const zIndex = Number(wrapper.find(".industrial-preloader").element.style.zIndex)
		expect(zIndex).toBeGreaterThan(dialogZIndex)
	})

	it("при каждом новом показе получает z-index выше предыдущего оверлея", async () => {
		const wrapper = mountPreloader({ isLoading: true })
		const first = Number(wrapper.find(".industrial-preloader").element.style.zIndex)

		await wrapper.setProps({ isLoading: false })
		const dialogZIndex = getNextOverlayZIndex()
		await wrapper.setProps({ isLoading: true })

		const second = Number(wrapper.find(".industrial-preloader").element.style.zIndex)
		expect(second).toBeGreaterThan(dialogZIndex)
		expect(second).toBeGreaterThan(first)
	})
})
