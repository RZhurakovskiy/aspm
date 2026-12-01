<template>
	<div>
		<!-- Информационная панель смены -->
		<ShiftInfoLabel
			v-if="!hideHeader"
			:store-namespace="storeNamespace"
			class="mt-2 mb-2"
		/>

		<!-- Панель управления и кнопка добавления модели -->

		<ShiftControlPanel
			:store-namespace="storeNamespace"
			@sendReport="sendReport"
			@openDialogTableSap="openDialogTableSap"
			@openModalChangeCircle="openModalChangeCircle"
			@isOpenDialogSettings="isOpenDialogSettings"
			@isShowDialogAddModel="isShowDialogAddModel"
			@closedShift="closedShift"
		/>

		<v-divider class="mt-2 mb-2"></v-divider>

		<!-- Таблица моделей -->
		<ShiftInformationTable
			:store-namespace="storeNamespace"
			:current-shift-id="resolvedShiftId"
			@isOpenDialogEditModel="isOpenDialogEditModel"
			@isShowDialogConfrimModel="isShowDialogConfrimModel"
			@showTechnicalList="showTechnicalList"
		/>

		<!-- Диалоги (модальные окна) -->
		<DialogAddNewModel
			:is-show-dialog-new-model.sync="isShowDialogNewModel"
			:store-namespace="storeNamespace"
			:shift-id="resolvedShiftId"
			@saveModelData="saveModelData"
		/>

		<DialogEditModel
			:is-show-dialog-edit-model.sync="isShowDialogEditModel"
			:store-namespace="storeNamespace"
			:getStatusRelated="getStatusRelated"
			:model-data="getCurrentModel"
			:model-id="currentModelId"
			:shift-id="resolvedShiftId"
			:getStatusWork="getStatusWork"
			:getAreaWorkBatch="getAreaWorkBatch"
			@updateModelData="updateModelData"
		/>

		<DialogConfirmDeleteModel
			@acceptDelete="acceptDelete"
			:dialogConrimModel.sync="dialogConrimModel"
		/>

		<DialogChangingCircle
			ref="refDialogChangingCircle"
			:isShowDialogChangingCircle.sync="isShowDialogChangingCircle"
			:getCircleMainData="getCircleMainData"
			:getNextWorkBatchArticlesAll="getNextWorkBatchArticlesAll"
			:shiftIdAbc="resolvedShiftId"
			:modelsOptions="modelsOptions"
			@saveChanges="saveChanges"
			@deleteCircle="deleteCircle"
			@saveForm="saveForm"
			@refreshCircleData="refreshCircleData"
		/>

		<DialogTableSap
			:isShowDialogTableSap.sync="isShowDialogTableSap"
			:store-namespace="storeNamespace"
		/>

		<DialogSettings
			:showDialogSettings.sync="showDialogSettings"
			:store-namespace="storeNamespace"
			@saveFormData="saveFormData"
		/>

		<DialogModelSelection
			@handleModelSelected="handleModelSelected"
			:isShowDialogModelSelection.sync="isShowDialogModelSelection"
			:modelListDialog="modelListDialog"
		/>

		<!-- Окно отображения технического листа -->
		<v-dialog v-model="dialogRenderPdf" width="900">
			<div v-show="pdfUrl" style="overflow: hidden">
				<div ref="pdfViewer" style="width: 100%; height: 100%"></div>
			</div>
		</v-dialog>

		<!-- Индикатор типа смены -->
		<div>
			<button
				@click.right="calcDataModel"
				style="font-size: 14px; display: flex; justify-content: start"
			>
				<span v-if="modelInfoLabelObject.flag_one_way"
					>Одно-поточная смена</span
				>
				<span v-if="modelInfoLabelObject.flag_two_way"
					>Двух-поточная смена</span
				>
				<span v-if="modelInfoLabelObject.flag_18_way">Многопоточная смена</span>
			</button>
		</div>

		<!-- Промышленный preloader -->
		<SystemPreloader
			v-if="shouldRenderLegacyLoader"
			:is-loading="isLoading"
			:title="loadingTitle"
			:subtitle="loadingSubtitle"
			:show-progress="showProgress"
			:progress="loadingProgress"
		/>
	</div>
</template>

<script>
/**
 * @fileoverview
 * Главный компонент интерфейса смены.
 *
 * Управляет:
 * - Отображением информации о смене
 * - Взаимодействием с таблицей моделей
 * - Диалогами: добавление, редактирование, удаление, настройки, SAP и др.
 * - Интеграцией с Vuex-модулями для загрузки и обновления данных по одностороннему потоку данных (API -> actions -> mutations -> actions -> getters)

 * @ Vuex Modules:
 * - getModelToShift — основные данные смены
 * - updateModelData — обновление модели
 * - saveModelData — создание новой модели
 * - deleteModel — удаление модели
 * - getCircleIteration — данные о кругах
 * - saveСircleIteration — сохранение круга
 * - sendEmailReport — отправка отчёта
 * - getSettingsFormSpeed — получение настроек
 * - saveEditSettingsFormSpeed — сохранение настроек
 */

import DialogChangingCircle from "@/components/shift-interface-legacy/DialogChangingCircle.vue"
import DialogAddNewModel from "@/components/shift-interface-legacy/dialogs/DialogAddNewModel.vue"
import DialogConfirmDeleteModel from "@/components/shift-interface-legacy/dialogs/DialogConfirmDeleteModel.vue"
import DialogEditModel from "@/components/shift-interface-legacy/dialogs/DialogEditModel.vue"
import DialogSettings from "@/components/shift-interface-legacy/dialogs/DialogSettings.vue"
import DialogTableSap from "@/components/shift-interface-legacy/dialogs/DialogTableSap.vue"

import SystemPreloader from "@/components/common/SystemPreloaderApp.vue"
import DialogModelSelection from "@/components/shift-interface-legacy/dialogs/DialogModelSelection.vue"
import AddModelButton from "@/components/shift-interface-legacy/ui-components/AddModelButton.vue"
import ShiftControlPanel from "@/components/shift-interface-legacy/ui-components/ShiftControlPanel.vue"
import ShiftInfoLabel from "@/components/shift-interface-legacy/ui-components/ShiftInfoLabel.vue"
import ShiftInformationTable from "@/components/shift-interface-legacy/ui-components/ShiftInformationTable.vue"

import * as pdfjsLib from "pdfjs-dist"
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.entry"

// отрефаторить потом

import { mapGetters, mapState } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	/**
	 * @vue-component ShiftInterface
	 * @description Основной компонент управления сменой: отображение, редактирование, удаление моделей,
	 *              настройки, экспорт отчётов, интеграция с SAP и кругами.
	 */
	name: "ShiftInterface",
	props: {
		shiftId: {
			type: [String, Number],
			default: null,
		},
		storeNamespace: {
			type: String,
			default: "getModelToShift",
		},
		hideHeader: {
			type: Boolean,
			default: false,
		},
	},
	components: {
		ShiftControlPanel,
		ShiftInformationTable,
		AddModelButton,
		ShiftInfoLabel,
		DialogAddNewModel,
		DialogEditModel,
		DialogConfirmDeleteModel,
		DialogChangingCircle,
		DialogTableSap,
		DialogSettings,
		DialogModelSelection,
		SystemPreloader,
	},

	data() {
		return {
			/**
			 * @type {boolean} Открывает диалог добавления новой модели
			 */
			isShowDialogNewModel: false,

			/**
			 * @type {boolean} Открывает диалог редактирования модели
			 */
			isShowDialogEditModel: false,

			/**
			 * @type {boolean} Открывает диалог подтверждения удаления
			 */
			dialogConrimModel: false,

			/**
			 * @type {boolean} Открывает диалог изменения кругов
			 */
			isShowDialogChangingCircle: false,

			/**
			 * @type {Object|null} Данные модели, передаваемые в диалог редактирования
			 */
			currentModelData: null,

			/**
			 * @type {number|null} ID модели, которую редактируем
			 */
			currentModelId: null,

			/**
			 * @type {number|null} ID модели, которую будем удалять
			 */
			saveModelId: null,

			/**
			 * @type {boolean} Открывает диалог таблицы SAP
			 */
			isShowDialogTableSap: false,

			/**
			 * @type {boolean} Открывает диалог настроек
			 */
			showDialogSettings: false,

			/**
			 * @type {boolean} Открывает диалог рендера pdf файла
			 */
			dialogRenderPdf: false,

			/**
			 * @type {String} Переменная в которую записывается пусть до pdf файла
			 */
			pdfUrl: "",

			isShowDialogModelSelection: false,
			modelListDialog: [],

			/**
			 * @type {boolean} Состояние загрузки для preloader
			 */
			isLoading: false,

			/**
			 * @type {string} Заголовок preloader
			 */
			loadingTitle: "Загрузка...",

			/**
			 * @type {string} Подзаголовок preloader
			 */
			loadingSubtitle: "",

			/**
			 * @type {boolean} Показывать прогресс бар
			 */
			showProgress: false,

			/**
			 * @type {number} Прогресс загрузки (0-100)
			 */
			loadingProgress: 0,
			isInitialRouteLoadPending: true,
		}
	},
	watch: {
		resolvedShiftId: {
			handler(newId) {
				if (newId) {
					this.loadShiftData(newId, {
						suppressLegacyLoader: this.isJssLocation,
					})
				}
			},
			immediate: true,
		},
	},

	beforeDestroy() {
		if (this.storeNamespace === "getModelToShiftPreview") {
			this.$store.dispatch(`${this.storeNamespace}/resetPreviewShiftState`)
		}
	},

	methods: {
		dispatchShiftStore(action, payload) {
			return this.$store.dispatch(`${this.storeNamespace}/${action}`, payload)
		},
		/**
		 * Загружает все необходимые данные для указанной смены
		 * @param {string|number} shiftId
		 */
		async loadShiftData(shiftId, { suppressLegacyLoader = false } = {}) {
			if (suppressLegacyLoader) {
				this.isInitialRouteLoadPending = true
			}
			if (!suppressLegacyLoader) {
				this.showPreloader("Инициализация", "Загрузка данных смены...", true)
			}
			try {
				if (!suppressLegacyLoader) {
					this.updateProgress(30)
				}
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId,
				})

				if (!suppressLegacyLoader) {
					this.updateProgress(70)
				}
				if (this.modelInfoLabelObject?.flag_18_way) {
					const payload = {
						area_id: this.modelInfoLabelObject.area_id,
						shift_id: shiftId,
					}
					await this.$store.dispatch(
						"getSettingsFormSpeed/fetchSettings",
						payload
					)
				}
				if (!suppressLegacyLoader) {
					this.updateProgress(100)
				}
			} catch (error) {
				if (this.redirectIfShiftMissing(error)) {
					return
				}
				console.error("Ошибка инициализации:", error)
				this.$toast.error("Ошибка загрузки данных смены")
			} finally {
				if (!suppressLegacyLoader) {
					this.hidePreloader()
				}
				this.isInitialRouteLoadPending = false
			}
		},
		redirectIfShiftMissing(error) {
			if (error?.response?.status !== 404) {
				return false
			}
			this.$toast.error(
				error?.response?.data?.message || "Смена не найдена"
			)
			const prodId = localStorage.getItem("productionId")
			if (prodId) {
				this.$router.replace(
					"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/" +
						prodId
				)
			}
			return true
		},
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

		/**
		 * Сохраняет настройки формы
		 * @param {Object} payloadForm - данные формы
		 * @param {number} startLineSetting - начальная линия
		 * @param {number} endLineSetting - конечная линия
		 * @param {boolean} flagLineSetting - флаг включения линии
		 * @returns {Promise<void>}
		 * @emits close-dialog-settings
		 * @fires saveEditSettingsFormSpeed/saveSettings
		 * @fires getSettingsFormSpeed/fetchSettings
		 */
		async saveFormData(
			payloadForm,
			startLineSetting,
			endLineSetting,
			flagLineSetting
		) {
			this.showPreloader("Сохранение настроек", "Пожалуйста, подождите...")
			try {
				const payload = {
					area_id: this.modelInfoLabelObject.area_id,
					shift_id: this.resolvedShiftId,
					formsCount: payloadForm.formsCount,
					formsCount_switch: payloadForm.formsCount_switch,
					formsCount_setup: payloadForm.formsCount_setup,
					speed: payloadForm.speed,
					time_iter: payloadForm.time_iter,
					start_line_setting: startLineSetting,
					end_line_setting: endLineSetting,
					flag_line_setting: flagLineSetting,
				}
				this.updateProgress(30)
				await this.$store.dispatch(
					"saveEditSettingsFormSpeed/saveSettings",
					payload
				)
				this.updateProgress(70)
				this.$toast.success("Настройки успешно сохранены")
			} catch (error) {
				console.log(error)
				this.$toast.error("Не удалось сохранить настройки")
			} finally {
				this.showDialogSettings = false
				this.updateProgress(90)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Открывает диалог настроек и загружает текущие значения
		 * @returns {Promise<void>}
		 * @fires getSettingsFormSpeed/fetchSettings
		 */
		async isOpenDialogSettings() {
			this.showDialogSettings = true
			this.showPreloader("Загрузка настроек", "Получение данных...")
			const payload = {
				area_id: this.modelInfoLabelObject.area_id,
				shift_id: this.resolvedShiftId,
			}
			try {
				await this.$store.dispatch(
					"getSettingsFormSpeed/fetchSettings",
					payload
				)
			} catch (error) {
				console.log("Ошибка загрузки настроек", error)
				this.$toast.error("Ошибка загрузки настроек")
			} finally {
				this.hidePreloader()
			}
		},

		/**
		 * Обновляет данные модели через Vuex
		 * @param {Object} payload - данные модели
		 * @returns {Promise<void>}
		 * @emits close-dialog-edit
		 * @fires updateModelData/updateModel
		 * @fires getModelToShift/getModelShiftInformation
		 */
		async updateModelData(payload) {
			this.showPreloader("Обновление модели", "Сохранение изменений...", true)
			try {
				this.updateProgress(20)
				await this.$store.dispatch("updateModelData/updateModel", payload)
				this.updateProgress(60)
				this.$toast.success("Успешное редактирование данных модели")
			} catch (error) {
				this.$toast.error("Ошибка при редактировании данных модели")
			} finally {
				this.isShowDialogEditModel = false
				this.updateProgress(80)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Открывает диалог таблицы SAP и загружает данные
		 * @returns {Promise<void>}
		 * @fires getModelToShiftSAP/fetchModelShiftInformationSAP
		 */
		async openDialogTableSap() {
			this.isShowDialogTableSap = true
			this.showPreloader("Загрузка данных SAP", "Получение информации...", true)

			try {
				this.updateProgress(30)
				await this.$store.dispatch(
					"getModelToShiftSAP/fetchModelShiftInformationSAP",
					{
						shiftId: this.resolvedShiftId,
					}
				)
				this.updateProgress(70)
			} catch (error) {
				console.error("Ошибка загрузки данных SAP:", error)
				this.$toast.error("Ошибка загрузки данных SAP")
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Открывает диалог редактирования модели
		 * @param {Object} item - данные модели
		 * @param {number} modelId - ID модели
		 * @param {number} related_model_id - ID связанной модели
		 * @param {number} idx - индекс в списке
		 * @returns {void}
		 */
		async isOpenDialogEditModel(item, modelId /* related_model_id, idx */) {
			this.showPreloader(
				"Загрузка данных модели",
				"Подготовка к редактированию...",
				true
			)

			try {
				this.updateProgress(30)
				await this.$store.dispatch(
					"getCurrentModelData/fetchCurrentModelData",
					modelId
				)
				this.updateProgress(70)
				this.currentModelData = item
				this.currentModelId = modelId
				this.isShowDialogEditModel = true
			} catch (error) {
				this.$toast.error("Ошибка загрузки данных модели")
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Сохраняет данные итерации (формы)
		 * @param {number} currentCircle - текущий круг
		 * @param {number} boxNumber - номер
		 * @param {string} currentModel - модель в коробке
		 * @returns {Promise<void>}
		 * @fires saveFormСircleIteration/saveBoxFormIteration
		 * @fires getCircleIteration/getCircleIteration
		 */
		async saveForm(
			currentCircle,
			boxNumber,
			currentModel,
			skipType,
			_skipModelLabel = null
		) {
			const payloadS = {
				shift_id: this.resolvedShiftId,
				stage: currentCircle,
				box_index: boxNumber,
				box_value:
					skipType == null
						? currentModel
						: currentModel === null
						? skipType
						: currentModel + "-" + skipType,
			}
			this.showPreloader("Сохранение формы", "Обработка данных...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch(
					"saveFormСircleIteration/saveBoxFormIteration",
					payloadS
				)
				this.updateProgress(70)
				this.$toast.success("Успешное сохранение")
			} catch (error) {
				this.$toast.error("Ошибка сохранения")
			} finally {
				this.updateProgress(90)
				await this.$store.dispatch("getCircleIteration/getCircleIteration", {
					shiftId: this.resolvedShiftId,
				})
				await this.$nextTick()
				this.$refs.refDialogChangingCircle?.syncLocalForm?.()
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Сохраняет изменения в круге
		 * @param {number} currentCircle - номер круга
		 * @returns {Promise<void>}
		 * @fires saveСircleIteration/saveChanges
		 */
		async saveChanges(currentCircle) {
			this.showPreloader("Сохранение круга", "Обработка изменений...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("saveСircleIteration/saveChanges", {
					shift_id: this.resolvedShiftId,
					stage: currentCircle,
				})
				this.updateProgress(70)
				this.$toast.success("Успешное сохранение круга")
			} catch (error) {
				this.$toast.error("Ошибка сохранения круга")
			} finally {
				this.updateProgress(90)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Удаляет последний круг
		 * @param {number} currentCircle - текущий (последний) круг
		 * @returns {Promise<void>}
		 * @fires saveСircleIteration/deleteCircle
		 */
		async deleteCircle(currentCircle) {
			this.showPreloader("Удаление круга", "Обработка изменений...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("saveСircleIteration/deleteCircle", {
					shift_id: this.resolvedShiftId,
					stage: currentCircle,
				})
				this.updateProgress(70)
				this.$toast.success("Круг удалён")
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка удаления круга"
				)
			} finally {
				this.updateProgress(90)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Открывает диалог добавления новой модели и загружает справочники
		 * @returns {Promise<void>}
		 * @fires getAreasInDefects/fetchDefectsFirstLevel
		 * @fires getAreasInDefects/fetchDefectsSecondLevel
		 * @fires getAreaListModelWork/fetchAreaListModelWork
		 */
		async isShowDialogAddModel() {
			this.isShowDialogNewModel = true
			this.showPreloader("Загрузка данных", "Подготовка данных...", true)
			try {
				this.updateProgress(20)
				await this.$store.dispatch("getAreasInDefects/fetchDefectsFirstLevel", {
					areaId: this.modelInfoLabelObject.area_id,
				})
				await this.$store.dispatch(
					"getAreasInDefects/fetchDefectsSecondLevel",
					{
						// areaId: this.getModelInfoLabelObject.area_id,
						parentId: null,
					}
				)

				this.updateProgress(60)
				await this.$store.dispatch(
					"getAreaListModelWork/fetchAreaListModelWork",
					{
						layoutId: this.modelInfoLabelObject.id_layouts,
						areaId: this.modelInfoLabelObject.area_id,
					}
				)
				this.updateProgress(100)
			} catch (error) {
				console.error("Ошибка загрузки справочников:", error)
				this.$toast.error("Ошибка загрузки справочников")
			} finally {
				this.hidePreloader()
			}
		},

		/**
		 * Сохраняет новую модель
		 * @param {Object} payload - данные модели
		 * @returns {Promise<void>}
		 * @fires saveModelData/createModel
		 * @fires getModelToShift/getModelShiftInformation
		 */
		async saveModelData(payload) {
			this.showPreloader("Создание модели", "Сохранение новой модели...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("saveModelData/createModel", payload)
				this.updateProgress(70)
				this.$toast.success("Успешное сохранение новой модели")
			} catch (error) {
				this.$toast.error("Ошибка сохранения новой модели")
			} finally {
				this.updateProgress(90)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Открывает диалог подтверждения удаления модели
		 * @param {number} modelId - ID модели для удаления
		 * @returns {void}
		 */
		isShowDialogConfrimModel(modelId) {
			this.dialogConrimModel = true
			this.saveModelId = modelId
		},

		/**
		 * Подтверждает удаление модели
		 * @returns {Promise<void>}
		 * @fires deleteModel/delModel
		 * @fires getModelToShift/getModelShiftInformation
		 */
		async acceptDelete() {
			this.showPreloader("Удаление модели", "Обработка запроса...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("deleteModel/delModel", {
					modelId: this.saveModelId,
				})
				this.updateProgress(70)
				this.$toast.success("Успешное удаление модели")
			} catch (error) {
				this.$toast.error("Ошибка удаления модели")
			} finally {
				this.dialogConrimModel = false
				this.updateProgress(90)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Отправляет email-отчёт о смене
		 * @returns {Promise<void>}
		 * @fires sendEmailReport/sendReport
		 */
		async sendReport() {
			this.showPreloader("Отправка отчета", "Формирование и отправка...", true)
			const payload = {
				id: this.resolvedShiftId,
				shift: this.shiftNumber,
				day: this.modelInfoLabelObject.date,
				result_refact: this.modelInfoArray,
				total_result: this.totalSumModelInfo[0],
			}
			try {
				this.updateProgress(30)
				await this.$store.dispatch("sendEmailReport/sendReport", { payload })
				this.updateProgress(100)
				this.$toast.success(this.getMessage)
			} catch (error) {
				if (!this.redirectIfShiftMissing(error)) {
					this.$toast.error(
						error?.response?.data?.message || "Ошибка при отправке отчета"
					)
				}
			} finally {
				this.hidePreloader()
			}
		},

		/**
		 * Открывает диалог изменения кругов и загружает данные
		 * @returns {Promise<void>}
		 * @fires getCircleIteration/getCircleIteration
		 */
		async openModalChangeCircle() {
			this.isShowDialogChangingCircle = true
			this.showPreloader(
				"Загрузка данных круга",
				"Получение информации...",
				true
			)

			try {
				this.updateProgress(30)
				await this.$store.dispatch("getCircleIteration/getCircleIteration", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(70)
			} catch (error) {
				console.error("Ошибка при загрузке данных круга:", error)
				this.$toast.error("Ошибка при загрузке данных круга")
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		async refreshCircleData() {
			this.showPreloader(
				"Обновление данных",
				"Синхронизация информации...",
				true
			)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("getCircleIteration/getCircleIteration", {
					shiftId: this.resolvedShiftId,
				})
			} catch (error) {
				console.error("Ошибка при обновлении данных круга:", error)
				this.$toast.error("Ошибка при обновлении данных круга")
			} finally {
				this.updateProgress(70)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Открывает технический лист по артикулу
		 * @param {string} modelArticle - артикул модели
		 * @returns {Promise<void>}
		 * @fires getFirstList/fetchFirstList
		 */
		async showTechnicalList(modelArticle) {
			this.showPreloader(
				"Загрузка технического листа",
				"Получение данных...",
				true
			)
			try {
				this.updateProgress(20)
				await this.$store.dispatch("getFirstList/fetchFirstList", {
					modelArticle,
				})

				this.updateProgress(60)
				await this.$nextTick()

				this.updateProgress(80)
				this.renderingToPdf(this.getArticlesData)
				this.updateProgress(100)
			} catch (error) {
				this.$toast.error(
					error.response?.data?.message ||
						"Ошибка загрузки списка технических листов"
				)
			} finally {
				this.hidePreloader()
			}
		},

		async renderingToPdf(getArticlesData) {
			if (getArticlesData.length > 1) {
				this.isShowDialogModelSelection = true
				this.modelListDialog = getArticlesData
			} else {
				this.dialogRenderPdf = true
				await this.getPdf(getArticlesData[0])
			}
		},
		// функция выбора модели
		handleModelSelected(selection) {
			this.isShowDialogModelSelection = false
			this.getPdf(selection)
			this.dialogRenderPdf = true
		},
		// функция получения pdf по api
		async getPdf(img_url) {
			this.showPreloader("Загрузка PDF", "Получение файла...", true)
			try {
				this.updateProgress(20)
				await this.$store.dispatch(
					"getFileInstructionPdf/getFileInstructionPdf",
					img_url
				)

				this.updateProgress(60)
				const file = new Blob([this.getPdfData], { type: "application/pdf" })

				this.updateProgress(80)
				const fileURL = URL.createObjectURL(file)

				this.pdfUrl = fileURL

				this.updateProgress(90)
				this.renderPdf(fileURL)
				this.updateProgress(100)
			} catch (error) {
				this.showSnackbar = true
				this.backgroundSnackbarMessage = "error"
				this.textSnackbarMessage = "Ошибка загрузки технического листа"
			} finally {
				this.hidePreloader()
			}
		},
		// функция рендеринга pdf
		async renderPdf(fileURL) {
			pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

			const container = this.$refs.pdfViewer
			if (!container) {
				return
			}

			container.innerHTML = ""

			const pdf = await pdfjsLib.getDocument(fileURL).promise

			for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
				const page = await pdf.getPage(pageNum)

				const canvas = document.createElement("canvas")
				canvas.style.margin = "20px auto"
				const context = canvas.getContext("2d")
				container.appendChild(canvas)

				const viewport = page.getViewport({ scale: 1.5 })
				canvas.width = viewport.width
				canvas.height = viewport.height

				const renderContext = {
					canvasContext: context,
					viewport: viewport,
				}

				await page.render(renderContext).promise
			}
		},

		async calcDataModel() {
			this.showPreloader(
				"Расчет данных модели",
				"Обработка информации...",
				true
			)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("calcModelShift/calcModelShift", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(70)
				this.$toast.success("I see you")
				this.updateProgress(90)
				await this.dispatchShiftStore("getModelShiftInformation", {
					shiftId: this.resolvedShiftId,
				})
				this.updateProgress(100)
			} catch (error) {
				this.$toast.error(error)
			} finally {
				this.hidePreloader()
			}
		},
		async closedShift() {
			try {
				await this.$store.dispatch("closeShift/closedShift", {
					id: this.resolvedShiftId,
				})
				this.$emit("shiftClosed", this.resolvedShiftId)

				if (this.shiftId === null) {
					const prodId = this.modelInfoLabelObject.demo_now
						? this.modelInfoLabelObject.area_id
						: localStorage.getItem("productionId")
					this.$router.push(
						"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/" + prodId
					)
				}
			} catch (error) {
				this.$toast.error(error.response?.data?.message || error)
			}
		},
	},

	computed: {
		resolvedShiftId() {
			if (this.shiftId !== null && this.shiftId !== undefined && this.shiftId !== "") {
				return this.shiftId
			}

			return this.$route?.params?.id ?? null
		},
		isJssLocation() {
			return BASE_LOCATION === "Jss"
		},
		shouldRenderLegacyLoader() {
			if (!this.isLoading) {
				return false
			}

			if (!this.isJssLocation) {
				return true
			}

			return !this.isInitialRouteLoadPending
		},
		/**
		 * @typedef {Object} CircleData
		 * @property {Array} stages - этапы кругов
		 * @property {number} currentStage - текущий круг
		 */

		/**
		 * @returns {getCircleMainData} Данные о кругах смены из геттера хранилища
		 * @memberof ShiftInterface
		 */
		...mapGetters("getCircleIteration", ["getCircleMainData"]),

		...mapGetters("getFileInstructionPdf", ["getPdfData"]),

		...mapGetters("getCurrentModelData", [
			"getCurrentModel",
			"getStatusRelated",
			"getStatusWork",
			"getAreaWorkBatch",
		]),
		...mapGetters("sendEmailReport", ["getMessage"]),
		...mapGetters("getFirstList", ["getArticlesData"]),

		/**
		 * @returns {Object} Следующие артикулы для работы
		 * @memberof ShiftInterface
		 */
		...mapGetters("getModelWork", ["getNextWorkBatchArticlesAll"]),

		/**
		 * @returns {Array} Данные технического листа
		 * @memberof ShiftInterface
		 */
		...mapState("getFirstList", ["showArticlesData"]),

		/**
		 * @returns {Array} Данные моделей из SAP
		 * @memberof ShiftInterface
		 */
		...mapState("getModelToShiftSAP", ["modelInfoArraySAP"]),

		shiftStoreState() {
			return this.$store.state[this.storeNamespace] || {}
		},
		getRelatedModelData() {
			return this.$store.getters[`${this.storeNamespace}/getRelatedModelData`] || []
		},
		getModelInfoLabelObject() {
			return (
				this.$store.getters[`${this.storeNamespace}/getModelInfoLabelObject`] || {}
			)
		},

		modelsOptions() {
			const src = this.getRelatedModelData
			if (!Array.isArray(src)) return []
			return src.map(el => ({ id: el.id, model: el.model }))
		},

		/**
		 * @returns {Object} Основные данные смены: дата, статус, флаги и т.д.
		 * @property {string} date - дата смены
		 * @property {number} area_id - ID участка
		 * @property {number} id_layouts - ID раскладки
		 * @property {boolean} status - активна ли смена
		 * @property {boolean} flag_one_way - одно-поточная
		 * @property {boolean} flag_two_way - двух-поточная
		 * @property {boolean} flag_18_way - многопоточная
		 */
		modelInfoArray() {
			return this.shiftStoreState.modelInfoArray || []
		},
		modelInfoLabelObject() {
			return this.shiftStoreState.modelInfoLabelObject || {}
		},
		totalSumModelInfo() {
			return this.shiftStoreState.totalSumModelInfo || []
		},
		shiftNumber() {
			return this.shiftStoreState.shiftNumber || null
		},
		flagManyArticleDowntime() {
			return this.shiftStoreState.flagManyArticleDowntime || false
		},
		flagTwoWay() {
			return this.shiftStoreState.flagTwoWay || false
		},
		error() {
			return this.shiftStoreState.error || null
		},
	},
}
</script>
