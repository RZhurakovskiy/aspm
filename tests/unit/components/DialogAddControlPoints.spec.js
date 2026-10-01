import { createLocalVue, shallowMount } from "@vue/test-utils"
import DialogAddControlPoints from "@/components/layoutInterface/DialogAddControlPoints.vue"

const localVue = createLocalVue()

function mountDialog(propsData = {}) {
	return shallowMount(DialogAddControlPoints, {
		localVue,
		propsData: { dialog: true, ...propsData },
		stubs: {
			"v-dialog": { template: "<div><slot /></div>" },
			"v-card": { template: "<div><slot /></div>" },
			"v-card-title": { template: "<div><slot /></div>" },
			"v-card-text": { template: "<div><slot /></div>" },
			"v-card-actions": { template: "<div><slot /></div>" },
			"v-row": { template: "<div><slot /></div>" },
			"v-col": { template: "<div><slot /></div>" },
			"v-divider": true,
			"v-text-field": true,
			"v-autocomplete": true,
			"v-btn": {
				props: ["disabled", "loading"],
				template: '<button :disabled="disabled" :data-loading="loading"><slot /></button>',
			},
		},
	})
}

function saveButton(wrapper) {
	return wrapper.findAll("button").wrappers.find(b => /сохранить/i.test(b.text()))
}

describe("DialogAddControlPoints: название обязательно", () => {
	it("без названия кнопка «сохранить» заблокирована и событие не уходит", async () => {
		const wrapper = mountDialog({ control_point_title: "" })
		expect(saveButton(wrapper).attributes("disabled")).toBeDefined()

		wrapper.vm.confirm_complete()
		expect(wrapper.emitted("confirm_complete")).toBeUndefined()
	})

	it("название из одних пробелов не считается заполненным", () => {
		const wrapper = mountDialog({ control_point_title: "   " })
		expect(saveButton(wrapper).attributes("disabled")).toBeDefined()
		wrapper.vm.confirm_complete()
		expect(wrapper.emitted("confirm_complete")).toBeUndefined()
	})

	it("с названием отправляет его без пробелов по краям", () => {
		const wrapper = mountDialog({ control_point_title: "  Участок 5 ", area_id: 7 })
		expect(saveButton(wrapper).attributes("disabled")).toBeUndefined()

		wrapper.vm.confirm_complete()
		expect(wrapper.emitted("confirm_complete")[0]).toEqual(["Участок 5", 7])
	})

	it("во время сохранения кнопка заблокирована и повторная отправка невозможна", () => {
		const wrapper = mountDialog({ control_point_title: "Участок", saving: true })
		expect(saveButton(wrapper).attributes("disabled")).toBeDefined()

		wrapper.vm.confirm_complete()
		expect(wrapper.emitted("confirm_complete")).toBeUndefined()
	})
})
