import {
	classifyDowntimeKind,
	extractShiftDowntimeSources,
	formatDowntimeMinutes,
	parseDowntimeMinutes,
	sumMasterReportDowntimeRows,
	sumShiftDowntimeTotals,
	totalsFromMasterReportShiftRow,
} from "@/general-functions/sumShiftDowntimeTotals"

const nonBorTypes = [
	{ title: "(Плановый) Регламентные Перерывы", value: "plan-break" },
	{ title: "(Плановый) ППР", value: "plan-ppr" },
	{
		title: "(Внеплановый) Технический простой мин.",
		value: "unplan-tech",
	},
	{ title: "(Внеплановый) Прочее", value: "unplan-other" },
]

const nonBorMap = {
	"plan-break": { apiTitle: "reglament_break" },
	"plan-ppr": { apiTitle: "ppr" },
	"unplan-tech": { apiTitle: "maitanence_dt" },
	"unplan-other": { apiTitle: "another" },
}

describe("sumShiftDowntimeTotals", () => {
	it("parseDowntimeMinutes: пустые и прочерки — 0", () => {
		expect(parseDowntimeMinutes("-")).toBe(0)
		expect(parseDowntimeMinutes(null)).toBe(0)
		expect(parseDowntimeMinutes("")).toBe(0)
		expect(parseDowntimeMinutes("12.5")).toBe(12.5)
		expect(parseDowntimeMinutes("15947 / 0")).toBe(15947)
		expect(parseDowntimeMinutes("114 / 568")).toBe(682)
	})

	it("classifyDowntimeKind: плановый по префиксу и названию Bor", () => {
		expect(classifyDowntimeKind("(Плановый) ППР")).toBe("planned")
		expect(classifyDowntimeKind("Плановый простой")).toBe("planned")
		expect(
			classifyDowntimeKind("(Внеплановый) Технический простой мин.")
		).toBe("unplanned")
	})

	it("суммирует плановые и неплановые без разбивки по видам и колонкам итогов", () => {
		const totals = sumShiftDowntimeTotals(
			[
				{
					reglament_break: 10,
					ppr: 5,
					maitanence_dt: 3,
					another: 1,
				},
				{
					reglament_break: "-",
					ppr: 2.5,
					maitanence_dt: 4,
					another: 0,
				},
			],
			{ types: nonBorTypes, map: nonBorMap }
		)

		expect(totals.planned).toBe(17.5)
		expect(totals.unplanned).toBe(8)
	})

	it("добавляет пропускные формы к неплановым", () => {
		const totals = sumShiftDowntimeTotals(
			[{ another: 1, another_setup: 2, another_setting: 3 }],
			{ types: nonBorTypes, map: nonBorMap }
		)
		expect(totals.unplanned).toBe(6)
	})

	it("extractShiftDowntimeSources предпочитает агрегаты таблицы смены", () => {
		expect(
			extractShiftDowntimeSources({
				total_result_refract: [{ ppr: 1 }],
				result_refract: [{ ppr: 99 }],
			})
		).toEqual([{ ppr: 1 }])
	})

	it("formatDowntimeMinutes", () => {
		expect(formatDowntimeMinutes(null)).toBe("—")
		expect(formatDowntimeMinutes(10)).toBe("10 мин")
		expect(formatDowntimeMinutes(10.5)).toBe("10.5 мин")
	})

	it("sumMasterReportDowntimeRows складывает time_downtime из отчёта мастера", () => {
		expect(
			sumMasterReportDowntimeRows([
				{ time_downtime: "15947 / 0" },
				{ time_downtime: 211 },
			])
		).toBe(16158)
	})

	it("totalsFromMasterReportShiftRow берёт ячейки строки смены, а не сумму событий", () => {
		expect(
			totalsFromMasterReportShiftRow({
				time_downtime_plan: "17326 / 0",
				time_downtime: "15947 / 0",
			})
		).toEqual({ planned: 17326, unplanned: 15947 })
		expect(totalsFromMasterReportShiftRow(null)).toEqual({
			planned: null,
			unplanned: null,
		})
	})
})
