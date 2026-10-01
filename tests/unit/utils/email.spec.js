import { isValidEmail } from "@/utils/email"

describe("isValidEmail", () => {
	it("принимает обычные адреса и игнорирует пробелы по краям", () => {
		expect(isValidEmail("test-andon@example.com")).toBe(true)
		expect(isValidEmail("a.b+c@sub.domain.ru")).toBe(true)
		expect(isValidEmail("  user@mail.ru  ")).toBe(true)
	})

	it("отклоняет адрес с двумя «@» (случай «склеенных» адресов)", () => {
		expect(isValidEmail("test-andon@example.comtest-andon@example.com")).toBe(false)
		expect(isValidEmail("a@b.com@c.com")).toBe(false)
	})

	it("отклоняет неполные и пустые значения", () => {
		expect(isValidEmail("abc")).toBe(false)
		expect(isValidEmail("a@b")).toBe(false)
		expect(isValidEmail("a@b.")).toBe(false)
		expect(isValidEmail("@mail.ru")).toBe(false)
		expect(isValidEmail("")).toBe(false)
		expect(isValidEmail("   ")).toBe(false)
		expect(isValidEmail(null)).toBe(false)
		expect(isValidEmail(undefined)).toBe(false)
	})

	it("отклоняет адреса с пробелами внутри", () => {
		expect(isValidEmail("us er@mail.ru")).toBe(false)
	})
})
