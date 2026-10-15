/**
 * @file ControlPoints.spec.js
 * @description Экран «Точки контроля» работает через Vuex-модуль `controlPoints`: при открытии запрашивает данные,
 * вкладки карточки открываются и сворачиваются через store, а каждое действие пользователя даёт то же сообщение,
 * что и до перевода на store. Реальный модуль store, API замокан, дочерние компоненты подменены заглушками.
 */
import { createLocalVue, shallowMount } from "@vue/test-utils"
import Vuex from "vuex"

jest.mock("@/store/services/api", () => ({
	controlPointsApi: {
		getLayoutById: jest.fn(),
		getControlPoints: jest.fn(),
		changePointStatus: jest.fn(),
		getProblemsByArea: jest.fn(),
		addProblem: jest.fn(),
		deleteProblem: jest.fn(),
		moveProblem: jest.fn(),
		getResponsibles: jest.fn(),
		changeResponsibles: jest.fn(),
		getAppsUsers: jest.fn(),
		getEmails: jest.fn(),
		addEmail: jest.fn(),
		deleteEmail: jest.fn(),
		getDowntimeMailing: jest.fn(),
		addDowntimeMailing: jest.fn(),
		deleteDowntimeMailing: jest.fn(),
	},
}))
jest.mock("@/api/downtime-directory/downtimeDirectoryService", () => ({
	fetchDowntimes: jest.fn(),
}))

import { controlPointsApi } from "@/store/services/api"
import { fetchDowntimes } from "@/api/downtime-directory/downtimeDirectoryService"
import controlPoints from "@/store/modules/control-points/controlPoints"
import ContolPointsHeader from "@/components/controlPoints/header/ContolPointsHeader.vue"
import AreaIntegrationsPanel from "@/components/controlPoints/AreaIntegrationsPanel.vue"
import AreaSettingsPanel from "@/components/controlPoints/AreaSettingsPanel.vue"
import ControlPoints from "@/views/Andon/ControlPoints.vue"

const localVue = createLocalVue()
localVue.use(Vuex)

const flushPromises = () => new Promise(resolve => setTimeout(resolve))
const fetchDefectsAreaMock = jest.fn()
const toast = { success: jest.fn(), error: jest.fn() }

const POINT_ID = 35
const activePoint = { id: POINT_ID, area_title: "ПЕЧЬ 1", status: "active" }
const disabledPoint = { id: 36, area_title: "ПЕЧЬ 2", status: "not_active" }
const problems = [
	{ id: 852, id_downtime: 9, title: "Нет сырья" },
	{ id: 853, id_downtime: 10, title: "Поломка" },
]

function createStore() {
	return new Vuex.Store({
		modules: {
			controlPoints,
			getDefectsArea: {
				namespaced: true,
				actions: { fetchDefectsArea: (context, areaId) => fetchDefectsAreaMock(areaId) },
			},
		},
	})
}

async function mountScreen() {
	const store = createStore()
	const wrapper = shallowMount(ControlPoints, {
		localVue,
		store,
		mocks: { $route: { params: { id: "3" } }, $toast: toast },
	})
	await flushPromises()
	return { wrapper, store }
}

function vueWarnings() {
	return console.error.mock.calls.filter(([message]) => String(message).includes("[Vue warn]"))
}

describe("ControlPoints: экран точек контроля", () => {
	beforeEach(() => {
		jest.clearAllMocks()
		jest.spyOn(console, "log").mockImplementation(() => {})
		jest.spyOn(console, "error").mockImplementation(() => {})
		controlPointsApi.getAppsUsers.mockResolvedValue([{ id: 1, fullname: "Иванов И." }])
		controlPointsApi.getLayoutById.mockResolvedValue({ title: "BRL1" })
		controlPointsApi.getControlPoints.mockResolvedValue([activePoint, disabledPoint])
		controlPointsApi.changePointStatus.mockResolvedValue({})
		controlPointsApi.getProblemsByArea.mockResolvedValue(problems)
		controlPointsApi.getResponsibles.mockResolvedValue([
			{ id: 852, title: "Нет сырья", people: [{ id_users: "5", fullname: "Петров П." }] },
		])
		controlPointsApi.getEmails.mockResolvedValue({ mailing_list: [{ mailing_id: 30, mail_url: "a@b.ru" }] })
		controlPointsApi.getDowntimeMailing.mockResolvedValue([])
		for (const method of [
			"addProblem",
			"deleteProblem",
			"moveProblem",
			"changeResponsibles",
			"addEmail",
			"deleteEmail",
			"addDowntimeMailing",
			"deleteDowntimeMailing",
		]) {
			controlPointsApi[method].mockResolvedValue({})
		}
		fetchDowntimes.mockResolvedValue([{ id: 9, title: "Нет сырья" }])
	})

	afterEach(() => {
		try {
			// шаблон не должен обращаться к полям, которых нет в экране
			expect(vueWarnings()).toEqual([])
		} finally {
			console.log.mockRestore()
			console.error.mockRestore()
		}
	})

	describe("открытие экрана", () => {
		it("грузит сотрудников, лейаут и точки по id из маршрута", async () => {
			const { wrapper, store } = await mountScreen()

			expect(controlPointsApi.getAppsUsers).toHaveBeenCalledWith(1)
			expect(controlPointsApi.getLayoutById).toHaveBeenCalledWith("3")
			expect(controlPointsApi.getControlPoints).toHaveBeenCalledWith("3")
			expect(store.state.controlPoints.points).toEqual([activePoint, disabledPoint])
			expect(wrapper.vm.isPointsLoading).toBe(false)
		})

		it("по умолчанию показывает только включённые точки, выключенные видны после переключателя в шапке", async () => {
			const { wrapper } = await mountScreen()

			expect(wrapper.vm.filteredPoints).toEqual([activePoint])

			wrapper.findComponent(ContolPointsHeader).vm.$emit("update:switch_value", true)
			await flushPromises()

			expect(wrapper.vm.filteredPoints).toEqual([activePoint, disabledPoint])
		})

		it("при уходе с экрана очищает состояние точек контроля", async () => {
			const { wrapper, store } = await mountScreen()

			wrapper.destroy()

			expect(store.state.controlPoints.points).toEqual([])
			expect(store.state.controlPoints.layoutId).toBe(null)
		})
	})

	describe("статус точки", () => {
		it("переключатель отправляет новый статус, перечитывает точки и показывает сообщение", async () => {
			const { wrapper } = await mountScreen()
			controlPointsApi.getControlPoints.mockClear()

			await wrapper.vm.togglePoint(activePoint)
			await flushPromises()

			expect(controlPointsApi.changePointStatus).toHaveBeenCalledWith({ pointId: POINT_ID, status: "not_active" })
			expect(controlPointsApi.getControlPoints).toHaveBeenCalledTimes(1)
			expect(wrapper.vm.textSnackbarMessage).toBe("Статус контрольной точки успешно изменен")
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("success")
		})

		it("пока идёт запрос, подпись и переключатель показывают целевое состояние, а после ошибки возвращаются к статусу точки", async () => {
			const { wrapper } = await mountScreen()
			let rejectRequest
			controlPointsApi.changePointStatus.mockReturnValue(
				new Promise((resolve, reject) => {
					rejectRequest = reject
				})
			)
			const captionOf = () => wrapper.find(".card-row__switch .text-caption").text()
			expect(captionOf()).toBe("ВКЛ.")

			const request = wrapper.vm.togglePoint(activePoint)
			await flushPromises()
			expect(wrapper.vm.isSwitchOn(activePoint)).toBe(false)
			expect(captionOf()).toBe("ВЫКЛ.")

			rejectRequest(new Error("network"))
			await request
			await flushPromises()

			expect(wrapper.vm.isSwitchOn(activePoint)).toBe(true)
			expect(captionOf()).toBe("ВКЛ.")
			expect(wrapper.vm.textSnackbarMessage).toBe("Ошибка изменения статуса контрольной точки")
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
		})

		it("после успеха состояние берётся из обновлённого списка точек", async () => {
			const { wrapper } = await mountScreen()
			controlPointsApi.getControlPoints.mockResolvedValue([{ ...activePoint, status: "not_active" }, disabledPoint])

			await wrapper.vm.togglePoint(activePoint)
			await flushPromises()

			expect(wrapper.vm.togglingPointId).toBe(null)
			expect(wrapper.vm.isSwitchOn(wrapper.vm.points[0])).toBe(false)
		})

		it("подпись ВКЛ./ВЫКЛ. берётся из статуса точки", async () => {
			const { wrapper } = await mountScreen()
			wrapper.findComponent(ContolPointsHeader).vm.$emit("update:switch_value", true)
			await flushPromises()

			const captions = wrapper.findAll(".card-row__switch .text-caption").wrappers.map(item => item.text())

			expect(captions).toEqual(["ВКЛ.", "ВЫКЛ."])
		})
	})

	describe("удаление точки", () => {
		it("подтверждение запоминает точку, удаление шлёт статус delete и закрывает диалог", async () => {
			const { wrapper } = await mountScreen()

			wrapper.vm.confirmDelete(activePoint)
			expect(wrapper.vm.isDeleteDialogOpen).toBe(true)
			expect(wrapper.vm.pointToDelete).toEqual({ id: POINT_ID, title: "ПЕЧЬ 1" })

			await wrapper.vm.deleteConfirmedPoint()

			expect(controlPointsApi.changePointStatus).toHaveBeenCalledWith({ pointId: POINT_ID, status: "delete" })
			expect(wrapper.vm.textSnackbarMessage).toBe("Контрольная точка успешно удалена")
			expect(wrapper.vm.isDeleteDialogOpen).toBe(false)
		})

		it("при ошибке показывает сообщение и всё равно закрывает диалог", async () => {
			const { wrapper } = await mountScreen()
			controlPointsApi.changePointStatus.mockRejectedValue(new Error("network"))
			wrapper.vm.confirmDelete(activePoint)

			await wrapper.vm.deleteConfirmedPoint()

			expect(wrapper.vm.textSnackbarMessage).toBe("Ошибка удаления")
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
			expect(wrapper.vm.isDeleteDialogOpen).toBe(false)
		})

		it("кнопка «Отменить» закрывает диалог без запроса", async () => {
			const { wrapper } = await mountScreen()
			wrapper.vm.confirmDelete(activePoint)

			wrapper.vm.closeDeleteDialog()

			expect(wrapper.vm.isDeleteDialogOpen).toBe(false)
			expect(controlPointsApi.changePointStatus).not.toHaveBeenCalled()
		})
	})

	describe("вкладки карточки точки", () => {
		it("на карточке семь вкладок в прежнем порядке", async () => {
			const { wrapper } = await mountScreen()

			const titles = wrapper.findAll(".card-row__images > div").wrappers.map(item => item.attributes("title"))

			expect(titles).toEqual([
				"Типы простоев",
				"Ответственный",
				"Типы дефектов",
				"Рассылка отчета",
				"Рассылка простоев",
				"Связка участка со сторонними системами",
				"Настройки участка: потоки и SBS",
			])
		})

		it.each([
			["Типы простоев", () => controlPointsApi.getProblemsByArea],
			["Ответственный", () => controlPointsApi.getResponsibles],
			["Рассылка отчета", () => controlPointsApi.getEmails],
			["Рассылка простоев", () => controlPointsApi.getDowntimeMailing],
		])("клик по вкладке «%s» грузит её данные для этой точки", async (title, getRequest) => {
			const { wrapper, store } = await mountScreen()

			await wrapper.find(`[title="${title}"]`).trigger("click")
			await flushPromises()

			expect(getRequest()).toHaveBeenCalledWith(POINT_ID)
			expect(store.state.controlPoints.activePointId).toBe(POINT_ID)
		})

		it("вкладка «Типы дефектов» отдаёт загрузку модулю дефектов участка", async () => {
			const { wrapper } = await mountScreen()

			await wrapper.find('[title="Типы дефектов"]').trigger("click")

			expect(fetchDefectsAreaMock).toHaveBeenCalledWith(POINT_ID)
		})

		it("«Сторонние системы» и «Настройки» только открывают панель, запросов экран не шлёт", async () => {
			const { wrapper, store } = await mountScreen()
			controlPointsApi.getControlPoints.mockClear()

			await wrapper.find('[title="Связка участка со сторонними системами"]').trigger("click")
			expect(store.state.controlPoints.activeTab).toBe("integrations")

			await wrapper.find('[title="Настройки участка: потоки и SBS"]').trigger("click")
			expect(store.state.controlPoints.activeTab).toBe("settings")

			expect(controlPointsApi.getProblemsByArea).not.toHaveBeenCalled()
			expect(controlPointsApi.getControlPoints).not.toHaveBeenCalled()
		})

		it("повторный клик по открытой вкладке сворачивает её", async () => {
			const { wrapper, store } = await mountScreen()

			await wrapper.find('[title="Ответственный"]').trigger("click")
			await flushPromises()
			await wrapper.find('[title="Ответственный"]').trigger("click")

			expect(store.state.controlPoints.activeTab).toBe("")
			expect(store.state.controlPoints.activePointId).toBe(null)
		})

		it("isTabActive отличает открытую вкладку нужной точки", async () => {
			const { wrapper } = await mountScreen()

			await wrapper.find('[title="Ответственный"]').trigger("click")
			await flushPromises()

			expect(wrapper.vm.isTabActive("responsible", POINT_ID)).toBe(true)
			expect(wrapper.vm.isTabActive("responsible", 99)).toBe(false)
			expect(wrapper.vm.isTabActive("type-downtime", POINT_ID)).toBe(false)
		})
	})

	describe("типы простоев", () => {
		it("диалог добавления открывается и грузит справочник простоев", async () => {
			const { wrapper, store } = await mountScreen()

			wrapper.vm.showDialogAddDowntime(POINT_ID)
			await flushPromises()

			expect(wrapper.vm.dialogAddIdlePoint).toBe(true)
			expect(store.state.controlPoints.activeTab).toBe("new-type-downtime")
			expect(store.state.controlPoints.downtimes).toEqual([{ id: 9, title: "Нет сырья" }])
		})

		it("ошибка справочника показывает уведомление", async () => {
			const { wrapper } = await mountScreen()
			fetchDowntimes.mockRejectedValue(new Error("network"))

			wrapper.vm.showDialogAddDowntime(POINT_ID)
			await flushPromises()

			expect(toast.error).toHaveBeenCalledWith("Ошибка загрузки справочника простоев")
		})

		it("выбранный из справочника простой добавляется в открытую точку", async () => {
			const { wrapper } = await mountScreen()
			wrapper.vm.showDialogAddDowntime(POINT_ID)
			await flushPromises()

			await wrapper.vm.newIdlePoint({ id_downtime: 9, users: [5, 6] })

			expect(controlPointsApi.addProblem).toHaveBeenCalledWith({ pointId: POINT_ID, downtimeId: 9, userIds: [5, 6] })
			expect(wrapper.vm.textSnackbarMessage).toBe("Простой добавлен в контрольную точку")
		})

		it("при ошибке добавления показывает сообщение сервера, а без него общий текст", async () => {
			const { wrapper } = await mountScreen()
			wrapper.vm.showDialogAddDowntime(POINT_ID)
			await flushPromises()

			controlPointsApi.addProblem.mockRejectedValueOnce({ response: { data: { message: "Такой простой уже есть" } } })
			await wrapper.vm.newIdlePoint({ id_downtime: 9, users: [] })
			expect(wrapper.vm.textSnackbarMessage).toBe("Такой простой уже есть")

			controlPointsApi.addProblem.mockRejectedValueOnce(new Error("network"))
			await wrapper.vm.newIdlePoint({ id_downtime: 9, users: [] })
			expect(wrapper.vm.textSnackbarMessage).toBe("Ошибка сохранения")
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
		})

		it("удаление типа простоя: запрос, перечитывание списка и сообщение", async () => {
			const { wrapper } = await mountScreen()
			controlPointsApi.getProblemsByArea.mockClear()

			await wrapper.vm.deleteProblem(852, POINT_ID)
			await flushPromises()

			expect(controlPointsApi.deleteProblem).toHaveBeenCalledWith(852)
			expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(POINT_ID)
			expect(wrapper.vm.textSnackbarMessage).toBe("Успешно удалено")
		})

		it("ошибка удаления типа простоя показывает сообщение", async () => {
			const { wrapper } = await mountScreen()
			controlPointsApi.deleteProblem.mockRejectedValue(new Error("network"))

			await wrapper.vm.deleteProblem(852, POINT_ID)

			expect(wrapper.vm.textSnackbarMessage).toBe("Ошибка удаления")
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
		})

		describe("порядок (перетаскивание)", () => {
			async function openDowntimeTypes() {
				const screen = await mountScreen()
				await screen.wrapper.find('[title="Типы простоев"]').trigger("click")
				await flushPromises()
				return screen
			}

			it("v-model списка пишет новый порядок в store", async () => {
				const { wrapper, store } = await openDowntimeTypes()

				wrapper.vm.problemsModel = [problems[1], problems[0]]

				expect(store.state.controlPoints.problems).toEqual([problems[1], problems[0]])
				expect(wrapper.vm.problemsModel).toEqual([problems[1], problems[0]])
			})

			it("после перетаскивания сохраняет позицию перенесённого типа простоя", async () => {
				const { wrapper } = await openDowntimeTypes()
				wrapper.vm.problemsModel = [problems[1], problems[0]]

				await wrapper.vm.onDowntimeTypesReorder({ newIndex: 0 })

				expect(controlPointsApi.moveProblem).toHaveBeenCalledWith({ problemId: 853, position: 0 })
				expect(wrapper.vm.textSnackbarMessage).toBe("Порядок типов простоя сохранён")
				expect(wrapper.vm.backgroundSnackbarMessage).toBe("success")
			})

			it("при ошибке показывает сообщение и перечитывает список, чтобы вернуть прежний порядок", async () => {
				const { wrapper } = await openDowntimeTypes()
				wrapper.vm.problemsModel = [problems[1], problems[0]]
				controlPointsApi.moveProblem.mockRejectedValue(new Error("network"))
				controlPointsApi.getProblemsByArea.mockClear()

				await wrapper.vm.onDowntimeTypesReorder({ newIndex: 0 })
				await flushPromises()

				expect(wrapper.vm.textSnackbarMessage).toBe("Не удалось сохранить порядок, список восстановлен")
				expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
				expect(controlPointsApi.getProblemsByArea).toHaveBeenCalledWith(POINT_ID)
			})
		})
	})

	describe("ответственные", () => {
		async function openResponsibles() {
			const screen = await mountScreen()
			await screen.wrapper.find('[title="Ответственный"]').trigger("click")
			await flushPromises()
			return screen
		}

		it("диалог открывается с уже выбранными ответственными этого простоя", async () => {
			const { wrapper } = await openResponsibles()

			wrapper.vm.showDialogAddResponsible(852)

			expect(wrapper.vm.dialogAddResponsible).toBe(true)
			expect(wrapper.vm.selectedUsers).toEqual([5])
		})

		it("сохранение шлёт выбранных сотрудников, перечитывает ответственных и очищает выбор", async () => {
			const { wrapper } = await openResponsibles()
			wrapper.vm.showDialogAddResponsible(852)
			controlPointsApi.getResponsibles.mockClear()

			await wrapper.vm.saveResponsible([5, 7])
			await flushPromises()

			expect(controlPointsApi.changeResponsibles).toHaveBeenCalledWith({ problemId: 852, userIds: [5, 7] })
			expect(controlPointsApi.getResponsibles).toHaveBeenCalledWith(POINT_ID)
			expect(wrapper.vm.textSnackbarMessage).toBe("Успешно сохранено")
			expect(wrapper.vm.selectedUsers).toEqual([])
		})

		it("при ошибке сохранения показывает сообщение", async () => {
			const { wrapper } = await openResponsibles()
			wrapper.vm.showDialogAddResponsible(852)
			controlPointsApi.changeResponsibles.mockRejectedValue(new Error("network"))

			await wrapper.vm.saveResponsible([5])

			expect(wrapper.vm.textSnackbarMessage).toBe("Ошибка сохранения")
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
		})
	})

	describe("рассылка отчёта", () => {
		async function openEmails() {
			const screen = await mountScreen()
			await screen.wrapper.find('[title="Рассылка отчета"]').trigger("click")
			await flushPromises()
			return screen
		}

		it("добавление: адрес без пробелов уходит в запрос, список перечитывается, форма очищается", async () => {
			const { wrapper } = await openEmails()
			wrapper.vm.openAddEmailDialog()
			wrapper.vm.emailValue = "  new@mail.ru "
			controlPointsApi.getEmails.mockClear()

			await wrapper.vm.completeAddEmail()
			await flushPromises()

			expect(controlPointsApi.addEmail).toHaveBeenCalledWith({ areaId: POINT_ID, mail: "new@mail.ru" })
			expect(controlPointsApi.getEmails).toHaveBeenCalledWith(POINT_ID)
			expect(toast.success).toHaveBeenCalledWith("Успешное сохранение   new@mail.ru  ")
			expect(wrapper.vm.dialogAddEmail).toBe(false)
			expect(wrapper.vm.emailValue).toBe("")
		})

		it("ошибка добавления показывает уведомление и тоже очищает форму", async () => {
			const { wrapper } = await openEmails()
			controlPointsApi.addEmail.mockRejectedValue(new Error("network"))
			wrapper.vm.emailValue = "new@mail.ru"

			await wrapper.vm.completeAddEmail()

			expect(toast.error).toHaveBeenCalledWith("Ошибка сохранения")
			expect(wrapper.vm.emailValue).toBe("")
		})

		it("отмена закрывает диалог и очищает поле", async () => {
			const { wrapper } = await openEmails()
			wrapper.vm.openAddEmailDialog()
			wrapper.vm.emailValue = "new@mail.ru"

			wrapper.vm.closeAddEmailDialog()

			expect(wrapper.vm.dialogAddEmail).toBe(false)
			expect(wrapper.vm.emailValue).toBe("")
		})

		it("кнопка «Добавить» доступна только для корректного адреса", async () => {
			const { wrapper } = await openEmails()

			wrapper.vm.emailValue = "не адрес"
			expect(wrapper.vm.isAddButtonDisabled).toBe(true)

			wrapper.vm.emailValue = "new@mail.ru"
			expect(wrapper.vm.isAddButtonDisabled).toBe(false)
		})

		it("удаление: запрос по mailing_id и перечитывание списка (текст успеха прежний)", async () => {
			const { wrapper } = await openEmails()
			controlPointsApi.getEmails.mockClear()

			await wrapper.vm.removeEmail({ mailing_id: 30, mail_url: "a@b.ru" })
			await flushPromises()

			expect(controlPointsApi.deleteEmail).toHaveBeenCalledWith(30)
			expect(controlPointsApi.getEmails).toHaveBeenCalledWith(POINT_ID)
			expect(toast.success).toHaveBeenCalledWith("Успешное сохранение a@b.ru ")
		})

		it("ошибка удаления показывает уведомление с адресом", async () => {
			const { wrapper } = await openEmails()
			controlPointsApi.deleteEmail.mockRejectedValue(new Error("network"))

			await wrapper.vm.removeEmail({ mailing_id: 30, mail_url: "a@b.ru" })

			expect(toast.error).toHaveBeenCalledWith("Ошибка удаления a@b.ru ")
		})
	})

	describe("рассылка простоев", () => {
		async function openDowntimeMailing() {
			const screen = await mountScreen()
			await screen.wrapper.find('[title="Рассылка простоев"]').trigger("click")
			await flushPromises()
			return screen
		}

		it("диалог открывается с чистой формой и обоими уведомлениями по умолчанию", async () => {
			const { wrapper } = await openDowntimeMailing()
			wrapper.vm.downtimeMailingEmail = "old@mail.ru"
			wrapper.vm.downtimeMailingNotifyStart = false
			wrapper.vm.downtimeMailingNotifyEnd = false

			wrapper.vm.showDialogAddDowntimeMailing(852)

			expect(wrapper.vm.dialogAddDowntimeMailing).toBe(true)
			expect(wrapper.vm.downtimeMailingEmail).toBe("")
			expect(wrapper.vm.downtimeMailingNotifyStart).toBe(true)
			expect(wrapper.vm.downtimeMailingNotifyEnd).toBe(true)
		})

		it("добавление: запрос с флагами, перечитывание списка и уведомление", async () => {
			const { wrapper } = await openDowntimeMailing()
			wrapper.vm.showDialogAddDowntimeMailing(852)
			wrapper.vm.downtimeMailingEmail = " boss@mail.ru "
			wrapper.vm.downtimeMailingNotifyEnd = false
			controlPointsApi.getDowntimeMailing.mockClear()

			await wrapper.vm.completeAddDowntimeMailing()
			await flushPromises()

			expect(controlPointsApi.addDowntimeMailing).toHaveBeenCalledWith({
				problemId: 852,
				email: "boss@mail.ru",
				notifyStart: true,
				notifyEnd: false,
			})
			expect(controlPointsApi.getDowntimeMailing).toHaveBeenCalledWith(POINT_ID)
			expect(toast.success).toHaveBeenCalledWith("Email  boss@mail.ru  добавлен")
			expect(wrapper.vm.dialogAddDowntimeMailing).toBe(false)
		})

		it("ошибка добавления показывает уведомление", async () => {
			const { wrapper } = await openDowntimeMailing()
			wrapper.vm.showDialogAddDowntimeMailing(852)
			controlPointsApi.addDowntimeMailing.mockRejectedValue(new Error("network"))

			await wrapper.vm.completeAddDowntimeMailing()

			expect(toast.error).toHaveBeenCalledWith("Ошибка добавления email")
		})

		it("удаление адреса: запрос, перечитывание списка и уведомление", async () => {
			const { wrapper } = await openDowntimeMailing()
			controlPointsApi.getDowntimeMailing.mockClear()

			await wrapper.vm.removeDowntimeMailing(12)
			await flushPromises()

			expect(controlPointsApi.deleteDowntimeMailing).toHaveBeenCalledWith(12)
			expect(controlPointsApi.getDowntimeMailing).toHaveBeenCalledWith(POINT_ID)
			expect(toast.success).toHaveBeenCalledWith("Email удалён")
		})

		it("ошибка удаления показывает уведомление", async () => {
			const { wrapper } = await openDowntimeMailing()
			controlPointsApi.deleteDowntimeMailing.mockRejectedValue(new Error("network"))

			await wrapper.vm.removeDowntimeMailing(12)

			expect(toast.error).toHaveBeenCalledWith("Ошибка удаления email")
		})

		it("сбой загрузки списка рассылки показывает уведомление", async () => {
			const { wrapper } = await mountScreen()
			controlPointsApi.getDowntimeMailing.mockRejectedValue(new Error("network"))

			await wrapper.find('[title="Рассылка простоев"]').trigger("click")
			await flushPromises()

			expect(toast.error).toHaveBeenCalledWith("Ошибка загрузки рассылки простоев")
		})
	})

	describe("привязки шаблона", () => {
		const findButton = (wrapper, text) => wrapper.findAll("button").wrappers.find(item => item.text() === text)

		it("переключатель точки запускает смену статуса", async () => {
			const { wrapper } = await mountScreen()

			wrapper.find('.switch-wrapper input[type="checkbox"]').vm.$emit("click")
			await flushPromises()

			expect(controlPointsApi.changePointStatus).toHaveBeenCalledWith({ pointId: POINT_ID, status: "not_active" })
		})

		it("кнопка «Удалить» открывает подтверждение для своей точки", async () => {
			const { wrapper } = await mountScreen()

			findButton(wrapper, "Удалить").vm.$emit("click")

			expect(wrapper.vm.isDeleteDialogOpen).toBe(true)
			expect(wrapper.vm.pointToDelete).toEqual({ id: POINT_ID, title: "ПЕЧЬ 1" })
		})

		describe("список типов простоев (draggable)", () => {
			async function openDowntimeTypesList() {
				const screen = await mountScreen()
				await screen.wrapper.find('[title="Типы простоев"]').trigger("click")
				await flushPromises()
				return { ...screen, list: screen.wrapper.findComponent({ name: "draggable" }) }
			}

			it("новый порядок из draggable попадает в store (v-model)", async () => {
				const { store, list } = await openDowntimeTypesList()

				list.vm.$emit("input", [problems[1], problems[0]])

				expect(store.state.controlPoints.problems).toEqual([problems[1], problems[0]])
			})

			it("событие end сохраняет позицию перенесённого типа простоя", async () => {
				const { list } = await openDowntimeTypesList()
				list.vm.$emit("input", [problems[1], problems[0]])

				list.vm.$emit("end", { newIndex: 0 })
				await flushPromises()

				expect(controlPointsApi.moveProblem).toHaveBeenCalledWith({ problemId: 853, position: 0 })
			})
		})

		it("панели «Сторонние системы» и «Настройки» после сохранения перечитывают точки без индикатора", async () => {
			const { wrapper, store } = await mountScreen()

			await wrapper.find('[title="Связка участка со сторонними системами"]').trigger("click")
			controlPointsApi.getControlPoints.mockClear()
			wrapper.findComponent(AreaIntegrationsPanel).vm.$emit("maintenanceSaved")
			await flushPromises()
			expect(controlPointsApi.getControlPoints).toHaveBeenCalledTimes(1)

			await wrapper.find('[title="Настройки участка: потоки и SBS"]').trigger("click")
			controlPointsApi.getControlPoints.mockClear()
			wrapper.findComponent(AreaSettingsPanel).vm.$emit("saved")
			await flushPromises()
			expect(controlPointsApi.getControlPoints).toHaveBeenCalledTimes(1)
			expect(store.state.controlPoints.isPointsLoading).toBe(false)
		})
	})

	describe("сообщения пользователю", () => {
		it("showSnackbarMessage включает снэкбар с цветом и текстом", async () => {
			const { wrapper } = await mountScreen()

			wrapper.vm.showSnackbarMessage("error", "Текст")

			expect(wrapper.vm.showSnackbar).toBe(true)
			expect(wrapper.vm.backgroundSnackbarMessage).toBe("error")
			expect(wrapper.vm.textSnackbarMessage).toBe("Текст")
		})

		it("длинное название точки в заголовке карточки обрезается", async () => {
			const { wrapper } = await mountScreen()

			expect(wrapper.vm.truncateTitle("КОРОТКОЕ")).toBe("КОРОТКОЕ")
			expect(wrapper.vm.truncateTitle("ОЧЕНЬ ДЛИННОЕ НАЗВАНИЕ УЧАСТКА")).toBe("ОЧЕНЬ ДЛИННОЕ Н...")
		})
	})
})
