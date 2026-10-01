import { createLocalVue } from "@vue/test-utils"
import notifyPlugin, { notify, toText } from "@/utils/notify"
import { getNextOverlayZIndex } from "@/utils/overlayZIndex"

describe("notify", () => {
	beforeEach(() => {
		jest.useFakeTimers()
		notify.clear()
		notify.configure({
			position: "bottom-right",
			timeouts: { success: 3000, info: 4000, warning: 5000, error: 7000 },
			maxVisible: 5,
		})
	})

	afterEach(() => {
		notify.clear()
		jest.useRealTimers()
	})

	it("показывает уведомление нужного типа с текстом", () => {
		notify.success("Сохранено")
		notify.error("Ошибка")

		expect(notify.state.items.map(i => [i.type, i.message])).toEqual([
			["success", "Сохранено"],
			["error", "Ошибка"],
		])
	})

	it("тип по умолчанию - info, неизвестный тип приводится к info", () => {
		notify.show("Текст")
		notify.show("Текст 2", { type: "странный" })
		expect(notify.state.items.map(i => i.type)).toEqual(["info", "info"])
	})

	it("автоматически скрывает по таймауту типа: ошибка живёт дольше успеха", () => {
		notify.success("ok")
		notify.error("fail")

		jest.advanceTimersByTime(3000)
		expect(notify.state.items.map(i => i.type)).toEqual(["error"])

		jest.advanceTimersByTime(4000)
		expect(notify.state.items).toHaveLength(0)
	})

	it("timeout: 0 не скрывает автоматически, свой timeout перекрывает значение по умолчанию", () => {
		notify.info("постоянное", { timeout: 0 })
		notify.success("короткое", { timeout: 500 })

		jest.advanceTimersByTime(60000)
		expect(notify.state.items.map(i => i.message)).toEqual(["постоянное"])
	})

	it("dismiss убирает уведомление и снимает таймер", () => {
		const id = notify.success("ok")
		notify.dismiss(id)
		expect(notify.state.items).toHaveLength(0)
		expect(() => jest.advanceTimersByTime(10000)).not.toThrow()
	})

	it("пустой текст не показывается и не возвращает id", () => {
		expect(notify.error("")).toBeNull()
		expect(notify.error("   ")).toBeNull()
		expect(notify.error(undefined)).toBeNull()
		expect(notify.state.items).toHaveLength(0)
	})

	it("свои цвета попадают в стиль уведомления", () => {
		notify.show("цвет", { background: "#7b1fa2", color: "#fff" })
		expect(notify.state.items[0].style).toEqual({
			"--notify-bg": "#7b1fa2",
			"--notify-color": "#fff",
		})
	})

	it("позиция по умолчанию меняется через configure, неверная позиция игнорируется", () => {
		notify.configure({ position: "top-center" })
		notify.show("a")
		notify.show("b", { position: "нет-такой" })
		notify.show("c", { position: "bottom-left" })
		expect(notify.state.items.map(i => i.position)).toEqual([
			"top-center",
			"top-center",
			"bottom-left",
		])
	})

	it("ограничивает число видимых в одном углу: вытесняются самые старые", () => {
		notify.configure({ maxVisible: 3 })
		;["1", "2", "3", "4", "5"].forEach(text => notify.info(text, { timeout: 0 }))
		expect(notify.state.items.map(i => i.message)).toEqual(["3", "4", "5"])
	})

	it("z-index выше уже выданного диалогам", () => {
		const dialogZIndex = getNextOverlayZIndex()
		notify.success("ok")
		expect(notify.state.zIndex).toBeGreaterThan(dialogZIndex)
	})

	describe("toText", () => {
		it("приводит строки, ошибки, объекты и массивы к тексту", () => {
			expect(toText("строка")).toBe("строка")
			expect(toText(new Error("сбой"))).toBe("сбой")
			expect(toText({ message: "из объекта" })).toBe("из объекта")
			expect(toText(["один", "два"])).toBe("один. два")
			expect(toText(42)).toBe("42")
			expect(toText({})).toBe("")
			expect(toText(null)).toBe("")
		})
	})

	describe("плагин: $notify и совместимый $toast", () => {
		it("$toast.success/error/warning/info работают как вызовы notify", () => {
			const localVue = createLocalVue()
			localVue.use(notifyPlugin)
			const toast = localVue.prototype.$toast

			toast.success("a")
			toast.error("b")
			toast.warning("c")
			toast.info("d")
			toast("e", { type: "error" })

			expect(notify.state.items.map(i => [i.type, i.message])).toEqual([
				["success", "a"],
				["error", "b"],
				["warning", "c"],
				["info", "d"],
				["error", "e"],
			])
			expect(localVue.prototype.$notify).toBe(notify)
		})
	})
})
