import { formatScheduleRange } from "@/general-functions/shiftScheduleRange"

describe("formatScheduleRange", () => {
	test("границы смены по графику - в местном времени браузера", () => {
		// строим моменты от местного времени, чтобы тест не зависел от пояса машины
		const start = new Date(2026, 8, 22, 22, 0).toISOString()
		const end = new Date(2026, 8, 23, 6, 5).toISOString()

		expect(
			formatScheduleRange({ shift_schedule_datetime_start: start, shift_schedule_datetime_end: end })
		).toBe("22:00–06:05")
	})

	test("смена не под графиком или мусор в датах - пустая строка", () => {
		expect(formatScheduleRange({})).toBe("")
		expect(formatScheduleRange(null)).toBe("")
		expect(
			formatScheduleRange({ shift_schedule_datetime_start: "не дата", shift_schedule_datetime_end: "x" })
		).toBe("")
		expect(
			formatScheduleRange({ shift_schedule_datetime_start: new Date().toISOString(), shift_schedule_datetime_end: null })
		).toBe("")
	})
})
