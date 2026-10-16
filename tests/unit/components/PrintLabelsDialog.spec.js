import { shallowMount } from "@vue/test-utils"
import PrintLabelsDialog from "@/components/production-panel/dialogs/PrintLabelsDialog.vue"
import { productionPanelApi } from "@/store/services/api"
import { Mark3Driver } from "@/utils/mark3/mark3Driver"

jest.mock("@/store/services/api", () => ({
	productionPanelApi: {
		createTareLabel: jest.fn(),
		finishTareLabel: jest.fn(),
	},
}))

jest.mock("@/utils/mark3/mark3Driver", () => ({ Mark3Driver: jest.fn() }))

jest.mock("@/utils/mark3/mark3Label", () => ({
	Mark3Label: jest.fn().mockImplementation(() => ({
		ready: jest.fn().mockResolvedValue(),
		toPrintCanvas: jest.fn(fields => ({ canvasFor: fields.label_number })),
	})),
}))

const BaseDialogStub = {
	props: ["value"],
	template: "<div><slot name='header' /><slot /><slot name='footer' /></div>",
}
const VSelectStub = { props: ["value", "items"], template: "<div class='v-select-stub' />" }

const inWork = (id, dataModel) => ({ model_work_id: id, data_model: dataModel })
const flush = () => new Promise(resolve => setTimeout(resolve, 0))

let driver
let toast

function mountDialog(propsData) {
	toast = { success: jest.fn(), error: jest.fn() }
	return shallowMount(PrintLabelsDialog, {
		propsData: { value: true, ...propsData },
		mocks: { $toast: toast },
		stubs: { BaseDialog: BaseDialogStub, "v-select": VSelectStub, "v-btn": true, "v-icon": true },
	})
}

const printButton = wrapper => wrapper.find(".pp-button--primary")

beforeEach(() => {
	jest.clearAllMocks()
	driver = {
		printers: jest.fn().mockResolvedValue([{ id: "P-1", name: "Mark3", alive: true }]),
		status: jest.fn().mockResolvedValue({ ready: true }),
		print: jest.fn().mockResolvedValue({}),
	}
	Mark3Driver.mockImplementation(() => driver)
	productionPanelApi.createTareLabel.mockImplementation(async payload => ({
		id: 100 + payload.model_work_id,
		fields: { label_number: String(100 + payload.model_work_id) },
	}))
	productionPanelApi.finishTareLabel.mockResolvedValue({})
})

describe("PrintLabelsDialog", () => {
	test("при открытии находит принтер этого компьютера", async () => {
		const wrapper = mountDialog({
			tareType: "standard",
			models: [inWork(7, { model: "Модель", article: "321", standard_tare_qty: 40 })],
		})
		await flush()

		expect(wrapper.vm.printerId).toBe("P-1")
		expect(wrapper.find(".print-labels-dialog__hint").text()).toBe("Готов к печати")
		expect(wrapper.find(".print-labels-dialog__model-qty").text()).toBe("40 шт")
	})

	test("стандартная тара: номер из журнала → принтер → итог в журнал", async () => {
		const wrapper = mountDialog({
			tareType: "standard",
			models: [inWork(7, { model: "Модель", article: "321", standard_tare_qty: 40 })],
		})
		await flush()

		await printButton(wrapper).trigger("click")
		await flush()

		expect(productionPanelApi.createTareLabel).toHaveBeenCalledWith({
			model_work_id: 7,
			tare_type: "standard",
			printer: "P-1",
		})
		expect(driver.print).toHaveBeenCalledWith("P-1", { canvasFor: "107" })
		expect(productionPanelApi.finishTareLabel).toHaveBeenCalledWith(107, { printed: true })
		expect(toast.success).toHaveBeenCalledWith("Этикетка № 107 отправлена на принтер")
		expect(wrapper.emitted("input")).toEqual([[false]])
	})

	test("двухпоточка: по этикетке на каждую модель в наработке", async () => {
		const wrapper = mountDialog({
			tareType: "standard",
			models: [
				inWork(7, { article: "A", standard_tare_qty: 40 }),
				inWork(8, { article: "B", standard_tare_qty: 24 }),
			],
		})
		await flush()

		await printButton(wrapper).trigger("click")
		await flush()

		expect(driver.print).toHaveBeenCalledTimes(2)
		expect(toast.success).toHaveBeenCalledWith("Этикетки № 107, 108 отправлены на принтер")
	})

	test("стандартная тара не задана в справочнике — печать недоступна", async () => {
		const wrapper = mountDialog({
			tareType: "standard",
			models: [inWork(7, { model: "Модель", article: "321", standard_tare_qty: null })],
		})
		await flush()

		expect(wrapper.find(".print-labels-dialog__missing").exists()).toBe(true)
		expect(printButton(wrapper).attributes("disabled")).toBe("disabled")
	})

	test("нестандартная тара: количество вводит оператор и уходит на бэк", async () => {
		const wrapper = mountDialog({
			tareType: "non_standard",
			models: [inWork(7, { model: "Модель", article: "321", standard_tare_qty: 40 })],
		})
		await flush()
		expect(printButton(wrapper).attributes("disabled")).toBe("disabled")

		await wrapper.find(".print-labels-dialog__qty").setValue("15")
		await printButton(wrapper).trigger("click")
		await flush()

		expect(productionPanelApi.createTareLabel).toHaveBeenCalledWith({
			model_work_id: 7,
			tare_type: "non_standard",
			quantity: 15,
			printer: "P-1",
		})
	})

	test("принтер не принял этикетку — в журнал ошибка, диалог не закрывается", async () => {
		driver.print.mockRejectedValue(new Error("Нет бумаги"))
		const wrapper = mountDialog({
			tareType: "standard",
			models: [inWork(7, { article: "321", standard_tare_qty: 40 })],
		})
		await flush()

		await printButton(wrapper).trigger("click")
		await flush()

		expect(productionPanelApi.finishTareLabel).toHaveBeenCalledWith(107, {
			printed: false,
			error: "Нет бумаги",
		})
		expect(toast.error).toHaveBeenCalledWith(
			expect.stringContaining("Этикетка № 107: Нет бумаги")
		)
		expect(wrapper.emitted("input")).toBeUndefined()
	})

	test("бэк отказал (нет стандартной тары) — принтер не вызывается", async () => {
		productionPanelApi.createTareLabel.mockRejectedValue({
			response: { data: { message: "Стандартная тара для артикула 321 не задана" } },
		})
		const wrapper = mountDialog({
			tareType: "standard",
			models: [inWork(7, { article: "321", standard_tare_qty: 40 })],
		})
		await flush()

		await printButton(wrapper).trigger("click")
		await flush()

		expect(driver.print).not.toHaveBeenCalled()
		expect(toast.error).toHaveBeenCalledWith(
			expect.stringContaining("Стандартная тара для артикула 321 не задана")
		)
	})

	test("драйвер недоступен — принтера нет, печать недоступна", async () => {
		driver.printers.mockRejectedValue(new Error("Драйвер принтера на этом компьютере не отвечает"))
		const wrapper = mountDialog({
			tareType: "standard",
			models: [inWork(7, { article: "321", standard_tare_qty: 40 })],
		})
		await flush()

		expect(wrapper.vm.printersEmptyText).toBe("Драйвер недоступен")
		expect(printButton(wrapper).attributes("disabled")).toBe("disabled")
	})

	test("нет модели в наработке", async () => {
		const wrapper = mountDialog({ tareType: "standard", models: [] })
		await flush()

		expect(wrapper.find(".print-labels-dialog__empty").exists()).toBe(true)
		expect(printButton(wrapper).attributes("disabled")).toBe("disabled")
	})
})
