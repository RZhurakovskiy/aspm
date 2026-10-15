/**
 * @file revisionNpHelpers.spec.js
 * @description Чистые функции модуля `revisionNp`: разбор ответов бэкенда и сборка записи для диалога.
 */
import {
	createEmptyRevisionItem,
	extractAreasFromLayouts,
	getFirstLevelParentId,
	groupSecondLevelDefectsByParent,
	toRevisionItem,
	withWorkerFullName,
} from "@/store/modules/revision-np/revisionNpHelpers"

describe("revisionNpHelpers", () => {
	describe("getFirstLevelParentId", () => {
		it.each([
			["id_1lvl"],
			["id1lvl"],
			["id_lvl_1"],
			["defect_1lvl_id"],
			["new_id_defect_1lvl"],
		])("находит родителя в поле %s", field => {
			expect(getFirstLevelParentId({ [field]: 5 })).toBe(5)
		})

		it("возвращает undefined, если родителя нет", () => {
			expect(getFirstLevelParentId({})).toBeUndefined()
			expect(getFirstLevelParentId(null)).toBeUndefined()
		})

		it("не путает id родителя 0 с его отсутствием", () => {
			expect(getFirstLevelParentId({ id_1lvl: 0, id1lvl: 9 })).toBe(0)
		})
	})

	describe("groupSecondLevelDefectsByParent", () => {
		it("группирует по строковому id родителя и пропускает дефекты без родителя", () => {
			const grouped = groupSecondLevelDefectsByParent([
				{ id: 1, id_1lvl: 10 },
				{ id: 2, id_1lvl: 10 },
				{ id: 3, new_id_defect_1lvl: "20" },
				{ id: 4 },
			])

			expect(grouped).toEqual({
				10: [
					{ id: 1, id_1lvl: 10 },
					{ id: 2, id_1lvl: 10 },
				],
				20: [{ id: 3, new_id_defect_1lvl: "20" }],
			})
		})

		it("для пустого списка возвращает пустой объект", () => {
			expect(groupSecondLevelDefectsByParent([])).toEqual({})
		})
	})

	describe("extractAreasFromLayouts", () => {
		it("берёт участки из вложенного массива первого лейаута", () => {
			expect(extractAreasFromLayouts([{ areas: [[{ id: 1 }, { id: 2 }]] }])).toEqual([
				{ id: 1 },
				{ id: 2 },
			])
		})

		it("берёт участки напрямую, если вложенного массива нет", () => {
			expect(extractAreasFromLayouts([{ areas: [{ id: 1 }] }])).toEqual([{ id: 1 }])
		})

		it.each([[null], [[]], [[{}]], [[{ areas: "x" }]]])(
			"для неожиданного ответа %j возвращает пустой список",
			layouts => {
				expect(extractAreasFromLayouts(layouts)).toEqual([])
			}
		)
	})

	it("withWorkerFullName склеивает фамилию и имя, не трогая остальные поля", () => {
		expect(withWorkerFullName([{ id: 1, surname: "Иванов", name: "Иван" }])).toEqual([
			{ id: 1, surname: "Иванов", name: "Иван", fullName: "Иванов Иван" },
		])
	})

	describe("записи для диалога пересмотра", () => {
		it("createEmptyRevisionItem возвращает новый объект при каждом вызове", () => {
			const first = createEmptyRevisionItem()
			first.model = "изменено"

			expect(createEmptyRevisionItem().model).toBe("")
		})

		it("toRevisionItem собирает запись из модели, смены и дефекта", () => {
			const item = toRevisionItem({
				model: {
					id: 3,
					flag_manual: true,
					manual_id_defects_nrft: 91,
					where: "Печь №1",
					id_shift: 55,
					model: "Модель",
					article: "ART-1",
					series_development_color: "#ff0000",
				},
				shift: { shift: 2, title_master: "Иванов", operator: "Петров" },
				defect: {
					id: 21,
					quant: "12",
					defect: "Царапина",
					defect_1lvl: "Механика",
					defect_2lvl: "Поверхность",
				},
				date: "2026-10-14",
			})

			expect(item).toEqual({
				date: "2026-10-14",
				isManual: true,
				defectId: 21,
				revisionId: 3,
				manualDefectNrftId: 91,
				where: "Печь №1",
				shift: "2",
				shiftId: 55,
				master: "Иванов",
				operator: "Петров",
				model: "Модель",
				article: "ART-1",
				defectTitle: "Царапина",
				defectFirstLevelTitle: "Механика",
				defectSecondLevelTitle: "Поверхность",
				seriesColor: "#ff0000",
				quantity: 12,
			})
		})

		it("toRevisionItem подставляет значения по умолчанию, если дефекта и данных смены нет", () => {
			const item = toRevisionItem({ model: {}, shift: { shift: 1 }, date: "2026-10-14" })

			expect(item).toMatchObject({
				shift: "1",
				shiftId: null,
				defectId: null,
				master: "",
				operator: "",
				defectTitle: "",
				seriesColor: "#6f757c",
				quantity: 0,
			})
		})

		it("оператор берётся из id_operator_jss, если оператора по имени нет", () => {
			const item = toRevisionItem({
				model: {},
				shift: { shift: 1, id_operator_jss: 501 },
				date: "d",
			})

			expect(item.operator).toBe(501)
		})
	})
})
