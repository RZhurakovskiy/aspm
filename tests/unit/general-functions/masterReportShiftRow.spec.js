import {
	findDayRow,
	findShiftRow,
	getIsoWeekAndYear,
	resolveMasterReportShiftRow,
	toLocalYmd,
} from "@/general-functions/masterReportShiftRow"

describe("masterReportShiftRow", () => {
	it("getIsoWeekAndYear: 5 марта 2026 — ISO-неделя 10", () => {
		expect(getIsoWeekAndYear(new Date(2026, 2, 5))).toEqual({
			week: 10,
			year: 2026,
		})
	})

	it("toLocalYmd и findDayRow сравнивают календарный день", () => {
		expect(toLocalYmd("2026-03-05T20:00:00")).toBe("2026-03-05")
		expect(
			findDayRow(
				[{ id: "d1", date: "2026-03-05T00:00:00" }],
				"2026-03-05T12:00:00"
			)?.id
		).toBe("d1")
	})

	it("findShiftRow сравнивает id как строки", () => {
		expect(findShiftRow([{ id: 42, time_downtime: 1 }], "42")?.time_downtime).toBe(
			1
		)
	})

	it("resolveMasterReportShiftRow: при dayId ходит только в смены дня", async () => {
		const api = {
			getShiftsForDay: jest.fn().mockResolvedValue([
				{ id: "s1", time_downtime: "15947 / 0", time_downtime_plan: "17326 / 0" },
			]),
			getShiftsForDayByDate: jest.fn(),
			getWeeks: jest.fn(),
			getDaysForWeek: jest.fn(),
		}

		const row = await resolveMasterReportShiftRow(api, {
			shiftId: "s1",
			areaId: "area-1",
			dayId: "day-1",
			shiftDate: "2026-03-05",
		})

		expect(row.time_downtime).toBe("15947 / 0")
		expect(api.getShiftsForDay).toHaveBeenCalledWith({
			dayId: "day-1",
			areaId: "area-1",
		})
		expect(api.getWeeks).not.toHaveBeenCalled()
		expect(api.getShiftsForDayByDate).not.toHaveBeenCalled()
	})

	it("resolveMasterReportShiftRow: без dayId ищет день через ISO-неделю", async () => {
		const api = {
			getShiftsForDayByDate: jest.fn().mockRejectedValue(new Error("no date")),
			getWeeks: jest.fn().mockResolvedValue([{ id: "w10", week: 10 }]),
			getDaysForWeek: jest.fn().mockResolvedValue([
				{ id: "d1", date: "2026-03-05" },
			]),
			getShiftsForDay: jest.fn().mockResolvedValue([
				{ id: "s1", time_downtime: "15947 / 0" },
			]),
		}

		const row = await resolveMasterReportShiftRow(api, {
			shiftId: "s1",
			areaId: "area-1",
			shiftDate: "2026-03-05",
		})

		expect(row).toEqual({ id: "s1", time_downtime: "15947 / 0" })
		expect(api.getWeeks).toHaveBeenCalledWith({
			areaId: "area-1",
			year: 2026,
		})
		expect(api.getDaysForWeek).toHaveBeenCalledWith({
			weekId: "w10",
			areaId: "area-1",
		})
	})
})
