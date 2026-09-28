import {
	SHIFT_NUMBERS,
	findFreeSlot,
	findItemConflicts,
	freeShiftNumber,
	itemIntervals,
	nextItemPlacement,
} from "@/general-functions/shiftScheduleIntervals"

const TUE = 2
const WED = 3
const SAT = 6
const SUN = 7

function item(shift, time_start, time_end, days_of_week = null) {
	return { shift, time_start, time_end, days_of_week }
}

// место для смены, добавляемой после последней - как это делает экран
function placeNext(items, minutes = 480) {
	const placement = nextItemPlacement(items[items.length - 1])
	return { placement, slot: findFreeSlot(items, placement.days, placement.timeStart, minutes) }
}

describe("itemIntervals", () => {
	test("смена через полночь занимает хвост следующего дня", () => {
		expect(itemIntervals(item(2, "22:00", "06:00", [TUE]))).toMatchObject([
			{ day: TUE, from: 1440 + 22 * 60, to: 2 * 1440 + 6 * 60 },
		])
	})

	test("переход вс -> пн режется на два интервала", () => {
		expect(itemIntervals(item(3, "22:00", "06:00", [SUN]))).toMatchObject([
			{ day: SUN, from: 6 * 1440 + 22 * 60, to: 7 * 1440 },
			{ day: SUN, from: 0, to: 6 * 60 },
		])
	})

	test("дни не выбраны - смена идёт каждый день", () => {
		expect(itemIntervals(item(1, "08:00", "16:00"))).toHaveLength(7)
	})
})

describe("nextItemPlacement", () => {
	test("смена в пределах дня - тот же день", () => {
		expect(nextItemPlacement(item(1, "08:00", "16:00", [TUE]))).toEqual({ timeStart: "16:00", days: [TUE] })
	})

	test("смена перешла через полночь - следующая уже в следующем дне", () => {
		expect(nextItemPlacement(item(2, "22:00", "06:00", [TUE]))).toEqual({ timeStart: "06:00", days: [WED] })
	})

	test("окончание ровно в 00:00 - тоже следующий день", () => {
		expect(nextItemPlacement(item(2, "16:00", "00:00", [TUE]))).toEqual({ timeStart: "00:00", days: [WED] })
	})

	test("вс переходит в пн, дни остаются отсортированными", () => {
		expect(nextItemPlacement(item(3, "22:00", "06:00", [SAT, SUN]))).toEqual({ timeStart: "06:00", days: [1, SUN] })
	})

	test("«каждый день» остаётся «каждый день»", () => {
		expect(nextItemPlacement(item(3, "22:00", "06:00"))).toEqual({ timeStart: "06:00", days: null })
	})
})

describe("findFreeSlot", () => {
	test("вт 08-16 и вт 22-06: новая смена встаёт в ср с 06:00", () => {
		const { placement, slot } = placeNext([item(1, "08:00", "16:00", [TUE]), item(2, "22:00", "06:00", [TUE])])

		expect(placement.days).toEqual([WED])
		expect(slot).toEqual({ timeStart: "06:00", timeEnd: "14:00" })
	})

	test("вт 08-16, 16-00, 00-08: после ночной 00-08 вторник занят - места нет", () => {
		const { slot } = placeNext([
			item(1, "08:00", "16:00", [TUE]),
			item(2, "16:00", "00:00", [TUE]),
			item(3, "00:00", "08:00", [TUE]),
		])

		expect(slot).toEqual({ blockedBy: { day: TUE, timeStart: "08:00", timeEnd: "16:00" } })
	})

	test("вт 08-16 и 16-00: следующая - ср 00:00-08:00", () => {
		const { placement, slot } = placeNext([item(1, "08:00", "16:00", [TUE]), item(2, "16:00", "00:00", [TUE])])

		expect(placement.days).toEqual([WED])
		expect(slot).toEqual({ timeStart: "00:00", timeEnd: "08:00" })
	})

	test("свободный промежуток короче 8 ч - смена занимает его целиком", () => {
		const items = [item(2, "20:00", "00:00", [TUE]), item(1, "08:00", "16:00", [TUE])]

		expect(placeNext(items).slot).toEqual({ timeStart: "16:00", timeEnd: "20:00" })
	})

	test("место занято - берётся ближайший свободный промежуток вперёд по суткам", () => {
		// после смены 1 (до 12:00) стоит смена 2 до 20:00 - свободно только с 20:00
		const items = [item(2, "12:00", "20:00", [TUE]), item(1, "04:00", "12:00", [TUE])]

		expect(placeNext(items).slot).toEqual({ timeStart: "20:00", timeEnd: "04:00" })
	})

	test("хвост ночной смены предыдущего дня занимает утро", () => {
		// пн 22-06 занимает вт до 06:00, поэтому новая смена во вт встаёт с 06:00, а не с 00:00
		const slot = findFreeSlot([item(3, "22:00", "06:00", [1])], [TUE], "00:00", 480)

		expect(slot).toEqual({ timeStart: "06:00", timeEnd: "14:00" })
	})

	test("«каждый день» 08-16, 16-00, 00-08: неделя распределена полностью", () => {
		const { placement, slot } = placeNext([
			item(1, "08:00", "16:00"),
			item(2, "16:00", "00:00"),
			item(3, "00:00", "08:00"),
		])

		expect(placement.days).toBeNull()
		expect(slot.blockedBy).toMatchObject({ timeStart: "08:00", timeEnd: "16:00" })
	})

	test("после «каждый день» 22-06 следующая - 06:00-14:00, тоже каждый день", () => {
		const { placement, slot } = placeNext([item(3, "22:00", "06:00")])

		expect(placement.days).toBeNull()
		expect(slot).toEqual({ timeStart: "06:00", timeEnd: "14:00" })
	})

	test("«каждый день»: место должно быть свободно во ВСЕ дни - мешает одна суббота", () => {
		const items = [
			item(3, "00:00", "08:00", [SAT]),
			item(1, "08:00", "16:00"),
			item(2, "16:00", "00:00"),
		]

		expect(placeNext(items).slot).toEqual({
			blockedBy: { day: SAT, timeStart: "00:00", timeEnd: "08:00" },
		})
	})

	test("пустой график - место есть всегда", () => {
		expect(findFreeSlot([], null, "08:00", 480)).toEqual({ timeStart: "08:00", timeEnd: "16:00" })
	})

	test("смены с незаполненным временем в расчёте не участвуют", () => {
		const slot = findFreeSlot([item(1, "", "", [TUE])], [TUE], "08:00", 480)

		expect(slot).toEqual({ timeStart: "08:00", timeEnd: "16:00" })
	})
})

describe("findItemConflicts", () => {
	test("смены на одно и то же время в один день пересекаются", () => {
		expect(findItemConflicts([item(1, "08:00", "16:00", [TUE]), item(2, "08:00", "16:00", [TUE])])).toEqual([
			"Смены пересекаются: смена 1 (08:00–16:00) и смена 2 (08:00–16:00) (вт)",
		])
	})

	test("одни и те же часы в разные дни - не пересечение", () => {
		expect(findItemConflicts([item(1, "08:00", "16:00", [WED, SAT]), item(2, "08:00", "16:00", [TUE])])).toEqual([])
	})

	test("встык - не пересечение, в том числе через полночь", () => {
		expect(
			findItemConflicts([
				item(1, "08:00", "16:00", [TUE]),
				item(2, "16:00", "00:00", [TUE]),
				item(3, "00:00", "08:00", [WED]),
			])
		).toEqual([])
	})

	test("хвост ночной смены: ср 05-13 пересекается с вт 22-06, ср 06-14 - нет", () => {
		const night = item(2, "22:00", "06:00", [TUE])

		expect(findItemConflicts([night, item(1, "05:00", "13:00", [WED])])).toHaveLength(1)
		expect(findItemConflicts([night, item(1, "06:00", "14:00", [WED])])).toEqual([])
	})

	test("«каждый день» 22-06 против ср 05-13 и ср 06-14", () => {
		const night = item(3, "22:00", "06:00")

		expect(findItemConflicts([night, item(1, "05:00", "13:00", [WED])])).toHaveLength(1)
		expect(findItemConflicts([night, item(1, "06:00", "14:00", [WED])])).toEqual([])
	})

	test("«каждый день» против смены на конкретный день сравнивается по общему дню", () => {
		expect(findItemConflicts([item(1, "08:00", "16:00"), item(2, "08:00", "16:00", [SAT])])).toEqual([
			"Смены пересекаются: смена 1 (08:00–16:00) и смена 2 (08:00–16:00) (сб)",
		])
	})

	test("один номер смены дважды в один день", () => {
		expect(findItemConflicts([item(1, "08:00", "16:00"), item(1, "16:00", "00:00", [SAT])])).toEqual([
			"Смена 1 задана дважды на сб",
		])
	})

	test("переход вс -> пн пересекается с утренней сменой понедельника", () => {
		expect(findItemConflicts([item(3, "22:00", "06:00", [SUN]), item(1, "05:00", "13:00", [1])])).toHaveLength(1)
	})

	test("номер смены вне 1-3 недопустим, строка нумеруется как на экране", () => {
		expect(
			findItemConflicts([
				item(1, "08:00", "16:00", [WED, SAT]),
				item(2, "", "", [TUE]),
				item(4, "08:00", "16:00", [TUE]),
			])
		).toEqual(["Строка 3: номер смены 4 недопустим - в дне могут быть только смены 1, 2 и 3"])
	})

	test("незаполненные строки пропускаются", () => {
		expect(findItemConflicts([item(1, "08:00", "16:00", [TUE]), item(2, "", "", [TUE])])).toEqual([])
	})
})

describe("freeShiftNumber", () => {
	const numbers = SHIFT_NUMBERS

	test("смен в дне не больше трёх: номера только 1, 2, 3", () => {
		expect(SHIFT_NUMBERS).toEqual([1, 2, 3])
	})

	test("желаемый номер свободен - берётся он", () => {
		expect(freeShiftNumber([item(1, "08:00", "16:00", [TUE])], [TUE], 2, numbers)).toBe(2)
	})

	test("желаемый занят в эти дни - первый свободный", () => {
		const items = [item(1, "08:00", "16:00", [TUE]), item(2, "16:00", "00:00", [TUE])]

		expect(freeShiftNumber(items, [TUE], 2, numbers)).toBe(3)
	})

	test("номер, занятый в другие дни, свободен", () => {
		expect(freeShiftNumber([item(1, "08:00", "16:00", [TUE])], [WED], 1, numbers)).toBe(1)
	})

	test("в дне уже есть смены 1, 2 и 3 - номера для четвёртой нет", () => {
		const items = numbers.map((number) => item(number, `0${number}:00`, `0${number}:30`, [TUE]))

		expect(freeShiftNumber(items, [TUE], 4)).toBeNull()
	})

	test("«каждый день» занимает номер во всех днях", () => {
		const items = [item(1, "08:00", "16:00"), item(2, "16:00", "00:00"), item(3, "00:00", "04:00")]

		expect(freeShiftNumber(items, [SAT], 4)).toBeNull()
	})

	test("после смены 3 следующий номер - первый свободный в эти дни", () => {
		// вт: 1 и 3 заняты -> 2
		const items = [item(1, "08:00", "16:00", [TUE]), item(3, "16:00", "20:00", [TUE])]

		expect(freeShiftNumber(items, [TUE], 4)).toBe(2)
	})
})
