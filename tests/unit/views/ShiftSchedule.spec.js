import { createLocalVue, shallowMount } from "@vue/test-utils"
import ShiftSchedule from "@/views/Andon/ShiftSchedule.vue"
import {
	fetchShiftSchedules,
	fetchShiftScheduleAreas,
	createShiftSchedule,
	updateShiftSchedule,
	deleteShiftSchedule,
} from "@/api/shift-schedule/shiftScheduleService"

jest.mock("@/api/shift-schedule/shiftScheduleService", () => ({
	fetchShiftSchedules: jest.fn(),
	fetchShiftScheduleAreas: jest.fn(),
	createShiftSchedule: jest.fn(),
	updateShiftSchedule: jest.fn(),
	deleteShiftSchedule: jest.fn(),
}))

const localVue = createLocalVue()

const flushPromises = () => new Promise(resolve => setTimeout(resolve))

function serverSchedule(over = {}) {
	return {
		id: 1,
		title: "3 смены",
		items: [
			{ id: 10, shift: 1, time_start: "06:45", time_end: "14:45", days_of_week: null },
			{ id: 11, shift: 2, time_start: "14:45", time_end: "22:45", days_of_week: [1, 2, 3, 4, 5] },
		],
		areas: [{ id_area: 5, area_title: "BRL2" }],
		...over,
	}
}

function serverAreas() {
	return [
		{ id: 5, area_title: "BRL2", id_schedule: 1, schedule_title: "3 смены" },
		{ id: 7, area_title: "BRL6", id_schedule: 2, schedule_title: "2 смены" },
		{ id: 9, area_title: "SNAP-1", id_schedule: null, schedule_title: null },
	]
}

function httpError(status, data) {
	return Object.assign(new Error("request failed"), { response: { status, data } })
}

async function mountComponent({ schedules = [serverSchedule()], areas = serverAreas() } = {}) {
	fetchShiftSchedules.mockResolvedValue(schedules)
	fetchShiftScheduleAreas.mockResolvedValue(areas)
	const toast = { success: jest.fn(), error: jest.fn() }

	const wrapper = shallowMount(ShiftSchedule, {
		localVue,
		mocks: { $toast: toast },
		stubs: {
			BaseDialog: {
				props: ["value"],
				template: "<div v-if='value'><slot name='header' /><slot /><slot name='footer' /></div>",
			},
		},
	})
	await flushPromises()
	return { wrapper, toast }
}

describe("ShiftSchedule", () => {
	beforeEach(() => {
		jest.clearAllMocks()
	})

	test("загружает графики: «каждый день» с сервера - пустой выбор дней, участки - id", async () => {
		const { wrapper } = await mountComponent()
		const [schedule] = wrapper.vm.schedules

		expect(schedule.title).toBe("3 смены")
		expect(schedule.areaIds).toEqual([5])
		expect(schedule.items.map(item => item.days)).toEqual([[], [1, 2, 3, 4, 5]])
	})

	test("нет графиков - на экране одна пустая форма", async () => {
		const { wrapper } = await mountComponent({ schedules: [] })

		expect(wrapper.vm.schedules).toHaveLength(1)
		expect(wrapper.vm.schedules[0].id).toBeNull()
		expect(wrapper.vm.schedules[0].items).toHaveLength(1)
	})

	test("участок другого графика подписан названием этого графика", async () => {
		const { wrapper } = await mountComponent()
		const options = wrapper.vm.areaOptions(wrapper.vm.schedules[0])

		expect(options).toEqual([
			{ value: 5, text: "BRL2" },
			{ value: 7, text: "BRL6 («2 смены»)" },
			{ value: 9, text: "SNAP-1" },
		])
	})

	test("новая смена продолжает предыдущую: следующий номер, начало = окончание, те же дни", async () => {
		const { wrapper } = await mountComponent()
		const schedule = wrapper.vm.schedules[0]

		wrapper.vm.addItem(schedule)

		expect(schedule.items[2]).toMatchObject({
			id: null,
			shift: 3,
			timeStart: "22:45",
			timeEnd: "06:45",
			days: [1, 2, 3, 4, 5],
		})
	})

	test("длительность смены в минутах: переход через полночь, незаполненное время", async () => {
		const { wrapper } = await mountComponent()
		const duration = (timeStart, timeEnd) => wrapper.vm.shiftDuration({ timeStart, timeEnd })

		expect(duration("06:45", "14:45")).toBe("480 мин")
		expect(duration("22:45", "06:45")).toBe("480 мин")
		expect(duration("06:45", "18:45")).toBe("720 мин")
		expect(duration("08:00", "20:30")).toBe("750 мин")
		expect(duration("23:30", "00:15")).toBe("45 мин")
		expect(duration("08:00", "08:00")).toBe("—")
		expect(duration("08:00", "")).toBe("—")
	})

	test("последнюю смену графика удалить нельзя", async () => {
		const { wrapper } = await mountComponent()
		const schedule = wrapper.vm.schedules[0]

		wrapper.vm.removeItem(schedule, 0)
		wrapper.vm.removeItem(schedule, 0)

		expect(schedule.items).toHaveLength(1)
	})

	test("сохранение отправляет id смен, отсортированные дни и null для «каждый день»", async () => {
		const { wrapper, toast } = await mountComponent()
		const schedule = wrapper.vm.schedules[0]
		schedule.items[1].days = [5, 1]
		updateShiftSchedule.mockResolvedValue(serverSchedule())

		await wrapper.vm.saveSchedule(schedule.key)

		expect(updateShiftSchedule).toHaveBeenCalledWith({
			id: 1,
			title: "3 смены",
			items: [
				{ id: 10, shift: 1, time_start: "06:45", time_end: "14:45", days_of_week: null },
				{ id: 11, shift: 2, time_start: "14:45", time_end: "22:45", days_of_week: [1, 5] },
			],
			area_ids: [5],
			move_areas: false,
		})
		expect(toast.success).toHaveBeenCalledWith("График сохранён")
	})

	test("новый график создаётся через create", async () => {
		const { wrapper } = await mountComponent({ schedules: [] })
		const schedule = wrapper.vm.schedules[0]
		schedule.title = "  Ночная  "
		createShiftSchedule.mockResolvedValue(serverSchedule({ id: 3, title: "Ночная", areas: [] }))

		await wrapper.vm.saveSchedule(schedule.key)

		expect(createShiftSchedule).toHaveBeenCalledWith(expect.objectContaining({ title: "Ночная" }))
		expect(wrapper.vm.schedules[0].id).toBe(3)
	})

	test("без названия график не отправляется", async () => {
		const { wrapper, toast } = await mountComponent({ schedules: [] })

		await wrapper.vm.saveSchedule(wrapper.vm.schedules[0].key)

		expect(createShiftSchedule).not.toHaveBeenCalled()
		expect(toast.error).toHaveBeenCalledWith("Введите название графика")
	})

	test("ошибка проверки на сервере показывается как есть", async () => {
		const { wrapper, toast } = await mountComponent()
		updateShiftSchedule.mockRejectedValue(
			httpError(400, { message: "Смены пересекаются: смена 1 (06:45–14:45) и смена 2 (14:00–22:45) (пн)" })
		)

		await wrapper.vm.saveSchedule(wrapper.vm.schedules[0].key)

		expect(toast.error).toHaveBeenCalledWith(
			"Смены пересекаются: смена 1 (06:45–14:45) и смена 2 (14:00–22:45) (пн)"
		)
	})

	test("участок уже в другом графике - подтверждение и повтор с move_areas", async () => {
		const { wrapper, toast } = await mountComponent({
			schedules: [
				serverSchedule(),
				serverSchedule({ id: 2, title: "2 смены", areas: [{ id_area: 7, area_title: "BRL6" }] }),
			],
		})
		const [first, second] = wrapper.vm.schedules
		first.areaIds = [5, 7]
		updateShiftSchedule
			.mockRejectedValueOnce(
				httpError(409, {
					message: "Участки уже назначены другим графикам",
					conflicts: [{ id_area: 7, area_title: "BRL6", id_schedule: 2, schedule_title: "2 смены" }],
				})
			)
			.mockResolvedValueOnce(
				serverSchedule({
					areas: [
						{ id_area: 5, area_title: "BRL2" },
						{ id_area: 7, area_title: "BRL6" },
					],
				})
			)

		await wrapper.vm.saveSchedule(first.key)

		expect(wrapper.vm.confirm.open).toBe(true)
		expect(wrapper.vm.confirm.lines).toEqual(["BRL6 - сейчас в «2 смены»"])
		expect(toast.error).not.toHaveBeenCalled()

		await wrapper.vm.runConfirmAction()

		expect(updateShiftSchedule).toHaveBeenLastCalledWith(expect.objectContaining({ move_areas: true }))
		expect(second.areaIds).toEqual([])
		expect(second.savedAreas).toEqual([])
		// участок ушёл из второго графика на сервере - несохранённых изменений у него нет
		expect(wrapper.vm.isDirty(second)).toBe(false)
		expect(toast.success).toHaveBeenCalledWith("График сохранён")
	})

	test("несохранённые изменения: нет после загрузки, есть после правки, пропадают после сохранения", async () => {
		const { wrapper } = await mountComponent()
		const schedule = wrapper.vm.schedules[0]

		expect(wrapper.vm.isDirty(schedule)).toBe(false)
		expect(wrapper.find(".unsaved-hint").exists()).toBe(false)

		schedule.items[0].timeEnd = "14:00"
		await wrapper.vm.$nextTick()

		expect(wrapper.vm.isDirty(schedule)).toBe(true)
		expect(wrapper.find(".unsaved-hint").text()).toBe("Есть несохранённые изменения")

		const saved = serverSchedule()
		saved.items[0].time_end = "14:00"
		updateShiftSchedule.mockResolvedValue(saved)
		await wrapper.vm.saveSchedule(schedule.key)
		await wrapper.vm.$nextTick()

		expect(wrapper.vm.isDirty(wrapper.vm.schedules[0])).toBe(false)
		expect(wrapper.find(".unsaved-hint").exists()).toBe(false)
	})

	test("смена после ночной встаёт на следующий день с её окончания", async () => {
		const { wrapper } = await mountComponent({
			schedules: [
				serverSchedule({
					items: [
						{ id: 10, shift: 1, time_start: "08:00", time_end: "16:00", days_of_week: [2] },
						{ id: 11, shift: 2, time_start: "22:00", time_end: "06:00", days_of_week: [2] },
					],
				}),
			],
		})
		const schedule = wrapper.vm.schedules[0]

		wrapper.vm.addItem(schedule)

		expect(schedule.items[2]).toMatchObject({ shift: 3, timeStart: "06:00", timeEnd: "14:00", days: [3] })
		expect(wrapper.vm.scheduleConflicts(schedule)).toEqual([])
	})

	test("сутки распределены полностью - смена не добавляется, показывается причина", async () => {
		const { wrapper, toast } = await mountComponent({
			schedules: [
				serverSchedule({
					// ночные пн и вт + дневная вт по 12 ч: номер 3 свободен, а времени во вт уже нет
					items: [
						{ id: 11, shift: 2, time_start: "20:00", time_end: "08:00", days_of_week: [1, 2] },
						{ id: 10, shift: 1, time_start: "08:00", time_end: "20:00", days_of_week: [2] },
					],
				}),
			],
		})
		const schedule = wrapper.vm.schedules[0]

		wrapper.vm.addItem(schedule)

		expect(schedule.items).toHaveLength(2)
		expect(wrapper.vm.isDirty(schedule)).toBe(false)
		expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Свободного времени нет (вт): вт 20:00–08:00 уже занято"))
	})

	test("в дне уже три смены - четвёртая не добавляется, даже если время свободно", async () => {
		const { wrapper, toast } = await mountComponent({
			schedules: [
				serverSchedule({
					items: [
						{ id: 10, shift: 1, time_start: "08:00", time_end: "10:00", days_of_week: [2] },
						{ id: 11, shift: 2, time_start: "10:00", time_end: "12:00", days_of_week: [2] },
						{ id: 12, shift: 3, time_start: "12:00", time_end: "14:00", days_of_week: [2] },
					],
				}),
			],
		})
		const schedule = wrapper.vm.schedules[0]

		wrapper.vm.addItem(schedule)

		expect(schedule.items).toHaveLength(3)
		expect(toast.error).toHaveBeenCalledWith("В эти дни (вт) уже заданы все три смены - 1, 2 и 3")
	})

	test("сохранённая раньше смена 4: видна в списке, показана ошибкой, сохранить нельзя", async () => {
		const { wrapper, toast } = await mountComponent({
			schedules: [
				serverSchedule({
					items: [
						{ id: 10, shift: 1, time_start: "08:00", time_end: "16:00", days_of_week: [3, 6] },
						{ id: 13, shift: 4, time_start: "08:00", time_end: "16:00", days_of_week: [2, 4, 5] },
					],
				}),
			],
		})
		const schedule = wrapper.vm.schedules[0]

		expect(wrapper.vm.shiftOptions(schedule.items[0])).toEqual([1, 2, 3])
		expect(wrapper.vm.shiftOptions(schedule.items[1])).toEqual([1, 2, 3, 4])
		expect(wrapper.vm.scheduleConflicts(schedule)).toEqual([
			"Строка 2: номер смены 4 недопустим - в дне могут быть только смены 1, 2 и 3",
		])

		await wrapper.vm.saveSchedule(schedule.key)
		expect(updateShiftSchedule).not.toHaveBeenCalled()
		expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("номер смены 4 недопустим"))

		// у смены 1 другие дни (ср, сб) - номер 4 исправляется на 1
		schedule.items[1].shift = 1
		expect(wrapper.vm.scheduleConflicts(schedule)).toEqual([])
		expect(wrapper.vm.shiftOptions(schedule.items[1])).toEqual([1, 2, 3])
	})

	test("«каждый день» распределён полностью - смена не добавляется", async () => {
		const { wrapper, toast } = await mountComponent({
			schedules: [
				serverSchedule({
					items: [
						{ id: 10, shift: 1, time_start: "08:00", time_end: "20:00", days_of_week: null },
						{ id: 11, shift: 2, time_start: "20:00", time_end: "08:00", days_of_week: null },
					],
				}),
			],
		})
		const schedule = wrapper.vm.schedules[0]

		wrapper.vm.addItem(schedule)

		expect(schedule.items).toHaveLength(2)
		expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Свободного времени нет (каждый день)"))
	})

	test("пересечение, выставленное руками, видно сразу и не даёт сохранить", async () => {
		const { wrapper, toast } = await mountComponent()
		const schedule = wrapper.vm.schedules[0]

		schedule.items[0].timeEnd = "15:00"
		await wrapper.vm.$nextTick()

		expect(wrapper.vm.scheduleConflicts(schedule)).toEqual([
			"Смены пересекаются: смена 1 (06:45–15:00) и смена 2 (14:45–22:45) (пн)",
		])
		expect(wrapper.find(".schedule-conflicts").text()).toContain("Смены пересекаются")

		await wrapper.vm.saveSchedule(schedule.key)

		expect(updateShiftSchedule).not.toHaveBeenCalled()
		expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Смены пересекаются"))

		schedule.items[0].timeEnd = "14:45"
		await wrapper.vm.$nextTick()
		expect(wrapper.find(".schedule-conflicts").exists()).toBe(false)
	})

	test("несохранённые изменения: название, участки, удалённая или добавленная смена", async () => {
		const { wrapper } = await mountComponent()
		const [schedule] = wrapper.vm.schedules

		schedule.title = "Другое"
		expect(wrapper.vm.isDirty(schedule)).toBe(true)
		schedule.title = "3 смены"

		schedule.areaIds = [5, 9]
		expect(wrapper.vm.isDirty(schedule)).toBe(true)
		schedule.areaIds = [5]

		wrapper.vm.addItem(schedule)
		expect(wrapper.vm.isDirty(schedule)).toBe(true)
		wrapper.vm.removeItem(schedule, 2)
		expect(wrapper.vm.isDirty(schedule)).toBe(false)

		wrapper.vm.removeItem(schedule, 1)
		expect(wrapper.vm.isDirty(schedule)).toBe(true)
	})

	test("правки без реального изменения признаком не считаются", async () => {
		const { wrapper } = await mountComponent({
			schedules: [
				serverSchedule({
					areas: [
						{ id_area: 5, area_title: "BRL2" },
						{ id_area: 9, area_title: "SNAP-1" },
					],
				}),
			],
		})
		const [schedule] = wrapper.vm.schedules

		schedule.title = "  3 смены "
		schedule.items[1].days = [5, 4, 3, 2, 1]
		schedule.areaIds = [9, 5]

		expect(wrapper.vm.isDirty(schedule)).toBe(false)
	})

	test("новая пустая форма не считается изменённой, пока её не заполнят", async () => {
		const { wrapper } = await mountComponent({ schedules: [] })
		const [schedule] = wrapper.vm.schedules

		expect(wrapper.vm.isDirty(schedule)).toBe(false)

		schedule.title = "Ночная"
		expect(wrapper.vm.isDirty(schedule)).toBe(true)
	})

	test("удаление графика с участками - подтверждение со списком и unassign_areas", async () => {
		const { wrapper, toast } = await mountComponent()
		const [schedule] = wrapper.vm.schedules
		deleteShiftSchedule.mockResolvedValue({ message: "График удалён" })

		wrapper.vm.removeSchedule(schedule.key)

		expect(deleteShiftSchedule).not.toHaveBeenCalled()
		expect(wrapper.vm.confirm.lines).toEqual(["BRL2"])

		await wrapper.vm.runConfirmAction()

		expect(deleteShiftSchedule).toHaveBeenCalledWith({ id: 1, unassignAreas: true })
		expect(wrapper.vm.schedules).toHaveLength(1)
		expect(wrapper.vm.schedules[0].id).toBeNull()
		expect(toast.success).toHaveBeenCalledWith("График удалён")
	})

	test("несохранённый график удаляется без запроса и подтверждения", async () => {
		const { wrapper } = await mountComponent()
		wrapper.vm.addSchedule()
		const unsaved = wrapper.vm.schedules[1]

		wrapper.vm.removeSchedule(unsaved.key)

		expect(deleteShiftSchedule).not.toHaveBeenCalled()
		expect(wrapper.vm.confirm.open).toBe(false)
		expect(wrapper.vm.schedules).toHaveLength(1)
	})
})
