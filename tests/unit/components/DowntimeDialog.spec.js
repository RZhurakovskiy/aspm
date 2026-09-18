import { createLocalVue, shallowMount } from "@vue/test-utils"
import DowntimeDialog from "@/components/downtime-administration/DowntimeDialog.vue"

const localVue = createLocalVue()

function mountDialog(propsData = {}) {
	return shallowMount(DowntimeDialog, {
		localVue,
		propsData: { value: true, ...propsData },
	})
}

function serverDowntime(over = {}) {
	return {
		id: 4,
		code: "DT-01",
		title: "Авария",
		classification_downtime: "Прочее",
		sound_delay_minutes: 15,
		melody: "Аудио 2",
		call_duty: true,
		id_duty_sip_external: 9,
		points: [{ problem_id: 1 }],
		...over,
	}
}

describe("DowntimeDialog", () => {
	it("создание: пустая форма со значениями по умолчанию, сохранить нельзя без названия", () => {
		const wrapper = mountDialog()
		expect(wrapper.vm.isEdit).toBe(false)
		expect(wrapper.vm.form.sound_delay_minutes).toBe(10)
		expect(wrapper.vm.form.classification_downtime).toBe("Прочее")
		expect(wrapper.vm.isInvalid).toBe(true)
	})

	it("редактирование: форма заполняется из записи справочника", () => {
		const wrapper = mountDialog({ downtime: serverDowntime() })
		expect(wrapper.vm.isEdit).toBe(true)
		expect(wrapper.vm.form).toEqual({
			code: "DT-01",
			title: "Авария",
			classification_downtime: "Прочее",
			sound_delay_minutes: 15,
			melody: "Аудио 2",
			call_duty: true,
			id_duty_sip_external: 9,
		})
		expect(wrapper.vm.pointsCount).toBe(1)
	})

	it("save отдаёт нормализованный payload с id", async () => {
		const wrapper = mountDialog({ downtime: serverDowntime() })
		await wrapper.setData({
			form: { ...wrapper.vm.form, title: "  Авария линии ", sound_delay_minutes: "20" },
		})
		wrapper.vm.save()

		expect(wrapper.emitted("save")[0][0]).toEqual({
			id: 4,
			code: "DT-01",
			title: "Авария линии",
			classification_downtime: "Прочее",
			sound_delay_minutes: 20,
			melody: "Аудио 2",
			call_duty: true,
			id_duty_sip_external: 9,
		})
	})

	it("пустой код отправляется пустой строкой (сервер сохранит null)", async () => {
		const wrapper = mountDialog({ downtime: serverDowntime({ code: "" }) })
		await wrapper.setData({ form: { ...wrapper.vm.form, code: "   " } })
		wrapper.vm.save()
		expect(wrapper.emitted("save")[0][0].code).toBe("")
	})

	it("без вызова дежурного дежурный не отправляется", async () => {
		const wrapper = mountDialog({ downtime: serverDowntime() })
		await wrapper.setData({ form: { ...wrapper.vm.form, call_duty: false } })
		wrapper.vm.save()
		expect(wrapper.emitted("save")[0][0].id_duty_sip_external).toBe(null)
	})

	it("некорректный интервал звука блокирует сохранение", async () => {
		const wrapper = mountDialog({ downtime: serverDowntime() })
		for (const bad of ["", "-1", "1.5", "abc"]) {
			await wrapper.setData({ form: { ...wrapper.vm.form, sound_delay_minutes: bad } })
			expect(wrapper.vm.isInvalid).toBe(true)
		}
		wrapper.vm.save()
		expect(wrapper.emitted("save")).toBeUndefined()
	})

	it("при повторном открытии форма сбрасывается", async () => {
		const wrapper = mountDialog()
		await wrapper.setData({ form: { ...wrapper.vm.form, title: "черновик" } })
		await wrapper.setProps({ value: false })
		await wrapper.setProps({ value: true })
		expect(wrapper.vm.form.title).toBe("")
	})

	it("во время сохранения окно не закрывается", () => {
		const wrapper = mountDialog({ saving: true })
		wrapper.vm.onDialogInput(false)
		expect(wrapper.emitted("input")).toBeUndefined()
	})
})
