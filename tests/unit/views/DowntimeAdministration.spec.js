import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"
import DowntimeAdministration from "@/views/Andon/DowntimeAdministration.vue"
import {
	fetchDowntimes,
	fetchDutyList,
	createDowntime,
	updateDowntime,
	deleteDowntime,
} from "@/api/downtime-directory/downtimeDirectoryService"

jest.mock("@/api/downtime-directory/downtimeDirectoryService", () => ({
	fetchDowntimes: jest.fn(),
	fetchDutyList: jest.fn(),
	createDowntime: jest.fn(),
	updateDowntime: jest.fn(),
	deleteDowntime: jest.fn(),
}))

const localVue = createLocalVue()
localVue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))

function serverDowntime(over = {}) {
	return {
		id: 1,
		code: "DT-01",
		title: "Авария",
		classification_downtime: "Прочее",
		sound_delay_minutes: 5,
		melody: "Аудио 1",
		call_duty: true,
		id_duty_sip_external: 9,
		points: [
			{ problem_id: 3, point_id: 7, area_title: "BRL2", layout_title: "Цех 1", point_active: false },
		],
		...over,
	}
}

function httpError(status, data) {
	return Object.assign(new Error("request failed"), { response: { status, data } })
}

async function mountComponent({
	downtimes = [serverDowntime(), serverDowntime({ id: 2, title: "Нет материала", call_duty: false, points: [] })],
	role = "администратор",
	duties = [{ id: 9, comment: "Дежурный электрик" }],
} = {}) {
	fetchDowntimes.mockResolvedValue(downtimes)
	if (duties instanceof Error) {
		fetchDutyList.mockRejectedValue(duties)
	} else {
		fetchDutyList.mockResolvedValue(duties)
	}
	const toast = { success: jest.fn(), error: jest.fn() }
	const store = new Vuex.Store({
		modules: { auth: { namespaced: true, getters: { role: () => role } } },
	})

	const wrapper = shallowMount(DowntimeAdministration, {
		localVue,
		store,
		mocks: { $toast: toast },
	})
	await flushPromises()
	return { wrapper, toast }
}

describe("DowntimeAdministration", () => {
	beforeEach(() => {
		jest.clearAllMocks()
	})

	it("загружает справочник и список дежурных", async () => {
		const { wrapper } = await mountComponent()
		expect(fetchDowntimes).toHaveBeenCalledTimes(1)
		expect(wrapper.vm.downtimes).toHaveLength(2)
		expect(wrapper.vm.dutyTitle(wrapper.vm.downtimes[0])).toBe("Да, Дежурный электрик")
	})

	it("открывается, даже если сервис телефонии недоступен", async () => {
		const { wrapper, toast } = await mountComponent({ duties: new Error("timeout") })
		expect(wrapper.vm.dutiesError).toBe(true)
		expect(wrapper.vm.downtimes).toHaveLength(2)
		expect(toast.error).not.toHaveBeenCalled()
		expect(wrapper.vm.dutyTitle(wrapper.vm.downtimes[0])).toBe("Да")
	})

	it("поиск фильтрует по названию без учёта регистра", async () => {
		const { wrapper } = await mountComponent()
		await wrapper.setData({ search: "МАТЕР" })
		expect(wrapper.vm.filteredDowntimes.map(d => d.id)).toEqual([2])
	})

	it("поиск находит и по коду простоя", async () => {
		const { wrapper } = await mountComponent({
			downtimes: [serverDowntime(), serverDowntime({ id: 2, code: "QA-7", title: "Нет материала", points: [] })],
		})
		await wrapper.setData({ search: "qa-" })
		expect(wrapper.vm.filteredDowntimes.map(d => d.id)).toEqual([2])
	})

	it("править может только администратор", async () => {
		const admin = await mountComponent()
		expect(admin.wrapper.vm.canEdit).toBe(true)
		const master = await mountComponent({ role: "мастер" })
		expect(master.wrapper.vm.canEdit).toBe(false)
	})

	it("создание: вызывает createDowntime и перечитывает справочник", async () => {
		createDowntime.mockResolvedValue({ id: 3 })
		const { wrapper, toast } = await mountComponent()
		wrapper.vm.openCreate()
		await wrapper.vm.saveDowntime({ title: "Новый" })

		expect(createDowntime).toHaveBeenCalledWith({ title: "Новый" })
		expect(updateDowntime).not.toHaveBeenCalled()
		expect(fetchDowntimes).toHaveBeenCalledTimes(2)
		expect(wrapper.vm.dialog).toBe(false)
		expect(toast.success).toHaveBeenCalled()
	})

	it("изменение: payload с id уходит в updateDowntime", async () => {
		updateDowntime.mockResolvedValue({ id: 1 })
		const { wrapper } = await mountComponent()
		wrapper.vm.openEdit(wrapper.vm.downtimes[0])
		await wrapper.vm.saveDowntime({ id: 1, title: "Авария 2" })

		expect(updateDowntime).toHaveBeenCalledWith({ id: 1, title: "Авария 2" })
		expect(createDowntime).not.toHaveBeenCalled()
	})

	it("ошибка сохранения: показывает сообщение сервера и не закрывает окно", async () => {
		createDowntime.mockRejectedValue(httpError(409, { message: "Простой с таким названием уже есть" }))
		const { wrapper, toast } = await mountComponent()
		wrapper.vm.openCreate()
		await wrapper.vm.saveDowntime({ title: "Авария" })

		expect(toast.error).toHaveBeenCalledWith("Простой с таким названием уже есть")
		expect(wrapper.vm.dialog).toBe(true)
		expect(wrapper.vm.saving).toBe(false)
	})

	it("удаление: подтверждение вызывает deleteDowntime", async () => {
		deleteDowntime.mockResolvedValue({ removed_from_points: 1 })
		const { wrapper } = await mountComponent()
		wrapper.vm.openDelete(wrapper.vm.downtimes[0])
		expect(wrapper.vm.deleteDialog).toBe(true)
		await wrapper.vm.confirmDelete()

		expect(deleteDowntime).toHaveBeenCalledWith(1)
		expect(wrapper.vm.deleteDialog).toBe(false)
		expect(fetchDowntimes).toHaveBeenCalledTimes(2)
	})

	it("удаление идущего простоя: 409 показывается пользователю", async () => {
		deleteDowntime.mockRejectedValue(httpError(409, { message: "Простой сейчас идёт" }))
		const { wrapper, toast } = await mountComponent()
		wrapper.vm.openDelete(wrapper.vm.downtimes[0])
		await wrapper.vm.confirmDelete()

		expect(toast.error).toHaveBeenCalledWith("Простой сейчас идёт")
		expect(wrapper.vm.deleteDialog).toBe(true)
	})

	it("pointTitle: лейаут / участок", async () => {
		const { wrapper } = await mountComponent()
		expect(wrapper.vm.pointTitle(wrapper.vm.downtimes[0].points[0])).toBe("Цех 1 / BRL2")
		expect(wrapper.vm.pointTitle({ point_id: 5, area_title: null, layout_title: null })).toBe("точка 5")
	})
})
