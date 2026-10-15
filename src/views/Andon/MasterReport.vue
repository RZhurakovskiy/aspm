<template>
	<div>
		<div id="tour-workpiece-detail">
			<WorkpieceDetail />
		</div>
		<v-divider class="mt-2"></v-divider>
		<div class="d-flex justify-space-between align-center">
			<div id="tour-open-shift-buttons">
				<OpenShiftButton
					@isOpenNewShift="isOpenNewShift"
					@isDialogShiftOpen="isDialogShiftOpen"
				/>
			</div>

			<div id="tour-year-selector">
				<v-autocomplete
					:items="years"
					item-text="year"
					item-value="year"
					outlined
					dense
					filled
					label="выберите год"
					v-model="year"
					@change="yearChange"
					class="mt-6"
				></v-autocomplete>
			</div>
		</div>

		<!-- Компонент клиентского уведомления -->
		<MessageSnackbar
			:showSnackbar.sync="showSnackbar"
			:backgroundSnackbarMessage="backgroundSnackbarMessage"
			:textSnackbarMessage="textSnackbarMessage"
		/>

		<!-- Компонент таблицы отчета мастера -->
		<div id="tour-master-report-table">
			<MasterReportTable
				ref="masterReportTable"
				:masterReportDataWeek="masterReportDataWeek"
				:modelInfoArray="modelInfoArray"
				:loadingDataWeek="loadingDataWeek"
				:loadingDataDay="loadingDataDay"
				:canDeleteShift="isAdmin"
				@togglePanelWeek="togglePanelWeek"
				@togglePanelDays="togglePanelDays"
				@goToShift="goToShift"
				@openEditShiftDialog="openEditShiftDialog"
				@requestDeleteShift="requestDeleteShift"
				@isShowScrapDetailDialogWeek="isShowScrapDetailDialogWeek"
				@isShowScrapDetailDialogDay="isShowScrapDetailDialogDay"
				@isShowScrapDetailDialogShift="isShowScrapDetailDialogShift"
				@isShowNrftDetailDialogWeek="isShowNrftDetailDialogWeek"
				@isShowNrftDetailDialogDay="isShowNrftDetailDialogDay"
				@isShowNrftDetailDialogShift="isShowNrftDetailDialogShift"
				:loadingData.sync="loadingData"
			/>
		</div>

		<!-- Компонент диалогового окна открытия и редактирования смены -->
		<OpenEditShiftDialog
			:isOpenShifDialog.sync="isOpenShifDialog"
			:modelToPrevShift="modelToPrevShift"
			:mastersList="mastersList"
			:date="date"
			:master.sync="master"
			:operator.sync="operator"
			:isCreateMode="dialogTitle === 'Открытие новой смены'"
			:shift="shift"
			:timeShift="timeShift"
			:personalQnt="personalQnt"
			:dialogTitle="dialogTitle"
			:dateStr="dateStr"
			:isSnapArea="isSnapArea"
			:isScheduleBound="isScheduleBound"
			:scheduleRange="scheduleRange"
			@openingShift="openingShift"
		/>

		<ScrapDetailDialog
			:showScrapDetailDialog.sync="showScrapDetailDialog"
			:scrapDetailData="scrapDetailData"
			:dialogTitleDetailsInfo="dialogTitleDetailsInfo"
			:contextKey="currentScrapKey"
		/>

		<NrftDetailDialog
			:showNrftDetailDialog.sync="showNrftDetailDialog"
			:nrftDetailData="nrftDetailData"
			:contextKey="currentNrftKey"
		/>

		<OpenShiftWindow
			:isShowOpenOpenShiftWindow.sync="isShowOpenOpenShiftWindow"
			:isSnapArea="isSnapArea"
		/>

		<DialogConfirmDeleteShift
			:dialogVisible.sync="deleteShiftDialogVisible"
			:loading="deleteShiftLoading"
			@acceptDelete="confirmDeleteShift"
		/>

		<!-- Промышленный preloader -->
		<SystemPreloader
			:is-loading="isLoading"
			:title="loadingTitle"
			:subtitle="loadingSubtitle"
			:show-progress="showProgress"
			:progress="loadingProgress"
		/>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import {
	accentBackground,
	accentBackgroundColor,
	accentBackgroundColor1,
	buttonCanselBackground,
	redCardBackground,
} from "@/constans/colors.js"

import OpenEditShiftDialog from "@/components/masterReport/dialog-window/OpenEditShiftDialog.vue"
import MasterReportTable from "@/components/masterReport/ui-components/MasterReportTable.vue"
import OpenShiftButton from "@/components/masterReport/ui-components/OpenShiftButton.vue"

import ScrapDetailDialog from "@/components/masterReport/dialog-window/ScrapDetailDialog.vue"

import NrftDetailDialog from "@/components/masterReport/dialog-window/NrftDetailDialog.vue"

import MessageSnackbar from "@/components/general-ui/message-ui/MessageSnackbar.vue"
import OpenShiftWindow from "@/components/masterReport/dialog-window/Open-shift-window.vue"
import DialogConfirmDeleteShift from "@/components/masterReport/dialog-window/DialogConfirmDeleteShift.vue"

import SystemPreloader from "@/components/common/SystemPreloaderApp.vue"
import WorkpieceDetail from "@/components/general-ui/WorkpieceDetail.vue"
import { mapGetters, mapState } from "vuex"
import { formatScheduleRange } from "@/general-functions/shiftScheduleRange"

const SHIFT_IF_BASE =
	"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface"
const SHIFT_IF_COPY_BASE =
	"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterfaceCopy"
import { getTerms } from "@/constants/terminology"
export default {
	components: {
		OpenShiftButton,
		OpenEditShiftDialog,
		MasterReportTable,
		NrftDetailDialog,
		MessageSnackbar,
		ScrapDetailDialog,
		OpenShiftWindow,
		DialogConfirmDeleteShift,
		WorkpieceDetail,
		SystemPreloader,
	},
	data() {
		return {
			/* Переменные цветов импортированные из - @/constans/colors.js */
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			accentBackgroundColor1,
			redCardBackground,

			/* Переменные передаваемые props
      в диалоговое окно открытия и редактирования смены - OpenEditShiftDialog */
			dialogTitle: "", // переменная динамического заголовка диалогового окна
			isOpenShifDialog: false, // переменная для открытия диалогового окна открытия или редактирования смены
			mastersList: [], // переменная массива для записи списка сотрудников получаемых по API
			date: null, // v-model переменная для выбора даты
			master: "", // v-model переменная для записи в нее мастера при выборе из выподающего списка
			operator: null,
			shift: "", // v-model переменная для записи в нее номера смены при выборе из выподающего списка
			timeShift: "", // v-model переменная времени смены
			personalQnt: "", // v-model переменная колличества персонала
			dateStr: "", // v-model переменная даты преобразованная в строку для предотвращения ошибки типизации props при редактировании смены.

			/* Переменные передаваемые props
      в компонент таблицы отчета мастера - MasterReportTable */
			masterReportDataWeek: [], // массив получаемый мо api с перечнем смен по неделям в функции - getShiftList

			loadingData: true, // v-model переменная для индикатора загрузки данных

			/* Переменные передаваемые props
      в компонент панели навигации по страницам проекта - NavigationToInterface*/

			daysObject: {}, // объект массивов дней из ответа api

			/* Переменные передаваемые props
      в компонент пользовательского уведомления - MessageSnackbar*/
			showSnackbar: false,
			backgroundSnackbarMessage: "",
			textSnackbarMessage: "",

			/* Переменные передаваемые props
      в компонент диалогового окна детальной информации по SCRAP - ScrapDetailDialog */
			showScrapDetailDialog: false, // переменная для открытия диалогового окна
			scrapDetailData: [], // переменная массива для записи данных по скрап получаемых по API в функции isShowScrapDetailDialogWeek и isShowScrapDetailDialogShift
			dialogTitleDetailsInfo: "",

			// смена под графиком смен: время в окне редактирования заблокировано
			isScheduleBound: false,
			scheduleRange: "",
			shiftId: null, // для записи id смены в функции openEditShiftDialog, для последующей передачи по api при редактировании данных смены

			years: [
				{
					year: "2024",
				},
				{
					year: "2025",
				},
				{
					year: "2026",
				},
			],
			year: "2026",

			modelInfoArray: [],
			modelInfoLabelObject: {},
			loadingDataWeek: false,
			loadingDataDay: false,
			nrftDetailData: [],
			showNrftDetailDialog: false,

			modelToPrevShift: [],
			isShowOpenOpenShiftWindow: false,

			currentNrftKey: null,

			currentScrapKey: null,

			// Переменные для SystemPreloader
			isLoading: false,
			loadingTitle: "Загрузка...",
			loadingSubtitle: "",
			showProgress: false,
			loadingProgress: 0,

			deleteShiftDialogVisible: false,
			deleteShiftLoading: false,
			shiftPendingDelete: null,
		}
	},

	mounted() {
		this.showPreloader(
			"Инициализация",
			"Загрузка данных отчета мастера...",
			true
		)

		this.getShiftList() // Функция запроса API получения перечня смен по неделям для отрисовки данных в таблице отчета мастера, компонент - MasterReportTable

		this.$store.dispatch("statusArrayShiftBatch/fetchStatusArrayShiftBatch", {
			areaId: this.$route.params.id,
		})

		this.getModelWork()
	},

	methods: {
		/**
		 * Показывает preloader с заданными параметрами
		 * @param {string} title - заголовок
		 * @param {string} subtitle - подзаголовок
		 * @param {boolean} showProgress - показывать прогресс
		 */
		showPreloader(title = "Загрузка...", subtitle = "", showProgress = false) {
			this.isLoading = true
			this.loadingTitle = title
			this.loadingSubtitle = subtitle
			this.showProgress = showProgress
			this.loadingProgress = 0
		},

		/**
		 * Скрывает preloader
		 */
		hidePreloader() {
			this.isLoading = false
			this.loadingTitle = "Загрузка..."
			this.loadingSubtitle = ""
			this.showProgress = false
			this.loadingProgress = 0
		},

		/**
		 * Обновляет прогресс preloader
		 * @param {number} progress - прогресс (0-100)
		 */
		updateProgress(progress) {
			this.loadingProgress = Math.min(100, Math.max(0, progress))
		},

		async getModelWork() {
			try {
				await this.$store.dispatch(
					"getModelWorkToFixWorkBatchStatus/fetchModelWorkToFixWorkBatchStatus",
					{
						areaId: String(this.$route.params.id),
					}
				)
			} catch (error) {
				console.error("Ошибка при вызове API:", error)
			}
		},
		isDialogShiftOpen() {
			this.isShowOpenOpenShiftWindow = true
			this.$store.dispatch("masterReport/fetchStatusArrayBatch", {
				areaId: this.$route.params.id,
			})
		},

		yearChange(selectedYear) {
			this.showPreloader(
				"Загрузка данных",
				`Загрузка данных за ${selectedYear} год...`,
				true
			)
			this.updateProgress(20)
			this.getShiftList(selectedYear)
		},

		isShowScrapDetailDialogWeek(weekId, key, context) {
			this.showPreloader(
				"Загрузка детальной информации",
				"Получение данных о дефектах..."
			)

			this.showScrapDetailDialog = true
			this.currentScrapKey = context

			if (key === "scrap") {
				this.dialogTitleDetailsInfo = "Детальная информация о дефекте"

				this.$store
					.dispatch("getScrapWeek/fetchScrapWeek", {
						weekId: weekId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			} else if (key === "time_downtime") {
				this.scrapDetailData = []
				this.dialogTitleDetailsInfo = "Детальная информация о времени простоев"
				this.$store
					.dispatch("getDownTimeWeek/fetchDowntimeWeek", {
						weekId: weekId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			} else {
				this.scrapDetailData = []
				this.dialogTitleDetailsInfo =
					"Детальная информация о времени плановых простоев"
				this.$store
					.dispatch("getDownTimePlanWeek/fetchDowntimePlanWeek", {
						weekId: weekId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			}
		},
		isShowScrapDetailDialogDay(dayId, key, context) {
			this.showPreloader(
				"Загрузка детальной информации",
				"Получение данных о дефектах..."
			)

			this.showScrapDetailDialog = true
			this.currentScrapKey = context
			if (key === "scrap") {
				this.dialogTitleDetailsInfo = "Детальная информация о дефекте"
				this.$store
					.dispatch("getScrapDay/fetchScrapDay", {
						dayId: dayId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			} else if (key === "time_downtime") {
				this.scrapDetailData = []
				this.dialogTitleDetailsInfo = "Детальная информация о времени простоев"
				this.$store
					.dispatch("getDownTimeDay/fetchDowntimeDay", {
						dayId: dayId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			} else {
				this.scrapDetailData = []

				this.dialogTitleDetailsInfo =
					"Детальная информация о времени плановых простоев"
				this.$store
					.dispatch("getDownTimePlanDay/fetchDowntimePlanDay", {
						dayId: dayId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			}
		},
		isShowScrapDetailDialogShift(shiftId, key, context) {
			this.showPreloader(
				"Загрузка детальной информации",
				"Получение данных о дефектах..."
			)

			this.showScrapDetailDialog = true
			this.currentScrapKey = context
			if (key === "scrap") {
				this.dialogTitleDetailsInfo = "Детальная информация о дефекте"
				this.$store
					.dispatch("getScrapShift/fetchScrapShift", {
						shiftId: shiftId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			} else if (key === "time_downtime") {
				this.scrapDetailData = []
				this.dialogTitleDetailsInfo = "Детальная информация о времени простоев"
				this.$store
					.dispatch("getDownTimeShift/fetchDowntimeShift", {
						shiftId: shiftId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			} else {
				this.scrapDetailData = []
				this.dialogTitleDetailsInfo =
					"Детальная информация о времени плановых простоев"
				this.$store
					.dispatch("getDownTimePlanShift/fetchDowntimePlanShift", {
						shiftId: shiftId,
					})
					.then(() => {
						this.updateProgress(100)

						this.hidePreloader()
					})
					.catch(() => {
						this.hidePreloader()
					})
			}
		},

		isShowNrftDetailDialogWeek(weekId, key) {
			this.showPreloader("Загрузка детальной информации", "Получение данных...")

			this.showNrftDetailDialog = true
			this.currentNrftKey = key
			this.$store
				.dispatch("getNrftWeek/fetchNrftWeek", {
					weekId: weekId,
				})
				.then(() => {
					this.hidePreloader()
				})
				.catch(() => {
					this.hidePreloader()
				})
		},
		isShowNrftDetailDialogDay(dayId, key) {
			this.showPreloader("Загрузка детальной информации", "Получение данных...")

			this.showNrftDetailDialog = true
			this.currentNrftKey = key
			this.$store
				.dispatch("getNrftDay/fetchNrftDay", {
					dayId: dayId,
				})
				.then(() => {
					this.hidePreloader()
				})
				.catch(() => {
					this.hidePreloader()
				})
		},

		isShowNrftDetailDialogShift(shiftId, key) {
			this.showPreloader(
				"Загрузка детальной информации",
				`Получение данных ${getTerms().nrftGen}...`
			)

			this.showNrftDetailDialog = true
			this.currentNrftKey = key
			this.$store
				.dispatch("getNrftShift/fetchNrftShift", {
					shiftId: shiftId,
				})
				.then(() => {
					this.hidePreloader()
				})
				.catch(() => {
					this.hidePreloader()
				})
		},

		openEditShiftDialog(shiftItem) {
			this.dialogTitle = "Редактирование смены"
			this.getMastersList()
			this.isOpenShifDialog = true
			this.shiftId = shiftItem.id

			this.master = Number(shiftItem.master_id)
			this.timeShift = shiftItem.time_shift
			this.personalQnt = shiftItem.quantity_personnel
			this.dateStr = new Date(shiftItem.date).toLocaleDateString("ru")

			this.shift = shiftItem.shift
			this.isScheduleBound = shiftItem.id_shift_schedule != null
			this.scheduleRange = formatScheduleRange(shiftItem)
		},

		getShiftList(selectedYear) {
			let year = !selectedYear ? "2026" : selectedYear
			this.loadingData = true

			if (!selectedYear) {
				this.updateProgress(30)
			}

			return httpServer
				.post(
					"/master_workplace/getShift2Area_week",
					{
						area_id: this.$route.params.id,
						year: year,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.masterReportDataWeek = res.data.week

					this.masterReportDataWeek.sort((a, b) => b.week - a.week)
					this.loadingData = false

					if (!selectedYear) {
						this.updateProgress(100)
						this.hidePreloader()
					} else {
						// Для смены года
						this.updateProgress(100)
						this.hidePreloader()
					}
				})
				.catch(error => {
					console.log(error)
					this.loadingData = false
					this.hidePreloader()
				})
		},
		// API getMastersList вынести в диреккторию general-api, минимизирвоать дублирование кода.
		// API использоуется в других интерфейсах
		getMastersList() {
			this.showPreloader(
				"Загрузка списка мастеров",
				"Получение данных сотрудников..."
			)

			httpServer
				.post("/ControlList/getWorkers", {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(async res => {
					this.mastersList = res.data
					this.hidePreloader()
				})
				.catch(error => {
					console.log(error)
					this.hidePreloader()
				})
		},
		openingShift(payload) {
			if (this.dialogTitle === "Открытие новой смены") {
				this.showPreloader("Открытие смены", "Создание новой смены...", true)
				this.updateProgress(20)

				const payloadDataAddShift = {
					area_id: this.$route.params.id,
					...payload,
				}

				httpServer
					.post("/master_workplace/addShift2Area", payloadDataAddShift, {
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					})
					.then(async res => {
						this.updateProgress(70)
						this.isOpenShifDialog = false
						this.getShiftList()

						this.updateProgress(90)
						const shiftId = res.data.id

						this.updateProgress(100)
						this.hidePreloader()
						// смену уже открыла автоматика по графику - мастер её принял, время графиковое
						if (res.data.claimed) {
							this.showSnackbar = true
							this.backgroundSnackbarMessage = "success"
							this.textSnackbarMessage = res.data.message
						}
						const base = this.isSnapArea ? SHIFT_IF_COPY_BASE : SHIFT_IF_BASE
						this.$router.push(base + "/" + shiftId)
					})
					.catch(() => {
						this.hidePreloader()
						this.showSnackbar = true
						this.backgroundSnackbarMessage = "error"
						this.textSnackbarMessage = "Ошибка открытия смены"
					})
			} else {
				this.showPreloader(
					"Редактирование смены",
					"Сохранение изменений...",
					true
				)
				this.updateProgress(30)

				const { id_operator_jss, ...payloadWithoutOperator } = payload
				let areaId = this.$route.params.id
				const payloadDataEditShift = {
					area_id: areaId,
					id: Number(this.shiftId),
					...payloadWithoutOperator,
				}
				httpServer
					.post("/master_workplace/editShift2Area", payloadDataEditShift, {
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					})
					.then(async () => {
						this.updateProgress(70)
						this.getShiftList()

						this.updateProgress(100)
						this.hidePreloader()
						this.showSnackbar = true
						this.backgroundSnackbarMessage = "success"
						this.textSnackbarMessage = "Успешное редактирование данных смены"
						this.isOpenShifDialog = false
					})
					.catch(() => {
						this.hidePreloader()
						this.showSnackbar = true
						this.backgroundSnackbarMessage = "error"
						this.textSnackbarMessage = "Ошибка редактирования данных смены"
					})
			}
		},

		isOpenNewShift() {
			this.isOpenShifDialog = true
			this.dialogTitle = "Открытие новой смены"
			// у новой смены время вводится; если для неё есть график, сервер возьмёт время из него
			this.isScheduleBound = false
			this.scheduleRange = ""
			this.operator = null
			this.getMastersList()
		},

		// $emit функций с дочернего компонента. Отрефакторить в будущем. Вынести логику запросов в сервисы, обрабатывать данные в vuex
		// не распылять логику запросов по компонентам.
		goToShiftInformation() {},

		togglePanelWeek(weekId) {
			this.$refs.masterReportTable.setLoadingWeek(weekId, true)

			httpServer
				.post(
					"/master_workplace/getShift2Area_day",
					{
						id_week: weekId,
						area_id: this.$route.params.id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					const data = res.data.day
					this.$refs.masterReportTable.setSecondLevelWeekData(weekId, data)
				})
				.catch(error => {
					console.log(error)
				})
				.finally(() => {
					this.$refs.masterReportTable.setLoadingWeek(weekId, false)
				})
		},
		togglePanelDays(dayId) {
			this.$refs.masterReportTable.setLoadingDay(dayId, true)

			httpServer
				.post(
					"/master_workplace/getShift2Area_shift",
					{
						id_day: dayId,
						area_id: this.$route.params.id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					const data = res.data.shift
					this.$refs.masterReportTable.setSecondLevelDaysData(dayId, data)
				})
				.catch(error => {
					console.log(error)
				})
				.finally(() => {
					this.$refs.masterReportTable.setLoadingDay(dayId, false)
				})
		},
		goToShift(shiftId) {
			this.showPreloader("Переход к смене", "Загрузка интерфейса смены...")
			this.hidePreloader()
			const base = this.isSnapArea ? SHIFT_IF_COPY_BASE : SHIFT_IF_BASE
			this.$router.push(base + "/" + shiftId)
		},

		requestDeleteShift({ shiftItem, dayId, weekId }) {
			this.shiftPendingDelete = {
				id: shiftItem.id,
				dayId,
				weekId,
			}
			this.deleteShiftDialogVisible = true
		},

		async confirmDeleteShift() {
			if (!this.shiftPendingDelete?.id) {
				return
			}
			this.deleteShiftLoading = true
			const dayId = this.shiftPendingDelete.dayId
			const weekId = this.shiftPendingDelete.weekId
			const shiftId = this.shiftPendingDelete.id
			try {
				await this.$store.dispatch("masterReport/deleteShift", {
					id: shiftId,
				})
				this.deleteShiftDialogVisible = false
				this.shiftPendingDelete = null
				this.showSnackbar = true
				this.backgroundSnackbarMessage = "success"
				this.textSnackbarMessage = "Смена удалена"
				this.$store.commit("getModelToShift/CLEAR_ALL_MODEL_INFO")
				await this.getShiftList(this.year)
				if (weekId) {
					const weekStillExists = this.masterReportDataWeek.some(
						week => week.id === weekId
					)
					if (weekStillExists) {
						await this.reloadDaysForWeek(weekId)
					}
				}
				this.$refs.masterReportTable.pruneAfterShiftDelete({ dayId, weekId })
				await this.getModelWork()
				await this.$store.dispatch(
					"statusArrayShiftBatch/fetchStatusArrayShiftBatch",
					{ areaId: this.$route.params.id }
				)
				await this.$store.dispatch("masterReport/fetchStatusArrayBatch", {
					areaId: this.$route.params.id,
				})
			} catch (error) {
				const msg =
					error?.response?.data?.message ||
					error?.response?.data?.result ||
					"Ошибка удаления смены"
				this.showSnackbar = true
				this.backgroundSnackbarMessage = "error"
				this.textSnackbarMessage = msg
			} finally {
				this.deleteShiftLoading = false
			}
		},

		reloadDaysForWeek(weekId) {
			return httpServer
				.post(
					"/master_workplace/getShift2Area_day",
					{
						id_week: weekId,
						area_id: this.$route.params.id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.$refs.masterReportTable.setSecondLevelWeekData(
						weekId,
						res.data.day
					)
				})
		},
	},
	beforeRouteLeave(to, from, next) {
		this.$store.commit("getModelToShift/CLEAR_ALL_MODEL_INFO")
		this.$store.dispatch("shiftTimeDistribution/reset", null, { root: true })
		next()
	},
	computed: {
		...mapGetters("getScrapToWeek", ["getScrapDetailData"]),
		...mapState("statusArrayShiftBatch", ["isSnapArea"]),
		...mapState("auth", ["role"]),
		isAdmin() {
			return this.role === "администратор"
		},

		areaId() {
			return Number(this.$route.params.id)
		},
		productionId() {
			return Number(this.$store.state.productionId)
		},
		...mapState(["areaId"]),
	},
}
</script>
