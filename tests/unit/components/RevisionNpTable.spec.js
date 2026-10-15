/**
 * @file RevisionNpTable.spec.js
 * @description Таблица журнала НП: история пересмотров читается из Vuex-модуля `revisionNp`,
 * кнопка «Пересмотр» открывает диалог через store, записи с одним `revision_np_id` собираются в группы.
 */
import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"

import RevisionNpTable from "@/components/revision-np/RevisionNpTable.vue"

const localVue = createLocalVue()
localVue.use(Vuex)

let fetchHistory
let openRevisionDialog

function createStore(state = {}) {
	fetchHistory = jest.fn()
	openRevisionDialog = jest.fn()
	return new Vuex.Store({
		modules: {
			revisionNp: {
				namespaced: true,
				state: {
					historyByRevisionId: {},
					historyLoadingByRevisionId: {},
					...state,
				},
				actions: { fetchHistory, openRevisionDialog },
			},
		},
	})
}

const model = { id: 3, model: "Модель", article: "ART-1" }
const shift = { shift: 2, title_master: "Иванов", id_operator_jss: 501 }

const journalDays = [
	{
		date: "2026-10-14",
		shift: [
			{
				...shift,
				model: [
					{
						...model,
						defects: [
							{ id: 21, quant: 10, revision_np_id: 100, defect: "Царапина" },
							{ id: 22, quant: 4, revision_np_id: 100, defect: "Скол" },
							{ id: 23, quant: 2, revision_np_id: 200, defect: "Течь" },
							{ id: 24, quant: 1 },
						],
					},
				],
			},
		],
	},
]

function mountTable(state, propsData = {}) {
	const store = createStore(state)
	const wrapper = shallowMount(RevisionNpTable, {
		localVue,
		store,
		propsData: { dataModel: journalDays, ...propsData },
		// кнопка истории не нужна, проверяется только таблица
		stubs: { RevisionHistoryButton: { template: "<div />" } },
	})
	return { wrapper, store }
}

describe("RevisionNpTable", () => {
	it("при открытии подгружает историю для каждой записи с revision_np_id", () => {
		mountTable()

		expect(fetchHistory.mock.calls.map(call => call[1])).toEqual([100, 100, 200])
	})

	it("при смене данных подгружает историю заново", async () => {
		const { wrapper } = mountTable()
		fetchHistory.mockClear()

		await wrapper.setProps({
			dataModel: [
				{
					date: "2026-10-15",
					shift: [{ ...shift, model: [{ ...model, defects: [{ id: 31, revision_np_id: 300 }] }] }],
				},
			],
		})

		expect(fetchHistory.mock.calls.map(call => call[1])).toEqual([300])
	})

	it("количества берутся из истории, а пока её нет — из записи", () => {
		const { wrapper } = mountTable({
			historyByRevisionId: {
				100: { history: { qty_total_initial: 14, qty_ok_total: 9, qty_scrap_total: 5 } },
			},
		})

		const loaded = { revision_np_id: 100, quant: 10 }
		const notLoaded = { revision_np_id: 999, quant: 7 }

		expect([wrapper.vm.getTotal(loaded), wrapper.vm.getOk(loaded), wrapper.vm.getScrap(loaded)]).toEqual([14, 9, 5])
		expect([wrapper.vm.getTotal(notLoaded), wrapper.vm.getOk(notLoaded), wrapper.vm.getScrap(notLoaded)]).toEqual([7, 0, 0])
	})

	it("дефекты с одним revision_np_id собираются в одну группу, порядок сохраняется", () => {
		const { wrapper } = mountTable()

		const groups = wrapper.vm.getDefectGroups(journalDays[0].shift[0].model[0].defects)

		expect(groups.map(group => group.items.map(defect => defect.id))).toEqual([
			[21, 22],
			[23],
			[24],
		])
		expect(groups.map(group => group.hasRevision)).toEqual([true, true, false])
	})

	it("«Пересмотр» открывает диалог через store с данными смены, мастера и дефекта", () => {
		const { wrapper } = mountTable()
		const defect = {
			id: 21,
			quant: "10",
			defect: "Царапина",
			defect_1lvl: "Механика",
			defect_2lvl: "Поверхность",
		}

		wrapper.vm.openRevision(model, shift, defect, "2026-10-14")

		expect(openRevisionDialog.mock.calls[0][1]).toEqual({
			journalEntry: {
				...model,
				defects_id: 21,
				defect: "Царапина",
				defect_1lvl: "Механика",
				defect_2lvl: "Поверхность",
				shift: "2",
				master: "Иванов",
				operator: 501,
				total_quantity: 10,
			},
			date: "2026-10-14",
		})
	})

	it("для записи без дефекта подставляет пустые значения", () => {
		const { wrapper } = mountTable()

		wrapper.vm.openRevision(model, { shift: 1 }, undefined, "2026-10-14")

		expect(openRevisionDialog.mock.calls[0][1].journalEntry).toMatchObject({
			defects_id: null,
			defect: "",
			master: "",
			operator: "",
			total_quantity: 0,
		})
	})
})
