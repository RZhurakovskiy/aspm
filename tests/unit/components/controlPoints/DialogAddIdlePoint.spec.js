import { createLocalVue, shallowMount } from "@vue/test-utils"
import DialogAddIdlePoint from "@/components/controlPoints/dialogs/DialogAddIdlePoint.vue"

const localVue = createLocalVue()

const downtimes = [
	{ id: 1, title: "Авария", classification_downtime: "Прочее", sound_delay_minutes: 5, melody: "Аудио 1", call_duty: true },
	{ id: 2, title: "Нет материала", classification_downtime: "Прочее", sound_delay_minutes: 10, melody: "", call_duty: false },
]

function mountDialog(propsData = {}) {
	return shallowMount(DialogAddIdlePoint, {
		localVue,
		stubs: ["router-link"],
		propsData: {
			dialogAddIdlePoint: true,
			downtimes,
			usedDowntimeIds: [],
			users: [{ id: 1, fullname: "Иванов" }],
			...propsData,
		},
	})
}

describe("DialogAddIdlePoint", () => {
	it("emit newIdlePoint отдаёт id простоя из справочника и ответственных", async () => {
		const wrapper = mountDialog()
		await wrapper.setData({ localDowntimeId: 2, localSelectedUsers: [1] })

		wrapper.vm.newIdlePoint()

		expect(wrapper.emitted("newIdlePoint")[0][0]).toEqual({ id_downtime: 2, users: [1] })
		// окно закрывается, форма сбрасывается
		expect(wrapper.vm.isLocalDialogVisible).toBe(false)
		expect(wrapper.vm.localDowntimeId).toBe(null)
		expect(wrapper.vm.localSelectedUsers).toEqual([])
	})

	it("без простоя или без ответственных добавить нельзя", async () => {
		const wrapper = mountDialog()
		expect(wrapper.vm.isButtonDisabled).toBe(true)

		await wrapper.setData({ localDowntimeId: 1 })
		expect(wrapper.vm.isButtonDisabled).toBe(true)

		await wrapper.setData({ localSelectedUsers: [1] })
		expect(wrapper.vm.isButtonDisabled).toBe(false)

		await wrapper.setData({ localDowntimeId: null })
		wrapper.vm.newIdlePoint()
		expect(wrapper.emitted("newIdlePoint")).toBeUndefined()
	})

	it("уже добавленные в точку простои недоступны для выбора", () => {
		// id_downtime из API приходит строкой (int8)
		const wrapper = mountDialog({ usedDowntimeIds: ["1"] })
		expect(wrapper.vm.downtimeItems.map(item => [item.id, item.disabled])).toEqual([
			[1, true],
			[2, false],
		])
	})

	it("поиск в списке работает по названию и по коду", () => {
		const wrapper = mountDialog()
		const item = { title: "Авария", code: "DT-01" }
		expect(wrapper.vm.filterDowntime(item, "авар")).toBe(true)
		expect(wrapper.vm.filterDowntime(item, "dt-0")).toBe(true)
		expect(wrapper.vm.filterDowntime(item, "обед")).toBe(false)
		expect(wrapper.vm.filterDowntime({ title: "Обед", code: null }, "dt")).toBe(false)
	})

	it("показывает настройки выбранного простоя", async () => {
		const wrapper = mountDialog()
		await wrapper.setData({ localDowntimeId: 1 })
		expect(wrapper.vm.selectedDowntime.title).toBe("Авария")
		expect(wrapper.vm.classificationTitle).toBeTruthy()
	})

	it("при открытии форма сбрасывается", async () => {
		const wrapper = mountDialog({ dialogAddIdlePoint: false })
		await wrapper.setData({ localDowntimeId: 2, localSelectedUsers: [1] })
		await wrapper.setProps({ dialogAddIdlePoint: true })
		expect(wrapper.vm.localDowntimeId).toBe(null)
		expect(wrapper.vm.localSelectedUsers).toEqual([])
	})
})
