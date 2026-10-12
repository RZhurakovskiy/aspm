import { Mark3Label } from "@/utils/mark3/mark3Label"

const fields = (over = {}) => ({
	plant: "MS Automotiv Nyzhniy Novgorod",
	label_number: "2001",
	sap_number: "30232688 00",
	part_name: "Бампер",
	customer_article: "2803104XKN61A8T",
	quantity: "40",
	package_count: "0",
	package_type: "—",
	produced_at: "12/10/26 14:11",
	operator: "31",
	...over,
})

describe("Mark3Label.validate", () => {
	test("по умолчанию все штрихкод-поля обязательны (страница /LabelPrint)", () => {
		expect(() => Mark3Label.validate(fields({ customer_article: "" }))).toThrow(
			"Артикул заказчика: обязательное поле"
		)
		expect(() => Mark3Label.validate(fields({ customer_article: "—" }))).toThrow(
			"только латиница"
		)
	})

	test("необязательное штрихкод-поле: прочерк или пусто → «—» без штрихкода", () => {
		for (const dash of ["", "-", "—"]) {
			const clean = Mark3Label.validate(fields({ customer_article: dash }), ["customer_article"])
			expect(clean.customer_article).toBe("—")
		}
	})

	test("необязательное поле со значением проверяется как штрихкод", () => {
		expect(() =>
			Mark3Label.validate(fields({ customer_article: "Кириллица" }), ["customer_article"])
		).toThrow("только латиница")
	})

	test("SAP номер и номер этикетки остаются обязательными", () => {
		expect(() =>
			Mark3Label.validate(fields({ sap_number: "" }), ["customer_article"])
		).toThrow("SAP номер")
	})
})
