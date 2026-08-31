import {
	applySavedDowntimeTypeOrder,
	readSavedDowntimeTypeOrder,
	writeSavedDowntimeTypeOrder,
} from "@/general-functions/downtimeTypesOrder"

describe("downtimeTypesOrder", () => {
	beforeEach(() => {
		localStorage.clear()
	})

	it("applySavedDowntimeTypeOrder ставит известные id первыми, новые — в конец", () => {
		const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
		expect(applySavedDowntimeTypeOrder(items, ["3", "1"])).toEqual([
			{ id: 3 },
			{ id: 1 },
			{ id: 2 },
		])
	})

	it("write/read сохраняют порядок id участка", () => {
		writeSavedDowntimeTypeOrder("14", [{ id: 5 }, { id: 7 }])
		expect(readSavedDowntimeTypeOrder("14")).toEqual(["5", "7"])
	})
})
