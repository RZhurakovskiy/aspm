import { createLocalVue, shallowMount } from "@vue/test-utils"
import DialogAddIdlePoint from "@/components/controlPoints/dialogs/DialogAddIdlePoint.vue"

const localVue = createLocalVue()

describe("DialogAddIdlePoint", () => {
	it("emit newIdlePoint отдаёт все настройки одним payload", () => {
		const wrapper = shallowMount(DialogAddIdlePoint, {
			localVue,
			propsData: {
				dialogAddIdlePoint: true,
				reason_downtime_title: "",
				users: [{ id: 1, fullname: "Иванов" }],
				selectedUsers: [],
				intervalTime: 0,
				typesDownTime: [{ title: "Прочее", value: "Прочее" }],
				skipExternal: [{ id: 9, comment: "Дежурный" }],
				audios: [{ name: "Аудио 1", src: "" }],
			},
		})

		wrapper.setData({
			localReasonDowntimeTitle: "Тестовый простой",
			localSelectedUsers: [1],
			localIntervalTime: 15,
			localTypeDowntime: "Прочее",
			localCallDuty: true,
			localDutyId: 9,
			localOptions: ["Настройка А"],
			localAudioName: "Аудио 1",
		})

		wrapper.vm.newIdlePoint()

		const payload = wrapper.emitted("newIdlePoint")[0]
		expect(payload[0]).toBe("Тестовый простой")
		expect(payload[1]).toEqual([1])
		expect(payload[2]).toBe(15)
		expect(payload[3]).toEqual({
			classification: "Прочее",
			callDuty: true,
			dutyId: 9,
			options: ["Настройка А"],
			audioName: "Аудио 1",
		})
	})
})
