import {
	buildTareLabels,
	getStandardTareQty,
	tareModelKey,
} from "@/general-functions/tareLabelCount"

const inWork = (id, dataModel) => ({ model_work_id: id, data_model: dataModel })

describe("tareLabelCount", () => {
	test("стандартная тара — штук в таре из справочника артикула", () => {
		expect(getStandardTareQty(inWork(1, { standard_tare_qty: 40 }))).toBe(40)
		expect(getStandardTareQty(inWork(1, { standard_tare_qty: "12" }))).toBe(12)
	})

	test("стандартная тара не задана — null", () => {
		expect(getStandardTareQty(inWork(1, { standard_tare_qty: null }))).toBeNull()
		expect(getStandardTareQty(inWork(1, {}))).toBeNull()
		expect(getStandardTareQty(inWork(1, { standard_tare_qty: 0 }))).toBeNull()
	})

	test("стандартная тара: по бирке на модель в наработке, количество из справочника", () => {
		const labels = buildTareLabels(
			[
				inWork(7, { model: "Модель А", article: "A-1", standard_tare_qty: 40 }),
				inWork(8, { model: "Модель Б", article: "B-2", standard_tare_qty: null }),
			],
			"standard"
		)

		expect(labels).toEqual([
			{ key: "7", article: "A-1", model: "Модель А", qty: 40 },
			{ key: "8", article: "B-2", model: "Модель Б", qty: null },
		])
	})

	test("нестандартная тара: количество вводит оператор, справочник не используется", () => {
		const models = [
			inWork(7, { model: "Модель А", article: "A-1", standard_tare_qty: 40 }),
			inWork(8, { model: "Модель Б", article: "B-2" }),
		]

		const labels = buildTareLabels(models, "non_standard", { 7: "15" })

		expect(labels.map(label => label.qty)).toEqual([15, null])
	})

	test("нестандартная тара: неверный ввод не считается количеством", () => {
		const models = [inWork(7, { article: "A-1" })]
		for (const bad of ["", "0", "-3", "1.5", "abc"]) {
			expect(buildTareLabels(models, "non_standard", { 7: bad })[0].qty).toBeNull()
		}
	})

	test("ключ модели: model_work_id, иначе id, иначе индекс", () => {
		expect(tareModelKey({ model_work_id: 5, id: 9 }, 0)).toBe("5")
		expect(tareModelKey({ id: 9 }, 0)).toBe("9")
		expect(tareModelKey({}, 3)).toBe("3")
	})

	test("нет моделей — нет бирок", () => {
		expect(buildTareLabels([], "standard")).toEqual([])
		expect(buildTareLabels(undefined, "non_standard")).toEqual([])
	})
})
