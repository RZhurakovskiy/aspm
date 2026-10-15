/**
 * @file terminology.spec.js
 * @description Названия «несоответствующая продукция»: на Бору остаются прежние «НП» и «NRFT»,
 * на остальных площадках подставляется полная формулировка.
 */
let mockLocation = "Bor"
jest.mock("@/config/appEnv", () => ({
	get BASE_LOCATION() {
		return mockLocation
	},
}))

import { getTerms, labelForNpType } from "@/constants/terminology"

describe("terminology: Бор", () => {
	beforeEach(() => {
		mockLocation = "Bor"
	})

	it("все формулировки равны прежним надписям Бора", () => {
		expect(getTerms()).toEqual({
			nom: "НП",
			nomCap: "НП",
			gen: "НП",
			nrftUpper: "NRFT",
			nrftGen: "NRFT",
			manual: "Ручной НП",
			absent: "НП отсутствуют",
		})
	})

	it("значение «НП» остаётся «НП», другие значения не меняются", () => {
		expect(labelForNpType("НП")).toBe("НП")
		expect(labelForNpType("Брак")).toBe("Брак")
	})
})

describe.each(["Jss", "Klg", ""])("terminology: площадка %p (не Бор)", location => {
	beforeEach(() => {
		mockLocation = location
	})

	it("использует полную формулировку в нужном падеже", () => {
		const terms = getTerms()

		expect(terms.nom).toBe("несоответствующая продукция")
		expect(terms.nomCap).toBe("Несоответствующая продукция")
		expect(terms.gen).toBe("несоответствующей продукции")
		expect(terms.nrftUpper).toBe("НЕСООТВЕТСТВУЮЩАЯ ПРОДУКЦИЯ")
		expect(terms.nrftGen).toBe("несоответствующей продукции")
	})

	it("фразы с согласованием заданы целиком", () => {
		expect(getTerms().manual).toBe("Ручная несоответствующая продукция")
		expect(getTerms().absent).toBe("Несоответствующая продукция отсутствует")
	})

	it("не содержит прежних сокращений", () => {
		const text = Object.values(getTerms()).join(" ")

		expect(text).not.toMatch(/\bНП\b|NRFT|Ремонт|РЕМОНТ/)
	})

	it("значение «НП» из данных показывается полной формулировкой, «Брак» остаётся", () => {
		expect(labelForNpType("НП")).toBe("Несоответствующая продукция")
		expect(labelForNpType("Брак")).toBe("Брак")
	})
})

it("площадка читается при каждом вызове", () => {
	mockLocation = "Bor"
	expect(getTerms().nom).toBe("НП")

	mockLocation = "Jss"
	expect(getTerms().nom).toBe("несоответствующая продукция")
})
