<template>
	<div>
		<!-- Информационная панель смены -->
		<ShiftInfoLabel class="mt-2 mb-2" />

		<!-- Панель управления и кнопка добавления модели -->

		<ShiftControlPanel
			:unallocated-minutes-override="unallocatedDisplayMinutes"
			:enforce-close-within-one-minute-balance="true"
			:seriya-final-time-total-for-close="seriyaFinalTimeTotal"
			@sendReport="sendReport"
			@openDialogTableSap="openDialogTableSap"
			@openModalChangeCircle="openModalChangeCircle"
			@isOpenDialogSettings="isOpenDialogSettings"
			@isShowDialogAddModel="isShowDialogAddModel"
			@openTimeDistribution="showDialogTimeDistribution = true"
		/>

		<v-divider class="mt-2 mb-2"></v-divider>

		<!-- Таблица моделей -->
		<ShiftInformationTable
			:use-exit-snapshot-model-columns="
				!!modelInfoLabelObject.flag_18_way
			"
			@seriya-final-time-total="onSeriyaFinalTimeTotal"
			@isOpenDialogEditModel="isOpenDialogEditModel"
			@isShowDialogConfrimModel="isShowDialogConfrimModel"
			@showTechnicalList="showTechnicalList"
		/>

		<!-- Диалоги (модальные окна) -->
		<DialogAddNewModel
			:is-show-dialog-new-model.sync="isShowDialogNewModel"
			@saveModelData="saveModelData"
		/>

		<DialogEditModel
			:is-show-dialog-edit-model.sync="isShowDialogEditModel"
			:getStatusRelated="getStatusRelated"
			:model-data="dialogEditModelDataForDialog"
			:getStatusWork="getStatusWork"
			:model-id="dialogEditModelIdForDialog"
			:getAreaWorkBatch="getAreaWorkBatch"
			:is-interface-copy-snapshot="!!dialogEditSnapshotOverride"
			@updateModelData="updateModelData"
			@saveShiftInterfaceCopyDefects="saveShiftInterfaceCopyDefects"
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
			:shiftIdAbc="$route.params.id"
			:modelsOptions="modelsOptions"
			:use-recipe-from-settings-for-skip="true"
			:read-only="isCircleDialogReadOnly"
			@saveChanges="saveChanges"
			@deleteCircle="deleteCircle"
			@saveForm="saveForm"
			@refreshCircleData="refreshCircleData"
		/>

		<DialogTableSap :isShowDialogTableSap.sync="isShowDialogTableSap" />

		<DialogSettings
			:showDialogSettings.sync="showDialogSettings"
			:forced-hours="settingsDialogForcedHours"
			:read-only-settings="true"
			@saveFormData="saveFormData"
		/>

		<DialogTimeDistribution
			v-model="showDialogTimeDistribution"
			:shift-id="$route.params.id"
			:layout-id="modelInfoLabelObject.id_layouts"
			:area-id="modelInfoLabelObject.area_id"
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

import DialogChangingCircle from "@/components/operator-work-place-test/ui-components/DialogChangingCircle.vue"
import DialogAddNewModel from "@/components/shift-interface/dialogs/DialogAddNewModel.vue"
import DialogConfirmDeleteModel from "@/components/shift-interface/dialogs/DialogConfirmDeleteModel.vue"
import DialogEditModel from "@/components/shift-interface/dialogs/DialogEditModel.vue"
import DialogSettings from "@/components/shift-interface/dialogs/DialogSettings.vue"
import DialogTimeDistribution from "@/components/shift-interface/dialogs/DialogTimeDistribution.vue"
import DialogTableSap from "@/components/shift-interface/dialogs/DialogTableSap.vue"

import SystemPreloader from "@/components/common/SystemPreloaderApp.vue"
import DialogModelSelection from "@/components/shift-interface/dialogs/DialogModelSelection.vue"
import AddModelButton from "@/components/shift-interface/ui-components/AddModelButton.vue"
import ShiftControlPanel from "@/components/shift-interface/ui-components/ShiftControlPanel.vue"
import ShiftInfoLabel from "@/components/shift-interface/ui-components/ShiftInfoLabel.vue"
import ShiftInformationTable from "@/components/shift-interface/ui-components/ShiftInformationTable.vue"

import * as pdfjsLib from "pdfjs-dist"
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.entry"

// отрефаторить потом

import { httpServer } from "@/api/httpClient"
import { canBrl6OperatorExtendedShiftAccess } from "@/general-functions/brl6OperatorAccess"
import { mapGetters, mapState } from "vuex"

/** Как `SNAPSHOT_EXIT_ARTICLE` в ShiftInformationTable — артикул-заглушка для колонок snapshot. */
const SNAPSHOT_COPY_ARTICLE_PLACEHOLDER = "0000000"

export default {
	/**
	 * @vue-component ShiftInterfaceCopy
	 * @description Копия интерфейса смены (отдельный маршрут): отображение, редактирование, удаление моделей,
	 *              настройки, экспорт отчётов, интеграция с SAP и кругами.
	 */
	name: "ShiftInterfaceCopy",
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
		DialogTimeDistribution,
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
			 * @type {boolean} Распределение времени (учёт простоев)
			 */
			showDialogTimeDistribution: false,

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

			/**
			 * Синтетические данные модели для DialogEditModel при клике по колонке snapshot без строки model_work (без запроса fetchCurrentModelData).
			 * @type {Object|null}
			 */
			dialogEditSnapshotOverride: null,

			/**
			 * Сумма «Время итого, мин» (Итого: Серия) из таблицы; null — пока нет данных.
			 * @type {number|null}
			 */
			seriyaFinalTimeTotal: null,
		}
	},
	watch: {
		"$route.params.id": {
			handler(newId) {
				if (newId) {
					this.loadShiftData(newId)
				}
			},
			immediate: true,
		},
		isShowDialogEditModel(val) {
			if (!val) {
				this.dialogEditSnapshotOverride = null
			}
		},
	},

	methods: {
		/**
		 * @param {number|null} totalFinal — итог «Время итого, мин» по «Итого: Серия» (из таблицы)
		 */
		onSeriyaFinalTimeTotal(totalFinal) {
			this.seriyaFinalTimeTotal = totalFinal
		},

		/**
		 * Пересчёт brl4.period_results_snapshot на бэкенде (SNAP_AREA_ID); для прочих участков — no-op.
		 */
		async refreshSnapSnapshotFromServer(shiftId) {
			try {
				await httpServer.post(
					"/master_workplace/refresh_snap_period_snapshot",
					{ id_shift: shiftId },
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
			} catch (refErr) {
				console.warn(
					"ShiftInterfaceCopy: refresh_snap_period_snapshot",
					refErr
				)
			}
		},

		/**
		 * Загружает все необходимые данные для указанной смены
		 * @param {string|number} shiftId
		 */
		async loadShiftData(shiftId) {
			this.seriyaFinalTimeTotal = null
			try {
				sessionStorage.setItem(
					"andon.snapShiftModelsForId",
					String(shiftId)
				)
			} catch (_) {
				/* ignore */
			}
			this.showPreloader("Инициализация", "Загрузка данных смены...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch("getModelToShift/getModelShiftInformation", {
					shiftId,
				})
				await this.$store.dispatch("masterReport/getModelData", shiftId)

				if (this.modelInfoLabelObject?.flag_18_way) {
					try {
						await this.$store.dispatch(
							"getModelToShiftSAP/fetchModelShiftInformationSAP",
							{ shiftId }
						)
					} catch (sapErr) {
						console.warn(
							"ShiftInterfaceCopy: доп. загрузка моделей SAP для сопоставления колонок",
							sapErr
						)
					}
				}

				this.updateProgress(70)
				if (this.modelInfoLabelObject?.flag_18_way) {
					await this.refreshSnapSnapshotFromServer(shiftId)
					const payload = {
						area_id: this.modelInfoLabelObject.area_id,
						shift_id: shiftId,
					}
					await this.$store.dispatch(
						"getCircleIteration/loadCopyInterfaceCircleData",
						{ shiftId }
					)
					await this.$store.dispatch(
						"getSettingsFormSpeed/fetchSettings",
						payload
					)
					await this.$store.dispatch(
						"shiftInterfaceCopyDefects/fetchDefectTotalsForShift",
						{ id_shift: shiftId }
					)
				}
				this.updateProgress(100)
			} catch (error) {
				if (this.redirectIfShiftMissing(error)) {
					return
				}
				console.error("Ошибка инициализации:", error)
				this.$toast.error("Ошибка загрузки данных смены")
			} finally {
				this.hidePreloader()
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
		async saveFormData() {
			// ShiftInterfaceCopy: настройки только для просмотра, без записи в БД
			return
		},

		/**
		 * Открывает диалог настроек и загружает текущие значения
		 * @returns {Promise<void>}
		 * @fires getSettingsFormSpeed/fetchSettings
		 */
		async isOpenDialogSettings() {
			this.showPreloader("Загрузка настроек", "Получение данных...")
			const payload = {
				area_id: this.modelInfoLabelObject.area_id,
				shift_id: this.$route.params.id,
			}
			try {
				await this.refreshSnapSnapshotFromServer(this.$route.params.id)
				await this.$store.dispatch(
					"getCircleIteration/loadCopyInterfaceCircleData",
					{ shiftId: this.$route.params.id }
				)
				await this.$store.dispatch(
					"getSettingsFormSpeed/fetchSettings",
					payload
				)
				const snap = this.$store.getters[
					"getCircleIteration/getSnapshotTableMetrics"
				]
				await this.$store.dispatch(
					"getSettingsFormSpeed/applySnapshotTableMetrics",
					snap
				)
				this.showDialogSettings = true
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
				await this.$store.dispatch("getModelToShift/getModelShiftInformation", {
					shiftId: this.$route.params.id,
				})
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		/**
		 * Сохранение дефектов в отдельную таблицу (колонки snapshot без model_work).
		 * @param {Object} payload - id_shift, snapshot_column_key, model_name, article_display, defects
		 */
		async saveShiftInterfaceCopyDefects(payload) {
			this.showPreloader("Сохранение дефектов", "Запись в базу...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch(
					"shiftInterfaceCopyDefects/saveDefects",
					payload,
				)
				await this.$store.dispatch(
					"shiftInterfaceCopyDefects/fetchDefectTotalsForShift",
					{ id_shift: payload.id_shift },
				)
				this.updateProgress(100)
				this.$toast.success("Дефекты сохранены")
				this.isShowDialogEditModel = false
				this.dialogEditSnapshotOverride = null
			} catch (error) {
				console.error("saveShiftInterfaceCopyDefects", error)
				this.$toast.error("Ошибка сохранения дефектов")
			} finally {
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
						shiftId: this.$route.params.id,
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
			const isSnapshotPlaceholder =
				this.modelInfoLabelObject?.flag_18_way &&
				modelId != null &&
				String(modelId).startsWith("snapshot-exit-")

			if (isSnapshotPlaceholder) {
				this.dialogEditSnapshotOverride = this.buildSnapshotEditOverride(item)
				if (!this.dialogEditSnapshotOverride) {
					this.$toast.error("Нет данных для отображения")
					return
				}
				try {
					const defects = await this.$store.dispatch(
						"shiftInterfaceCopyDefects/fetchDefects",
						{
							id_shift: this.$route.params.id,
							snapshot_column_key: String(modelId),
						},
					)
					if (defects && defects.length) {
						this.dialogEditSnapshotOverride = {
							...this.dialogEditSnapshotOverride,
							array_defects: defects,
						}
					}
				} catch (e) {
					console.warn(
						"ShiftInterfaceCopy: не удалось загрузить дефекты snapshot",
						e,
					)
				}
				this.currentModelId = null
				await this.$nextTick()
				this.isShowDialogEditModel = true
				return
			}

			this.dialogEditSnapshotOverride = null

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
		 * Подготовка объекта для диалога редактирования по колонке snapshot: модель из шапки таблицы, артикул — заглушка.
		 * @param {Object} item - строка колонки из displayedModelInfoArray
		 * @returns {Object|null}
		 */
		buildSnapshotEditOverride(item) {
			if (!item || typeof item !== "object") {
				return null
			}
			const n = v =>
				typeof v === "number" && !Number.isNaN(v) ? v : 0
			const series =
				item.Series_Development &&
				String(item.Series_Development).trim() !== ""
					? item.Series_Development
					: "Серия"
			return {
				...item,
				id: null,
				snapshot_column_key:
					item.id != null ? String(item.id) : null,
				model: item.model ?? "",
				article: SNAPSHOT_COPY_ARTICLE_PLACEHOLDER,
				model_article_point: SNAPSHOT_COPY_ARTICLE_PLACEHOLDER,
				Series_Development: series,
				related_model_id: null,
				related_model_article: null,
				related_model_title: null,
				down_timers: Array.isArray(item.down_timers) ? item.down_timers : [],
				array_defects: Array.isArray(item.array_defects)
					? item.array_defects
					: [],
				area_in_out: Array.isArray(item.area_in_out) ? item.area_in_out : [],
				area_list_work: Array.isArray(item.area_list_work)
					? item.area_list_work
					: [],
				yield_budget: n(item.yield_budget),
				ku_budget: n(item.ku_budget),
				speed_budget: n(item.speed_budget),
				np_budget: n(item.np_budget),
				work_time: n(item.work_time),
			}
		},

		/**
		 * Сохраняет данные итерации (формы), в т.ч. тип пропуска — `box_value` = id + "-" + тип, как в ShiftInterface.
		 * После POST: refresh BRL4 snapshot, затем `loadCopyInterfaceCircleData` (merge snapshot + ASPM).
		 * @param {number} currentCircle
		 * @param {number} boxNumber
		 * @param {number|string|null} currentModel
		 * @param {string|null} skipType
		 * @param {string|null} [skipModelLabel] подпись модели с карточки — для БД, если id не найден на фронте
		 */
		async saveForm(
			currentCircle,
			boxNumber,
			currentModel,
			skipType,
			skipModelLabel = null
		) {
			const payload = {
				shift_id: this.$route.params.id,
				stage: currentCircle,
				box_index: boxNumber,
				box_value:
					skipType == null
						? currentModel
						: currentModel === null
							? skipType
							: String(currentModel) + "-" + skipType,
				...(skipModelLabel != null && String(skipModelLabel).trim() !== ""
					? { skip_model_label: String(skipModelLabel).trim() }
					: {}),
			}
			let saveOk = false
			this.showPreloader("Сохранение формы", "Обработка данных...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch(
					"saveFormСircleIteration/saveBoxFormIteration",
					payload
				)
				saveOk = true
				this.updateProgress(55)
				this.$toast.success("Успешное сохранение")
			} catch (error) {
				this.$toast.error("Ошибка сохранения")
			} finally {
				try {
					if (saveOk) {
						this.updateProgress(60)
						await this.refreshSnapSnapshotFromServer(this.$route.params.id)
						await this.$store.dispatch(
							"getCircleIteration/loadCopyInterfaceCircleData",
							{ shiftId: this.$route.params.id }
						)
						await this.$nextTick()
						this.$refs.refDialogChangingCircle?.syncLocalForm?.()
					}
					this.updateProgress(85)
					await this.$store.dispatch(
						"getModelToShift/getModelShiftInformation",
						{ shiftId: this.$route.params.id }
					)
				} catch (e) {
					console.error(e)
					if (saveOk) {
						this.$toast.error("Ошибка обновления данных после сохранения")
					}
				} finally {
					this.updateProgress(100)
					this.hidePreloader()
				}
			}
		},

		/**
		 * Сохраняет изменения в круге
		 * @param {number} currentCircle - номер круга
		 * @returns {Promise<void>}
		 * @fires saveСircleIteration/saveChanges
		 */
		async saveChanges(/* currentCircle */) {
			// ShiftInterfaceCopy: закрытие круга в БД не выполняется
			return
		},

		/**
		 * Удаляет последний круг
		 * @param {number} currentCircle - текущий (последний) круг
		 * @returns {Promise<void>}
		 * @fires saveСircleIteration/deleteCircle
		 */
		async deleteCircle(currentCircle) {
			try {
				await this.$store.dispatch("saveСircleIteration/deleteCircle", {
					shift_id: this.$route.params.id,
					stage: currentCircle,
				})
				this.$toast.success("Круг удалён")
				await this.refreshCircleData()
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка удаления круга"
				)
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
				await this.$store.dispatch("getModelToShift/getModelShiftInformation", {
					shiftId: this.$route.params.id,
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
				await this.$store.dispatch("getModelToShift/getModelShiftInformation", {
					shiftId: this.$route.params.id,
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
			const payload = { id: this.$route.params.id }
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
		 * @fires getCircleIteration/loadCopyInterfaceCircleData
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
				await this.$store.dispatch(
					"getCircleIteration/loadCopyInterfaceCircleData",
					{ shiftId: this.$route.params.id }
				)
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
				await this.refreshSnapSnapshotFromServer(this.$route.params.id)
				await this.$store.dispatch(
					"getCircleIteration/loadCopyInterfaceCircleData",
					{ shiftId: this.$route.params.id }
				)
			} catch (error) {
				console.error("Ошибка при обновлении данных круга:", error)
				this.$toast.error("Ошибка при обновлении данных круга")
			} finally {
				this.updateProgress(70)
				await this.$store.dispatch("getModelToShift/getModelShiftInformation", {
					shiftId: this.$route.params.id,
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
					shiftId: this.$route.params.id,
				})
				this.updateProgress(70)
				this.$toast.success("I see you")
				this.updateProgress(90)
				await this.$store.dispatch("getModelToShift/getModelShiftInformation", {
					shiftId: this.$route.params.id,
				})
				this.updateProgress(100)
			} catch (error) {
				this.$toast.error(error)
			} finally {
				this.hidePreloader()
			}
		},
	},

	computed: {
		/**
		 * @typedef {Object} CircleData
		 * @property {Array} stages - этапы кругов
		 * @property {number} currentStage - текущий круг
		 */

		/**
		 * @returns {getCircleMainData} Данные о кругах смены из геттера хранилища
		 * @memberof ShiftInterfaceCopy
		 */
		...mapGetters("getCircleIteration", ["getCircleMainData"]),

		...mapGetters("getFileInstructionPdf", ["getPdfData"]),
		...mapGetters("getModelToShift", [
			"getRelatedModelData",
			"getModelInfoLabelObject",
		]),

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
		 * @memberof ShiftInterfaceCopy
		 */
		...mapGetters("getModelWork", ["getNextWorkBatchArticlesAll"]),

		/**
		 * @returns {Array} Данные технического листа
		 * @memberof ShiftInterfaceCopy
		 */
		...mapState("getFirstList", ["showArticlesData"]),

		/**
		 * @returns {Array} Данные моделей из SAP
		 * @memberof ShiftInterfaceCopy
		 */
		...mapState("getModelToShiftSAP", ["modelInfoArraySAP"]),

		modelsOptions() {
			const src = this.getRelatedModelData
			if (!Array.isArray(src)) return []
			return src.map(el => ({ id: el.id, model: el.model }))
		},

		/**
		 * Нерспределённое время, мин: время смены − итог «Время итого, мин» (Итого: Серия).
		 * `undefined` — пока нет итога из таблицы (плашка использует `another2` из API).
		 * @returns {number|undefined}
		 */
		unallocatedDisplayMinutes() {
			if (this.seriyaFinalTimeTotal == null) {
				return undefined
			}
			const ts = Number(this.modelInfoLabelObject?.time_shift)
			if (!Number.isFinite(ts)) {
				return undefined
			}
			const ft = Number(this.seriyaFinalTimeTotal)
			if (!Number.isFinite(ft)) {
				return undefined
			}
			return Math.round((ts - ft) * 100) / 100
		},

		/** Данные для DialogEditModel: синтетика snapshot или загруженная модель из Vuex */
		dialogEditModelDataForDialog() {
			if (this.dialogEditSnapshotOverride) {
				return this.dialogEditSnapshotOverride
			}
			return this.getCurrentModel
		},

		/** ID модели для диалога; для режима snapshot-колонки без model_work — null */
		dialogEditModelIdForDialog() {
			if (this.dialogEditSnapshotOverride) {
				return null
			}
			return this.currentModelId
		},

		/** Индексы колонок «Настроек» = круги из snapshot (как в «Смена круга») */
		settingsDialogForcedHours() {
			const data = this.getCircleMainData
			if (!data || typeof data !== "object") return []
			const nums = Object.keys(data)
				.map(k => Number(k))
				.filter(n => !Number.isNaN(n))
			return [...new Set(nums)].sort((a, b) => a - b)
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
		...mapState("getModelToShift", [
			"modelInfoArray",
			"modelInfoLabelObject",
			"totalSumModelInfo",
			"shiftNumber",
			"flagManyArticleDowntime",
			"flagTwoWay",

			"error",
		]),
		...mapState("auth", ["role"]),
		/** Copy по умолчанию только просмотр круга; оператор BRL6 — полное редактирование. */
		isCircleDialogReadOnly() {
			if (
				canBrl6OperatorExtendedShiftAccess({
					role: this.role,
					areaTitle: this.modelInfoLabelObject?.area_title,
					flag18Way: this.modelInfoLabelObject?.flag_18_way,
				})
			) {
				return false
			}
			return true
		},
	},
}
</script>
