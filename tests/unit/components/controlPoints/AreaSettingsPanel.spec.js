import { createLocalVue, shallowMount } from "@vue/test-utils"
import AreaSettingsPanel from "@/components/controlPoints/AreaSettingsPanel.vue"
import Vuex from "vuex"
import { httpServer } from "@/api/httpClient"
import { fetchDayOpen, saveDayOpen } from "@/api/shift-schedule/shiftScheduleService"

jest.mock("@/api/httpClient", () => ({
	httpServer: { post: jest.fn() },
}))
jest.mock("@/api/shift-schedule/shiftScheduleService", () => ({
	fetchDayOpen: jest.fn(),
	saveDayOpen: jest.fn(),
}))

const localVue = createLocalVue()
localVue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))

function dayOpenData(over = {}) {
	return {
		area_id: 80,
		enabled: false,
		mode: "day_start",
		open_time: "00:01",
		lead_minutes: 60,
		locked: null,
		warnings: [],
		...over,
	}
}

function mountPanel(propsData = {}, { role = "администратор" } = {}) {
	const toast = { success: jest.fn(), error: jest.fn() }
	const store = new Vuex.Store({
		modules: { auth: { namespaced: true, getters: { role: () => role } } },
	})
	const wrapper = shallowMount(AreaSettingsPanel, {
		localVue,
		store,
		mocks: { $toast: toast },
		propsData: { areaId: 80, way: "1", flagSbs: false, ...propsData },
	})
	return { wrapper, toast }
}

describe("AreaSettingsPanel", () => {
	beforeEach(() => {
		jest.clearAllMocks()
		httpServer.post.mockResolvedValue({ data: {} })
		fetchDayOpen.mockResolvedValue(dayOpenData())
	})

	it("показывает текущие потоки и SBS участка", () => {
		const { wrapper } = mountPanel({ way: 18, flagSbs: true })

		expect(wrapper.vm.localWay).toBe("18")
		expect(wrapper.vm.localFlagSbs).toBe(true)
	})

	it("потоки сохраняются сразу при выборе, без кнопки; родитель перечитывает точки", async () => {
		const { wrapper, toast } = mountPanel()
		expect(wrapper.find('[data-test="area-settings-save-way"]').exists()).toBe(false)

		await wrapper.vm.changeWay("2")

		expect(httpServer.post).toHaveBeenCalledWith("/andon/set_logical_way", { id_area: 80, way: "2" })
		expect(wrapper.vm.localWay).toBe("2")
		expect(wrapper.emitted("saved")).toHaveLength(1)
		expect(toast.success).toHaveBeenCalledWith("Количество потоков изменено")
	})

	it("выбор того же значения ничего не отправляет", async () => {
		const { wrapper } = mountPanel({ way: "2" })

		await wrapper.vm.changeWay("2")
		await wrapper.vm.changeWay(null)

		expect(httpServer.post).not.toHaveBeenCalled()
	})

	it("ошибка сохранения потоков: поле откатывается, сообщение, родителю ничего не уходит", async () => {
		httpServer.post.mockRejectedValue(new Error("fail"))
		const { wrapper, toast } = mountPanel()

		await wrapper.vm.changeWay("2")

		expect(wrapper.vm.localWay).toBe("1")
		expect(toast.error).toHaveBeenCalledWith("Ошибка изменения количества потоков")
		expect(wrapper.emitted("saved")).toBeUndefined()
		expect(wrapper.vm.savingWay).toBe(false)
	})

	it("SBS сохраняется сразу при переключении", async () => {
		const { wrapper } = mountPanel()

		await wrapper.vm.toggleSbs(true)

		expect(httpServer.post).toHaveBeenCalledWith("/andon/set_sbs_flag", { id_area: 80, flag_sbs: true })
		expect(wrapper.vm.localFlagSbs).toBe(true)
		expect(wrapper.emitted("saved")).toHaveLength(1)
	})

	it("ошибка сохранения SBS: переключатель откатывается", async () => {
		httpServer.post.mockRejectedValue(new Error("fail"))
		const { wrapper, toast } = mountPanel({ flagSbs: true })

		await wrapper.vm.toggleSbs(false)

		expect(wrapper.vm.localFlagSbs).toBe(true)
		expect(toast.error).toHaveBeenCalledWith("Не удалось изменить наличие SBS")
		expect(wrapper.vm.savingSbs).toBe(false)
	})

	it("родитель прислал новые значения - панель обновляется", async () => {
		const { wrapper } = mountPanel()
		await wrapper.setProps({ way: "2", flagSbs: true })

		expect(wrapper.vm.localWay).toBe("2")
		expect(wrapper.vm.localFlagSbs).toBe(true)
	})

	it("участок без заданных потоков: поле пустое, первый выбор сохраняется", async () => {
		const { wrapper } = mountPanel({ way: null })
		expect(wrapper.vm.localWay).toBe(null)

		await wrapper.vm.changeWay("18")
		expect(httpServer.post).toHaveBeenCalledWith("/andon/set_logical_way", { id_area: 80, way: "18" })
	})

	describe("время смены", () => {
		const URL = "/andon/update_shift_working_hours"

		it("показывает сохранённое время; не задано - пустое поле", () => {
			expect(mountPanel({ shiftWorkingHours: 480 }).wrapper.vm.localShiftHours).toBe("480")
			expect(mountPanel({ shiftWorkingHours: null }).wrapper.vm.localShiftHours).toBe("")
		})

		it("сохраняется по Enter / выходу из поля, если значение изменилось", async () => {
			const { wrapper, toast } = mountPanel({ shiftWorkingHours: 480 })
			await wrapper.setData({ localShiftHours: "720" })

			await wrapper.vm.commitShiftHours()

			expect(httpServer.post).toHaveBeenCalledWith(URL, { id_area: 80, shift_working_hours: "720" })
			expect(wrapper.emitted("saved")).toHaveLength(1)
			expect(toast.success).toHaveBeenCalledWith("Время смены сохранено")
		})

		it("значение не изменилось - запроса нет", async () => {
			const { wrapper } = mountPanel({ shiftWorkingHours: 480 })

			await wrapper.vm.commitShiftHours()

			expect(httpServer.post).not.toHaveBeenCalled()
		})

		it("очистка поля удаляет время смены", async () => {
			const { wrapper, toast } = mountPanel({ shiftWorkingHours: 480 })

			await wrapper.vm.clearShiftHours()

			expect(httpServer.post).toHaveBeenCalledWith(URL, { id_area: 80, shift_working_hours: "" })
			expect(toast.success).toHaveBeenCalledWith("Время смены удалено")
		})

		it("не число, ноль или отрицательное - не отправляется, поле возвращается", async () => {
			for (const bad of ["abc", "0", "-5", "12.5"]) {
				const { wrapper, toast } = mountPanel({ shiftWorkingHours: 480 })
				await wrapper.setData({ localShiftHours: bad })

				await wrapper.vm.commitShiftHours()

				expect(httpServer.post).not.toHaveBeenCalled()
				expect(wrapper.vm.localShiftHours).toBe("480")
				expect(toast.error).toHaveBeenCalled()
			}
		})

		it("ошибка сервера: поле возвращается к сохранённому значению", async () => {
			httpServer.post.mockRejectedValue(new Error("fail"))
			const { wrapper, toast } = mountPanel({ shiftWorkingHours: 480 })
			await wrapper.setData({ localShiftHours: "720" })

			await wrapper.vm.commitShiftHours()

			expect(wrapper.vm.localShiftHours).toBe("480")
			expect(toast.error).toHaveBeenCalledWith("Ошибка сохранения времени смены")
			expect(wrapper.emitted("saved")).toBeUndefined()
		})
	})

	describe("открытие смен в начале дня", () => {
		const SWITCH = '[data-test="area-settings-day-open"]'
		const TIME = '[data-test="area-settings-day-open-time"]'

		const LEAD = '[data-test="area-settings-day-open-lead"]'

		it("загружает настройку участка: выключено, режим 'в начале дня', 00:01, 60 мин", async () => {
			const { wrapper } = mountPanel()
			await flushPromises()

			expect(fetchDayOpen).toHaveBeenCalledWith(80)
			expect(wrapper.vm.dayOpen.enabled).toBe(false)
			expect(wrapper.vm.dayOpen.mode).toBe("day_start")
			expect(wrapper.vm.localOpenTime).toBe("00:01")
			expect(wrapper.vm.localLeadMinutes).toBe("60")
			expect(wrapper.find(SWITCH).attributes("disabled")).toBeFalsy()
			// поле времени видно, поле минут - нет
			expect(wrapper.find(TIME).exists()).toBe(true)
			expect(wrapper.find(LEAD).exists()).toBe(false)
		})

		it("режим 'за N минут': видно поле минут, времени - нет", async () => {
			fetchDayOpen.mockResolvedValue(dayOpenData({ mode: "before_start", lead_minutes: 90 }))
			const { wrapper } = mountPanel()
			await flushPromises()

			expect(wrapper.find(LEAD).exists()).toBe(true)
			expect(wrapper.find(TIME).exists()).toBe(false)
			expect(wrapper.vm.localLeadMinutes).toBe("90")
		})

		it("смена режима сохраняется сразу; тот же режим - без запроса", async () => {
			saveDayOpen.mockResolvedValue(dayOpenData({ mode: "before_start" }))
			const { wrapper, toast } = mountPanel()
			await flushPromises()

			await wrapper.vm.changeMode("day_start")
			expect(saveDayOpen).not.toHaveBeenCalled()

			await wrapper.vm.changeMode("before_start")

			expect(saveDayOpen).toHaveBeenCalledWith(80, { mode: "before_start" })
			expect(wrapper.vm.dayOpen.mode).toBe("before_start")
			expect(toast.success).toHaveBeenCalledWith("Режим открытия смен сохранён")
		})

		it("ошибка смены режима: режим откатывается", async () => {
			saveDayOpen.mockRejectedValue(new Error("fail"))
			const { wrapper, toast } = mountPanel()
			await flushPromises()

			await wrapper.vm.changeMode("before_start")

			expect(wrapper.vm.dayOpen.mode).toBe("day_start")
			expect(toast.error).toHaveBeenCalled()
		})

		it("интервал сохраняется числом по Enter / выходу из поля; мусор возвращается", async () => {
			saveDayOpen.mockResolvedValue(dayOpenData({ mode: "before_start", lead_minutes: 90 }))
			const { wrapper, toast } = mountPanel()
			await flushPromises()

			for (const bad of ["60", "", "0", "-5", "12.5", "abc"]) {
				await wrapper.setData({ localLeadMinutes: bad })
				await wrapper.vm.commitLeadMinutes()
				expect(wrapper.vm.localLeadMinutes).toBe("60")
			}
			expect(saveDayOpen).not.toHaveBeenCalled()

			await wrapper.setData({ localLeadMinutes: "90" })
			await wrapper.vm.commitLeadMinutes()

			expect(saveDayOpen).toHaveBeenCalledWith(80, { lead_minutes: 90 })
			expect(wrapper.vm.dayOpen.lead_minutes).toBe(90)
			expect(toast.success).toHaveBeenCalledWith("Интервал открытия смен сохранён")
		})

		it("переключение сохраняется сразу", async () => {
			saveDayOpen.mockResolvedValue(dayOpenData({ enabled: true }))
			const { wrapper, toast } = mountPanel()
			await flushPromises()

			await wrapper.vm.toggleDayOpen(true)

			expect(saveDayOpen).toHaveBeenCalledWith(80, { enabled: true })
			expect(wrapper.vm.dayOpen.enabled).toBe(true)
			expect(wrapper.vm.savingDayOpen).toBe(false)
			expect(toast.success).toHaveBeenCalledWith("Смены дня будут открываться заранее")
		})

		it("время сохраняется по Enter / выходу из поля, если изменилось", async () => {
			saveDayOpen.mockResolvedValue(dayOpenData({ open_time: "06:15" }))
			const { wrapper, toast } = mountPanel()
			await flushPromises()

			await wrapper.vm.commitOpenTime()
			expect(saveDayOpen).not.toHaveBeenCalled()

			await wrapper.setData({ localOpenTime: "06:15" })
			await wrapper.vm.commitOpenTime()

			expect(saveDayOpen).toHaveBeenCalledWith(80, { open_time: "06:15" })
			expect(wrapper.vm.dayOpen.open_time).toBe("06:15")
			expect(toast.success).toHaveBeenCalledWith("Время открытия смен сохранено")
		})

		it("пустое поле времени возвращается к сохранённому без запроса", async () => {
			const { wrapper } = mountPanel()
			await flushPromises()
			await wrapper.setData({ localOpenTime: "" })

			await wrapper.vm.commitOpenTime()

			expect(saveDayOpen).not.toHaveBeenCalled()
			expect(wrapper.vm.localOpenTime).toBe("00:01")
		})

		it("locked: переключатель недоступен, причина показана, время менять можно", async () => {
			const locked = 'Участок связан с Pi.one - сначала выключите связку во вкладке "Сторонние системы"'
			fetchDayOpen.mockResolvedValue(dayOpenData({ enabled: true, locked }))
			const { wrapper } = mountPanel()
			await flushPromises()

			expect(wrapper.find(SWITCH).attributes("disabled")).toBeTruthy()
			expect(wrapper.find(TIME).attributes("disabled")).toBeFalsy()
			expect(wrapper.find('[data-test="area-settings-day-open-note"]').text()).toBe(locked)

			await wrapper.vm.toggleDayOpen(false)
			expect(saveDayOpen).not.toHaveBeenCalled()
		})

		it("ошибка сохранения: переключатель откатывается, сообщение сервера", async () => {
			saveDayOpen.mockRejectedValue(
				Object.assign(new Error("fail"), {
					response: { status: 409, data: { message: "На многопоточном участке смены заранее не открываются" } },
				})
			)
			const { wrapper, toast } = mountPanel()
			await flushPromises()

			await wrapper.vm.toggleDayOpen(true)

			expect(wrapper.vm.dayOpen.enabled).toBe(false)
			expect(toast.error).toHaveBeenCalledWith("На многопоточном участке смены заранее не открываются")
		})

		it("предупреждение про график видно только при включённой настройке", async () => {
			const warnings = ["Участку не назначен график смен - смены открываться не будут"]
			fetchDayOpen.mockResolvedValue(dayOpenData({ warnings }))
			const off = mountPanel()
			await flushPromises()
			expect(off.wrapper.find('[data-test="area-settings-day-open-warning"]').exists()).toBe(false)

			fetchDayOpen.mockResolvedValue(dayOpenData({ enabled: true, warnings }))
			const on = mountPanel()
			await flushPromises()
			expect(on.wrapper.find('[data-test="area-settings-day-open-warning"]').text()).toContain("не назначен график")
		})

		it("не администратор: всё недоступно, сохранение не вызывается", async () => {
			const { wrapper } = mountPanel({}, { role: "мастер" })
			await flushPromises()

			expect(wrapper.find(SWITCH).attributes("disabled")).toBeTruthy()
			expect(wrapper.find(TIME).attributes("disabled")).toBeTruthy()
			expect(wrapper.text()).toContain("Менять может только администратор")

			await wrapper.vm.toggleDayOpen(true)
			await wrapper.setData({ localOpenTime: "06:15" })
			await wrapper.vm.commitOpenTime()
			expect(saveDayOpen).not.toHaveBeenCalled()
		})

		it("ошибка загрузки: сообщение и повтор", async () => {
			fetchDayOpen.mockRejectedValue(new Error("network"))
			const { wrapper } = mountPanel()
			await flushPromises()
			expect(wrapper.text()).toContain("Не удалось получить настройку открытия смен")

			fetchDayOpen.mockResolvedValue(dayOpenData({ enabled: true }))
			await wrapper.vm.loadDayOpen()
			expect(wrapper.vm.dayOpenError).toBe(false)
			expect(wrapper.vm.dayOpen.enabled).toBe(true)
		})
	})
})
