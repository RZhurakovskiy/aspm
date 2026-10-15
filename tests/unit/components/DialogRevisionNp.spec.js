/**
 * @file DialogRevisionNp.spec.js
 * @description Диалог «Пересмотр НП»: данные записи и справочники дефектов берутся из Vuex-модуля `revisionNp`,
 * форма (годное, строки брака, мастер, комментарий) локальная. Проверяются правила кнопки «сохранить»,
 * отправка, строки брака, выбор дефектов 1 и 2 уровня, открытие и закрытие.
 */
import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"

import DialogRevisionNp from "@/components/revision-np/DialogRevisionNp.vue"
import { createEmptyRevisionItem } from "@/store/modules/revision-np/revisionNpHelpers"

const localVue = createLocalVue()
localVue.use(Vuex)

let submitRevision
let closeRevisionDialog

function createStore(state = {}) {
	submitRevision = jest.fn()
	closeRevisionDialog = jest.fn()
	return new Vuex.Store({
		modules: {
			revisionNp: {
				namespaced: true,
				state: {
					isRevisionDialogOpen: true,
					revisionItem: { ...createEmptyRevisionItem(), quantity: 10, shiftId: 55 },
					workers: [{ id: 77, fullName: "Иванов Иван" }],
					defectsFirstLevel: [{ id: 1, title: "Механика" }],
					defectsSecondLevelByParentId: {
						1: [
							{ id: 10, title: "Царапина", id_1lvl: 1 },
							{ id: 11, title: "Скол", defect_1lvl_id: 1 },
						],
						2: [{ id: 20, title: "Течь", id_1lvl: 2 }],
					},
					...state,
				},
				actions: { submitRevision, closeRevisionDialog },
			},
		},
	})
}

function mountDialog(state, mocks = {}) {
	const store = createStore(state)
	const wrapper = shallowMount(DialogRevisionNp, { localVue, store, mocks })
	return { wrapper, store }
}

const readyToSave = { localWorker: 77, localOkProductsQuantity: 6 }

describe("DialogRevisionNp: кнопка «сохранить»", () => {
	it("выключена, пока не выбран мастер и не введено, что пересмотрено", () => {
		const { wrapper } = mountDialog()

		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)
	})

	it("включается, когда есть мастер и годное в пределах остатка", async () => {
		const { wrapper } = mountDialog()

		await wrapper.setData(readyToSave)

		expect(wrapper.vm.isSaveButtonDisabled).toBe(false)
		expect(wrapper.vm.reviewedQuantity).toBe(6)
		expect(wrapper.vm.remainingQuantity).toBe(4)
	})

	it.each([[-1], [11], ["abc"]])("выключена при годном %p", async okQuantity => {
		const { wrapper } = mountDialog()

		await wrapper.setData({ localWorker: 77, localOkProductsQuantity: okQuantity })

		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)
	})

	it("выключена без мастера, даже если количество верное", async () => {
		const { wrapper } = mountDialog()

		await wrapper.setData({ localWorker: "", localOkProductsQuantity: 6 })

		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)
	})

	it("суммирует годное и брак, превышение остатка блокирует сохранение", async () => {
		const { wrapper } = mountDialog()
		await wrapper.setData({
			...readyToSave,
			nokItems: [{ quantity: "5", category1lvl: "1", category: "10", npNrft: "НП" }],
		})

		expect(wrapper.vm.reviewedQuantity).toBe(11)
		expect(wrapper.vm.remainingQuantity).toBe(-1)
		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)
	})

	it("строка брака с количеством требует дефекты и тип НП/брак", async () => {
		const { wrapper } = mountDialog()
		await wrapper.setData({
			localWorker: 77,
			localOkProductsQuantity: 5,
			nokItems: [{ quantity: "2", category1lvl: "1", category: null, npNrft: "" }],
		})
		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)

		await wrapper.setData({
			nokItems: [{ quantity: "2", category1lvl: "1", category: "10", npNrft: "НП" }],
		})
		expect(wrapper.vm.isSaveButtonDisabled).toBe(false)
	})

	it("отрицательное количество брака блокирует сохранение", async () => {
		const { wrapper } = mountDialog()
		await wrapper.setData({
			...readyToSave,
			nokItems: [{ quantity: "-2", category1lvl: null, category: null, npNrft: "" }],
		})

		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)
	})

	it("правила полей возвращают текст ошибки или true", () => {
		const { wrapper } = mountDialog()
		const [reviewerRule] = wrapper.vm.reviewerRules
		const [okRule] = wrapper.vm.okQuantityRules

		expect(reviewerRule("")).toBe("Выберите кто пересмотрел")
		expect(reviewerRule(77)).toBe(true)
		expect(okRule("")).toBe(true)
		expect(okRule(-1)).toBe("Годного должно быть 0 или больше")
		expect(okRule(11)).toBe("Значение не должно превышать 10")
		expect(okRule(5)).toBe(true)
	})
})

describe("DialogRevisionNp: отправка", () => {
	it("отправляет пересмотр в store и сразу очищает поля, чтобы нельзя было нажать повторно", async () => {
		const { wrapper } = mountDialog()
		const nokItems = [
			{ quantity: "2", category1lvl: "1", category: "10", npNrft: "НП" },
		]
		await wrapper.setData({
			localWorker: 77,
			localOkProductsQuantity: 4,
			localComment: "ок",
			nokItems,
		})

		wrapper.vm.submitReview()

		expect(submitRevision.mock.calls[0][1]).toEqual({
			reviewedQuantity: 6,
			okQuantity: 4,
			scrapItems: nokItems,
			editorId: 77,
			comment: "ок",
		})
		expect(wrapper.vm.localWorker).toBe("")
		expect(wrapper.vm.localOkProductsQuantity).toBe(null)
		expect(wrapper.vm.localComment).toBe(null)
		expect(wrapper.vm.isSaveButtonDisabled).toBe(true)

		wrapper.vm.submitReview()
		expect(submitRevision).toHaveBeenCalledTimes(1)
	})

	it("ничего не отправляет, пока форма невалидна", () => {
		const { wrapper } = mountDialog()

		wrapper.vm.submitReview()

		expect(submitRevision).not.toHaveBeenCalled()
	})
})

describe("DialogRevisionNp: строки брака и дефекты", () => {
	it("добавляет и удаляет строки брака", () => {
		const { wrapper } = mountDialog()
		expect(wrapper.vm.nokItems).toHaveLength(1)

		wrapper.vm.addNokItem()
		expect(wrapper.vm.nokItems).toHaveLength(2)
		expect(wrapper.vm.nokItems[1]).toEqual({
			quantity: "",
			category1lvl: null,
			category: null,
			npNrft: "",
		})

		wrapper.vm.removeNokItem(0)
		expect(wrapper.vm.nokItems).toHaveLength(1)
	})

	it("дефекты 2 уровня: без выбранного родителя — все, с родителем — только его", () => {
		const { wrapper } = mountDialog()

		expect(wrapper.vm.getSecondLevelOptions(null).map(defect => defect.id)).toEqual([10, 11, 20])
		expect(wrapper.vm.getSecondLevelOptions("1").map(defect => defect.id)).toEqual([10, 11])
		expect(wrapper.vm.getSecondLevelOptions(2).map(defect => defect.id)).toEqual([20])
	})

	it("смена дефекта 1 уровня сбрасывает выбранный дефект 2 уровня", () => {
		const { wrapper } = mountDialog()
		const row = { quantity: "1", category1lvl: "1", category: "10", npNrft: "" }

		wrapper.vm.onChangeLevel1(row)

		expect(row.category).toBe(null)
	})

	it("выбор дефекта 2 уровня подставляет его родителя на 1 уровне", () => {
		const { wrapper } = mountDialog()
		const row = { quantity: "1", category1lvl: null, category: null, npNrft: "" }

		wrapper.vm.onChangeLevel2(row, 20)

		expect(row.category1lvl).toBe("2")
		expect(row.category).toBe("20")
	})

	it("выбор дефекта 2 уровня принимает и объект с id", () => {
		const { wrapper } = mountDialog()
		const row = { quantity: "1", category1lvl: "1", category: null, npNrft: "" }

		wrapper.vm.onChangeLevel2(row, { id: 11 })

		expect(row.category1lvl).toBe("1")
		expect(row.category).toBe("11")
	})

	it("если у дефекта 2 уровня не найден родитель, строка не меняется", () => {
		const { wrapper } = mountDialog()
		const row = { quantity: "1", category1lvl: "1", category: "10", npNrft: "" }

		wrapper.vm.onChangeLevel2(row, 999)

		expect(row).toEqual({ quantity: "1", category1lvl: "1", category: "10", npNrft: "" })
	})
})

describe("DialogRevisionNp: открытие и закрытие", () => {
	it("отмена закрывает диалог через store и очищает форму", async () => {
		const { wrapper } = mountDialog()
		await wrapper.setData({ ...readyToSave, localComment: "текст" })
		wrapper.vm.addNokItem()

		wrapper.vm.closeDialog()

		expect(closeRevisionDialog).toHaveBeenCalledTimes(1)
		expect(wrapper.vm.localWorker).toBe("")
		expect(wrapper.vm.localOkProductsQuantity).toBe(null)
		expect(wrapper.vm.localComment).toBe("")
		expect(wrapper.vm.nokItems).toHaveLength(1)
	})

	it("закрытие самим v-dialog (Esc, клик вне окна) тоже идёт через store", () => {
		const { wrapper } = mountDialog()

		wrapper.vm.onDialogInput(false)
		wrapper.vm.onDialogInput(true)

		expect(closeRevisionDialog).toHaveBeenCalledTimes(1)
	})

	it("при каждом открытии форма начинается с чистого листа", async () => {
		const { wrapper, store } = mountDialog({ isRevisionDialogOpen: false })
		await wrapper.setData({ ...readyToSave, localComment: "старый" })
		wrapper.vm.addNokItem()

		store.state.revisionNp.isRevisionDialogOpen = true
		await wrapper.vm.$nextTick()

		expect(wrapper.vm.localWorker).toBe("")
		expect(wrapper.vm.localComment).toBe("")
		expect(wrapper.vm.nokItems).toHaveLength(1)
	})

	it("переход в смену ведёт на интерфейс смены и недоступен без id смены", () => {
		const push = jest.fn()
		const { wrapper } = mountDialog(undefined, { $router: { push } })

		wrapper.vm.goToShift()
		expect(push).toHaveBeenCalledWith(
			"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/55"
		)

		const withoutShift = mountDialog(
			{ revisionItem: { ...createEmptyRevisionItem(), shiftId: null } },
			{ $router: { push } }
		)
		push.mockClear()
		withoutShift.wrapper.vm.goToShift()
		expect(push).not.toHaveBeenCalled()
	})
})
