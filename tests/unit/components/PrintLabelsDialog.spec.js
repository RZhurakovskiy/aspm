import { shallowMount } from "@vue/test-utils"
import PrintLabelsDialog from "@/components/production-panel/dialogs/PrintLabelsDialog.vue"

const VueBarcodeStub = {
	name: "VueBarcode",
	props: ["value"],
	template: "<div class='barcode-stub'>{{ value }}</div>",
}

describe("PrintLabelsDialog", () => {
	test("рисует столько бирок, сколько указано для нестандартной тары", () => {
		const wrapper = shallowMount(PrintLabelsDialog, {
			propsData: {
				value: true,
				models: [
					{
						id: "mw-1",
						data_model: {
							model: "Модель",
							article: "321",
							non_standard_tare: true,
							non_standard_tare_qty: 4,
						},
					},
				],
			},
			stubs: {
				VueBarcode: VueBarcodeStub,
				BaseDialog: {
					props: ["value"],
					template:
						"<div><slot name='header' /><slot /><slot name='footer' /></div>",
				},
			},
		})

		expect(wrapper.vm.labels).toHaveLength(4)
		expect(wrapper.findAll(".print-labels-card")).toHaveLength(4)
	})
})
