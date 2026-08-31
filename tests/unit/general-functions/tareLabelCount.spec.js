import {
	buildTareLabels,
	getTareLabelCount,
} from "@/general-functions/tareLabelCount"

describe("tareLabelCount", () => {
	test("стандартная тара даёт одну бирку", () => {
		expect(
			getTareLabelCount({
				data_model: { standard_tare: true, article: "321", model: "123" },
			})
		).toBe(1)
	})

	test("нестандартная тара даёт указанное количество", () => {
		expect(
			getTareLabelCount({
				data_model: {
					non_standard_tare: true,
					non_standard_tare_qty: "5",
					article: "321",
				},
			})
		).toBe(5)
	})

	test("buildTareLabels разворачивает бирки по количеству", () => {
		const labels = buildTareLabels([
			{
				id: "1",
				data_model: {
					model: "Модель",
					article: "A-1",
					non_standard_tare: true,
					non_standard_tare_qty: 3,
				},
			},
		])

		expect(labels).toHaveLength(3)
		expect(labels.map(label => label.article)).toEqual(["A-1", "A-1", "A-1"])
		expect(labels[2].index).toBe(3)
		expect(labels[2].total).toBe(3)
	})
})
