import { mount } from "@vue/test-utils"
import AppNotifications from "@/components/general-ui/AppNotifications.vue"
import MessageSnackbar from "@/components/message/MessageSnackbar.vue"
import AppSnackbarWrapper from "@/components/general-ui/message-ui/MessageSnackbar.vue"
import { notify } from "@/utils/notify"

describe("AppNotifications", () => {
	beforeEach(() => {
		notify.clear()
	})

	afterEach(() => {
		notify.clear()
	})

	it("ничего не рисует без уведомлений", () => {
		const wrapper = mount(AppNotifications)
		expect(wrapper.findAll(".app-notification")).toHaveLength(0)
	})

	it("рисует уведомление с текстом, типом и ролью", async () => {
		const wrapper = mount(AppNotifications)

		notify.error("Не удалось сохранить", { timeout: 0 })
		notify.success("Готово", { timeout: 0 })
		await wrapper.vm.$nextTick()

		const items = wrapper.findAll(".app-notification")
		expect(items).toHaveLength(2)
		expect(items.at(0).classes()).toContain("app-notification--error")
		expect(items.at(0).attributes("role")).toBe("alert")
		expect(items.at(0).text()).toContain("Не удалось сохранить")
		expect(items.at(1).classes()).toContain("app-notification--success")
		expect(items.at(1).attributes("role")).toBe("status")
	})

	it("свой цвет применяется через CSS-переменную, заголовок показывается", async () => {
		const wrapper = mount(AppNotifications)
		notify.show("Текст", { title: "Заголовок", background: "#7b1fa2", timeout: 0 })
		await wrapper.vm.$nextTick()

		const item = wrapper.find(".app-notification")
		expect(item.element.style.getPropertyValue("--notify-bg")).toBe("#7b1fa2")
		expect(item.find(".app-notification__title").text()).toBe("Заголовок")
	})

	it("клик по уведомлению и по кнопке закрытия скрывает его", async () => {
		const wrapper = mount(AppNotifications)
		notify.info("Первое", { timeout: 0 })
		notify.info("Второе", { timeout: 0 })
		await wrapper.vm.$nextTick()

		await wrapper.findAll(".app-notification").at(0).trigger("click")
		await wrapper.find(".app-notification__close").trigger("click")
		await new Promise(resolve => setTimeout(resolve, 0))

		expect(notify.state.items).toHaveLength(0)
	})

	it("уведомления в разных углах попадают в разные стеки", async () => {
		const wrapper = mount(AppNotifications)
		notify.info("A", { position: "top-left", timeout: 0 })
		notify.info("B", { position: "bottom-right", timeout: 0 })
		await wrapper.vm.$nextTick()

		expect(wrapper.find(".app-notifications__stack--top-left").text()).toContain("A")
		expect(wrapper.find(".app-notifications__stack--bottom-right").text()).toContain("B")
	})
})

describe("обёртки MessageSnackbar", () => {
	beforeEach(() => notify.clear())
	afterEach(() => notify.clear())

	it("message/MessageSnackbar: showMessageSnackbar показывает актуальный текст и тип", async () => {
		const wrapper = mount(MessageSnackbar, { propsData: { message: "старый" } })

		await wrapper.setProps({ message: "Сохранено", successSnackbar: true })
		wrapper.vm.showMessageSnackbar()
		await wrapper.vm.$nextTick()

		expect(notify.state.items.map(i => [i.type, i.message])).toEqual([["success", "Сохранено"]])
	})

	it("message/MessageSnackbar: errorSnackbar важнее successSnackbar", async () => {
		const wrapper = mount(MessageSnackbar, {
			propsData: { message: "Ошибка", successSnackbar: true, errorSnackbar: true },
		})
		wrapper.vm.showMessageSnackbar()
		await wrapper.vm.$nextTick()
		expect(notify.state.items[0].type).toBe("error")
	})

	it("message-ui/MessageSnackbar: при showSnackbar=true показывает и сбрасывает флаг", async () => {
		const wrapper = mount(AppSnackbarWrapper, {
			propsData: {
				showSnackbar: false,
				backgroundSnackbarMessage: "error",
				textSnackbarMessage: "Не удалось",
			},
		})

		await wrapper.setProps({ showSnackbar: true })

		expect(notify.state.items.map(i => [i.type, i.message])).toEqual([["error", "Не удалось"]])
		expect(wrapper.emitted("update:showSnackbar")).toEqual([[false]])
	})

	it("message-ui/MessageSnackbar: orange -> предупреждение, пустой цвет -> info, hex -> свой фон", async () => {
		const cases = [
			["orange", "warning", undefined],
			["", "info", undefined],
			["#123456", "info", "#123456"],
		]
		for (const [color, type, background] of cases) {
			notify.clear()
			mount(AppSnackbarWrapper, {
				propsData: {
					showSnackbar: true,
					backgroundSnackbarMessage: color,
					textSnackbarMessage: "Текст",
				},
			})
			const item = notify.state.items[0]
			expect(item.type).toBe(type)
			expect(item.style["--notify-bg"]).toBe(background)
		}
	})
})
