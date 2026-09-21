import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"
import AreaIntegrationsPanel from "@/components/controlPoints/AreaIntegrationsPanel.vue"
import {
	fetchAreaSystems,
	saveAreaSystem,
} from "@/api/area-integrations/areaIntegrationsService"

jest.mock("@/api/area-integrations/areaIntegrationsService", () => ({
	fetchAreaSystems: jest.fn(),
	saveAreaSystem: jest.fn(),
}))

const localVue = createLocalVue()
localVue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))

function serverSystems(over = {}) {
	return [
		{ code: "pi_one", title: "Pi.one", enabled: false, ...(over.pi_one || {}) },
		{ code: "erp", title: "ERP", enabled: false, ...(over.erp || {}) },
	]
}

function httpError(status, data) {
	return Object.assign(new Error("request failed"), { response: { status, data } })
}

async function mountPanel({ systems = serverSystems(), role = "администратор" } = {}) {
	if (systems instanceof Error) {
		fetchAreaSystems.mockRejectedValue(systems)
	} else {
		fetchAreaSystems.mockResolvedValue(systems)
	}
	const toast = { success: jest.fn(), error: jest.fn() }
	const store = new Vuex.Store({
		modules: { auth: { namespaced: true, getters: { role: () => role } } },
	})
	const wrapper = shallowMount(AreaIntegrationsPanel, {
		localVue,
		store,
		mocks: { $toast: toast },
		propsData: { areaId: 80 },
	})
	await flushPromises()
	return { wrapper, toast }
}

describe("AreaIntegrationsPanel", () => {
	beforeEach(() => {
		jest.clearAllMocks()
	})

	it("рисует раздел на каждую систему из ответа сервера", async () => {
		const { wrapper } = await mountPanel()

		expect(fetchAreaSystems).toHaveBeenCalledWith(80)
		expect(wrapper.vm.systems.map(system => system.title)).toEqual(["Pi.one", "ERP"])
		expect(wrapper.find('[data-test="area-system-pi_one"]').exists()).toBe(true)
		expect(wrapper.find('[data-test="area-system-erp"]').exists()).toBe(true)
		expect(wrapper.text()).toContain("Pi.one")
		expect(wrapper.text()).toContain("ERP")
	})

	it("переключение сразу сохраняет одну систему и берёт список из ответа", async () => {
		saveAreaSystem.mockResolvedValue(serverSystems({ pi_one: { enabled: true } }))
		const { wrapper, toast } = await mountPanel()

		await wrapper.vm.toggle(wrapper.vm.systems[0], true)

		expect(saveAreaSystem).toHaveBeenCalledWith(80, "pi_one", true)
		expect(wrapper.vm.systems[0].enabled).toBe(true)
		expect(wrapper.vm.systems[1].enabled).toBe(false)
		expect(wrapper.vm.savingCode).toBe(null)
		expect(toast.success).toHaveBeenCalledWith("Участок связан с Pi.one")
	})

	it("выключение - своё сообщение", async () => {
		saveAreaSystem.mockResolvedValue(serverSystems())
		const { wrapper, toast } = await mountPanel({ systems: serverSystems({ erp: { enabled: true } }) })

		await wrapper.vm.toggle(wrapper.vm.systems[1], false)

		expect(saveAreaSystem).toHaveBeenCalledWith(80, "erp", false)
		expect(toast.success).toHaveBeenCalledWith("Связка участка с ERP выключена")
	})

	it("ошибка сохранения: переключатель откатывается, показывается сообщение сервера", async () => {
		saveAreaSystem.mockRejectedValue(httpError(409, { message: "Связки участка уже меняют, обновите страницу" }))
		const { wrapper, toast } = await mountPanel()

		await wrapper.vm.toggle(wrapper.vm.systems[0], true)

		expect(wrapper.vm.systems[0].enabled).toBe(false)
		expect(wrapper.vm.savingCode).toBe(null)
		expect(toast.error).toHaveBeenCalledWith("Связки участка уже меняют, обновите страницу")
	})

	it("не администратор: переключатели недоступны, сохранение не вызывается", async () => {
		const { wrapper } = await mountPanel({ role: "мастер" })

		expect(wrapper.vm.canEdit).toBe(false)
		expect(wrapper.text()).toContain("Менять связки может только администратор")
		expect(wrapper.find('[data-test="area-system-pi_one"]').attributes("disabled")).toBeTruthy()

		await wrapper.vm.toggle(wrapper.vm.systems[0], true)
		expect(saveAreaSystem).not.toHaveBeenCalled()
	})

	it("ошибка загрузки: сообщение и повтор", async () => {
		const { wrapper } = await mountPanel({ systems: new Error("network") })

		expect(wrapper.vm.loadError).toBe(true)
		expect(wrapper.text()).toContain("Не удалось получить связки участка")

		fetchAreaSystems.mockResolvedValue(serverSystems())
		await wrapper.vm.load()
		expect(wrapper.vm.loadError).toBe(false)
		expect(wrapper.vm.systems).toHaveLength(2)
	})

	it("смена участка перезагружает системы", async () => {
		const { wrapper } = await mountPanel()
		await wrapper.setProps({ areaId: 135 })
		await flushPromises()

		expect(fetchAreaSystems).toHaveBeenLastCalledWith(135)
	})
})
