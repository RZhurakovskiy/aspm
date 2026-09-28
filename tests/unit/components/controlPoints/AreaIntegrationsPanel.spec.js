import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"
import AreaIntegrationsPanel from "@/components/controlPoints/AreaIntegrationsPanel.vue"
import {
	fetchAreaSystems,
	saveAreaSystem,
	saveAreaSystemSettings,
} from "@/api/area-integrations/areaIntegrationsService"

jest.mock("@/api/area-integrations/areaIntegrationsService", () => ({
	fetchAreaSystems: jest.fn(),
	saveAreaSystem: jest.fn(),
	saveAreaSystemSettings: jest.fn(),
}))

const localVue = createLocalVue()
localVue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))

function serverSystems(over = {}) {
	return [
		{
			code: "pi_one",
			title: "Pi.one",
			enabled: false,
			locked: null,
			settings: { downtime_trigger_seconds: 300 },
			...(over.pi_one || {}),
		},
		{ code: "erp", title: "ERP", enabled: false, locked: null, settings: {}, ...(over.erp || {}) },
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
		expect(wrapper.text()).toContain("может менять только администратор")
		expect(wrapper.find('[data-test="area-system-pi_one"]').attributes("disabled")).toBeTruthy()

		await wrapper.vm.toggle(wrapper.vm.systems[0], true)
		expect(saveAreaSystem).not.toHaveBeenCalled()
	})

	it("первым блоком идёт связка с техобслуживанием, ей передаются участок и structure", async () => {
		const structure = { production_id: 1, prod_line_id: 10, id_area: 100 }
		const { wrapper } = await mountPanel()
		await wrapper.setProps({ structure })

		const block = wrapper.findComponent({ name: "MaintenanceLinkBlock" })
		expect(block.exists()).toBe(true)
		expect(block.props("areaId")).toBe(80)
		expect(block.props("structure")).toEqual(structure)

		block.vm.$emit("saved")
		expect(wrapper.emitted("maintenanceSaved")).toHaveLength(1)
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

	describe("связку нельзя включить (locked)", () => {
		const LOCKED = 'Сначала включите открытие смен в начале дня во вкладке "Настройки"'

		it("переключатель недоступен, причина показана, сохранение не вызывается", async () => {
			const { wrapper } = await mountPanel({
				systems: serverSystems({ pi_one: { locked: LOCKED } }),
			})

			expect(wrapper.find('[data-test="area-system-pi_one"]').attributes("disabled")).toBeTruthy()
			expect(wrapper.find('[data-test="area-system-locked-pi_one"]').text()).toBe(LOCKED)
			expect(wrapper.find('[data-test="area-system-erp"]').attributes("disabled")).toBeFalsy()
			expect(wrapper.find('[data-test="area-system-locked-erp"]').exists()).toBe(false)

			await wrapper.vm.toggle(wrapper.vm.systems[0], true)
			expect(saveAreaSystem).not.toHaveBeenCalled()
		})

		it("сервер отказал (409) - переключатель откатывается, сообщение сервера", async () => {
			saveAreaSystem.mockRejectedValue(httpError(409, { message: LOCKED }))
			const { wrapper, toast } = await mountPanel()

			await wrapper.vm.toggle(wrapper.vm.systems[0], true)

			expect(wrapper.vm.systems[0].enabled).toBe(false)
			expect(toast.error).toHaveBeenCalledWith(LOCKED)
		})
	})

	describe("Pi.one: таймаут простоя", () => {
		const FIELD = '[data-test="area-system-timeout-pi_one"]'

		it("поле есть только у системы с такой настройкой и показывает сохранённое", async () => {
			const { wrapper } = await mountPanel({
				systems: serverSystems({ pi_one: { settings: { downtime_trigger_seconds: 120 } } }),
			})

			expect(wrapper.find(FIELD).exists()).toBe(true)
			expect(wrapper.find('[data-test="area-system-timeout-erp"]').exists()).toBe(false)
			expect(wrapper.vm.timeoutDrafts).toEqual({ pi_one: "120" })
		})

		it("сохраняется числом по Enter / выходу из поля, если изменился", async () => {
			saveAreaSystemSettings.mockResolvedValue(
				serverSystems({ pi_one: { settings: { downtime_trigger_seconds: 120 } } })
			)
			const { wrapper, toast } = await mountPanel()
			wrapper.vm.timeoutDrafts.pi_one = "120"

			await wrapper.vm.commitTimeout(wrapper.vm.systems[0])

			expect(saveAreaSystemSettings).toHaveBeenCalledWith(80, "pi_one", {
				downtime_trigger_seconds: 120,
			})
			expect(wrapper.vm.systems[0].settings.downtime_trigger_seconds).toBe(120)
			expect(wrapper.vm.savingSettingsCode).toBe(null)
			expect(toast.success).toHaveBeenCalledWith("Таймаут простоя сохранён")
		})

		it("не изменился, пусто, ноль, дробь - запроса нет, поле показывает сохранённое", async () => {
			const { wrapper } = await mountPanel()

			for (const bad of ["300", "", "0", "-5", "12.5", "abc"]) {
				wrapper.vm.timeoutDrafts.pi_one = bad
				await wrapper.vm.commitTimeout(wrapper.vm.systems[0])
				expect(wrapper.vm.timeoutDrafts.pi_one).toBe("300")
			}
			expect(saveAreaSystemSettings).not.toHaveBeenCalled()
		})

		it("ошибка сохранения: поле возвращается, показывается сообщение сервера", async () => {
			saveAreaSystemSettings.mockRejectedValue(
				httpError(400, { message: "Таймаут простоя - целое число секунд от 1 до 86400" })
			)
			const { wrapper, toast } = await mountPanel()
			wrapper.vm.timeoutDrafts.pi_one = "999999"

			await wrapper.vm.commitTimeout(wrapper.vm.systems[0])

			expect(wrapper.vm.timeoutDrafts.pi_one).toBe("300")
			expect(wrapper.vm.savingSettingsCode).toBe(null)
			expect(toast.error).toHaveBeenCalledWith("Таймаут простоя - целое число секунд от 1 до 86400")
		})

		it("не администратор: поле недоступно, сохранение не вызывается", async () => {
			const { wrapper } = await mountPanel({ role: "мастер" })
			wrapper.vm.timeoutDrafts.pi_one = "120"

			await wrapper.vm.commitTimeout(wrapper.vm.systems[0])

			expect(wrapper.find(FIELD).attributes("disabled")).toBeTruthy()
			expect(saveAreaSystemSettings).not.toHaveBeenCalled()
		})

		it("таймаут можно менять и при заблокированной связке", async () => {
			const { wrapper } = await mountPanel({
				systems: serverSystems({ pi_one: { locked: "Сначала включите открытие смен" } }),
			})
			expect(wrapper.find(FIELD).attributes("disabled")).toBeFalsy()
		})
	})

	it("смена участка перезагружает системы", async () => {
		const { wrapper } = await mountPanel()
		await wrapper.setProps({ areaId: 135 })
		await flushPromises()

		expect(fetchAreaSystems).toHaveBeenLastCalledWith(135)
	})
})
