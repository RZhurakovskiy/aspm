<template>
	<div class="text-caption">
		<div class="text-right mb-2">
			<ShiftExit @logOut="logOut" />
		</div>
		<WorkpieceDetail class="mb-2" />

		<v-sheet
			v-if="isSnapArea"
			class="mb-2 px-3 py-2 rounded"
			color="grey darken-4"
			dark
		>
			<div class="body-2 d-flex align-center flex-wrap">
				<span class="text-caption grey--text text--lighten-2">
					Последняя форма (рецепт):
				</span>
				<span class="snap-recipe-banner-value font-weight-medium ml-1">{{
					snapRecipeBannerDisplay
				}}</span>
				<v-spacer />
				<span
					v-if="snapBannerShiftId"
					class="text-caption font-weight-bold snap-banner-shift-id"
					:class="snapBannerShiftIdHighlightClass"
					:style="snapBannerShiftIdHighlightStyle"
					role="button"
					tabindex="0"
					title="Показать модели смены"
					@click="onSnapBannerShiftIdClick"
					@keydown.enter.prevent="onSnapBannerShiftIdClick"
					@keydown.space.prevent="onSnapBannerShiftIdClick"
				>
					ID смены: {{ snapBannerShiftId }}
				</span>
			</div>
			<template v-if="!resolvedShiftIdForSnapRecipe">
				<span class="text-caption mt-1 d-block grey--text text--darken-1">
					Нет открытой смены: рецепт по кругу из ASM недоступен; с линии — Influx (если
					настроен).
				</span>
			</template>
		</v-sheet>

		<DefectsListNavbar
			:area-id="areaId"
			:accent-background="accentBackground"
			:accent-background-color="accentBackgroundColor"
			:card-background="cardBackground"
			@show-dialog-model-list="showDialogModelList"
			@show-dialog-complete-work-model="showDialogCompleteWorkModel"
		/>

		<v-divider class="mt-5 mb-2"></v-divider>
		<OperatingTimeControlPanel
			class="mt-2"
			:use-production-output-dialog="isMgc"
			:masterCurrentBatch="masterCurrentBatch"
			:nextWorkBatchArticles="nextWorkBatchArticles"
			:statusWorkBatchNextArticleArticlesMany="
				statusWorkBatchNextArticleArticlesMany
			"
			:statusLoadingStart="statusLoadingStart"
			:loader-status-skeleton="loaderStatusSkeleton"
			:loader-status-button="loaderStatusButton"
			:statusBtnDisabled="statusBtnDisabled"
			:show-dialog-changing-circle="showDialogChangingCircle"
			@start-develop="startDevelop"
			@complete-develop="completeDevelop"
			@isShowDialogSettings="isShowDialogSettings"
			@show-dialog-changing-circle="showDialogChangingCircle"
		/>

		<v-divider class="mt-2 mb-2"></v-divider>
		<div class="d-flex justify-space-between align-center">
			<DefectRegistrationGroupButtons
				class="mt-5 mb-2"
				:status-nrft-or-scrap="statusNrftOrScrap"
				:defects-listone-level="getDefectsFirst"
				:finalTotalQntNRFT="getDefectsNrftCount"
				:finalTotalQntSCRAP="getDefectsScrapCount"
				:loading-defect-card="loadingDefectCard"
				@change-list-status="changeListStatus"
				@add-mass-defect="addMassDefect"
				@reset-defect-qnt="resetDefectQnt"
			/>
		</div>

		<DefectsCards
			:defectsActive="defectsSecondLevelActive"
			:defectsNotActive="defectsSecondLevelNotActive"
			:red-card-background="redCardBackground"
			:accent-background-color1="accentBackgroundColor1"
			:status-nrft-or-scrap="statusNrftOrScrap"
			:loading-defect-card="loadingDefectCard"
			@is-show-fix-defect-dialog="isShowFixDefectDialog"
		/>

		<FixDefectDialog
			:is-show-dialog-fix-defect.sync="isShowDialogFixDefect"
			:accent-background-color="accentBackgroundColor"
			:card-background="cardBackground"
			:button-cansel-background="buttonCanselBackground"
			:accent-background="accentBackground"
			:flag-one-way="flagOneWay"
			:array-buff="arrayBuff"
			:master-current-batch="masterBatchForFixDefect"
			:defects-list-two-level="[]"
			:external-defect-item="saveItem"
			@complete-fix-defect="onCompleteFixDefectFromDialog"
		/>

		<DialogCompleteWork
			:isCompleteWorkDialog.sync="isCompleteWorkDialog"
			:qntProductionEntrance="qntProductionEntrance"
			:qntProductionExit="qntProductionExit"
			:cardBackground="cardBackground"
			:statusLoadingStart="statusLoadingStart"
			:dataGetFinalWorkBatchCloseInOut="dataGetFinalWorkBatchCloseInOut"
			:accentBackgroundColor="accentBackgroundColor"
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			@save-data-complete-works="saveDataCompleteWorks"
		/>

		<DialogModelList :is-open-dialog-model-list.sync="isOpenDialogModelList" />

		<DialogSnapShiftModels
			:is-open.sync="isSnapShiftModelsDialogOpen"
			:shift-id="snapBannerShiftId"
			:models="snapShiftModelsDialogRows"
			:loading="snapShiftModelsDialogLoading"
			:recipe-label="snapRecipeLabelForDialog"
			:dialog-title="snapShiftModelsDialogTitle"
		/>

		<DialogMassDefect
			:is-show-mass-defect-dialog.sync="isShowMassDefectDialog"
			:array-model-list-to-work="modelListForMassDefectSnap"
			:defects-list-one-level="getDefectsFirst"
			:all-defects="getDefects?.defects || []"
			:defect-id="defectId"
			:defect-type-model="defectTypeModel"
			:qnt-defect-model="qntDefectModel"
			:type-defect="typeDefect"
			:array-buff="arrayBuff"
			:card-background="cardBackground"
			:accent-background-color="accentBackgroundColor"
			:accent-background="accentBackground"
			:button-cansel-background="buttonCanselBackground"
			@save-mass-defect="saveMassDefect"
		/>

		<DialogSettings
			:showDialogSettings.sync="showDialogSettings"
			:formData="formData"
			@saveSettings="saveSettings"
		/>

		<DialogChangingCircle
			ref="refDialogChangingCircle"
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:isShowDialogChangingCircle.sync="isShowDialogChangingCircle"
			:getCircleMainData="getCircleMainData"
			:nextWorkBatchArticlesAll="nextWorkBatchArticlesAll"
			:shiftIdAbc="getShiftData.id"
			:initialLoading="isCircleLoading"
			@saveForm="saveForm"
			@saveChanges="saveChanges"
			@deleteCircle="deleteCircle"
			@refreshCircleData="getCircleIteration"
		/>
	</div>
</template>

<script>
/**
 * @module DefectsList
 * @description Компонент отображает список дефектов и предоставляет функционал управления ими.
 */

/**
 * @typedef {Object} DefectData
 * @property {number|null} savedIdDefect - ID сохраненного дефекта.
 * @property {number|null} savedIndex - Индекс выбранного дефекта.
 * @property {number|null} lastSavedIndex - Последний индекс NRFT-дефекта.
 * @property {number|null} lastIndexScrap - Последний индекс SCRAP-дефекта.
 * @property {string} nrftOrScrap - Тип последнего зафиксированного дефекта: `'nrft'` или `'scrap'`.
 * @property {string} backgroundSnackbarMessage - Цвет фона сообщения Snackbar.
 * @property {string} textSnackbarMessage - Текст сообщения Snackbar.
 * @property {boolean} statusNrftOrScrap - Флаг выбора между `NRFT` и `SCRAP`.
 * @property {boolean} loadingDefectCard - Флаг загрузки карточек дефектов.
 * @property {Array} nextWorkBatchArticles - Массив следующих моделей к работе.
 * @property {Array} masterCurrentBatch - Текущая партия работы.
 * @property {Array} masterNextBatch - Следующая партия наработок.
 * @property {number} statusWorkBatchNextArticle - Статус следующей наработки.
 * @property {number} statusWorkBatch - Общий статус наработки.
 * @property {number} statusWorkBatchArticlesMany - Статус связанных наработок.
 * @property {number} statusWorkBatchNextArticleArticlesMany - Статус следующих наработок.
 * @property {boolean} loaderStatusSkeleton - Флаг отображения скелетона загрузки.
 * @property {boolean} loaderStatusButton - Флаг загрузки кнопок.
 * @property {boolean} statusLoadingStart - Флаг начальной загрузки.
 * @property {Array} nextWorkBatchArticlesAll - Все модели для работы.
 * @property {Array} dataGetFinalWorkBatchCloseInOut - Данные по закрытию наработки (вход/выход).
 * @property {boolean} statusBtnDisabled - Флаг блокировки кнопок.
 * @property {boolean} shouldContinueRecursion - Флаг продолжения рекурсивных вызовов.
 * @property {number|null} developmentId - ID текущей наработки.
 * @property {boolean} isCompleteWorkDialog - Открыт ли диалог завершения работы.
 * @property {number|null} qntProductionEntrance - Количество изделий на входе.
 * @property {number|null} qntProductionExit - Количество изделий на выходе.
 * @property {boolean} isOpenDialogModelList - Открыт ли диалог списка моделей.
 * @property {boolean} isShowDialogFixDefect - Открыт ли диалог исправления дефекта.
 * @property {Array} arrayBuff - Список статусов участка (текущий/предыдущий).
 * @property {Array} defectsListOneLevel - Список дефектов первого уровня.
 * @property {Array} defectsListTwoLevel - Список дефектов второго уровня.
 * @property {Array} arrayModelListToWork - Список моделей для работы.
 * @property {boolean} isShowMassDefectDialog - Открыт ли диалог массового дефекта.
 * @property {number|null} defectId - ID дефекта.
 * @property {string|null} defectTypeModel - Тип дефекта ('nrft'/'scrap').
 * @property {number|null} qntDefectModel - Количество дефектов.
 * @property {Array} typeDefect - Типы дефектов: ['nrft', 'scrap'].
 * @property {number|null} intervalId - ID интервала активности.
 * @property {number|null} intervalIdUpdateStatusActivityArea - ID интервала обновления активности.
 * @property {number|null} recursiveFunctionIdInterval - ID рекурсивной функции.
 * @property {*} defectsQuantityData - Данные по количеству дефектов.
 * @property {number|null} finalTotalQntNRFT - Общее количество дефектов.
 * @property {axios.CancelTokenSource|null} cancelTokenSource - Источник токена отмены Axios.
 * @property {boolean} isComponentMounted - Флаг монтирования компонента.
 * @property {Array<Function>} cleanupFunctions - Функции очистки при размонтировании.
 *
 * @returns {DefectData} Возвращает объект с внутренним состоянием компонента.
 */
/* импорт переменных цветов */
import {
    accentBackground,
    accentBackgroundColor,
    accentBackgroundColor1,
    buttonCanselBackground,
    cardBackground,
    redCardBackground,
} from "@/constans/colors.js"

/* импорты общих UI компонентов */
import GoBackButton from "@/components/general-ui/GoBackButton.vue"
import Preloader from "@/components/general-ui/Preloader.vue"
import ShiftExit from "@/components/general-ui/ShiftExit.vue"
import WorkpieceDetail from "@/components/general-ui/WorkpieceDetail.vue"
import DialogSettings from "@/components/shift-interface/dialogs/DialogSettings.vue"
/* импорты дочерних компонентов */
import DefectRegistrationGroupButtons from "@/components/defects-list/DefectRegistrationGroupButtons.vue"

import DefectsCards from "@/components/defects-list/Defects-cards.vue"
import DefectsListNavbar from "@/components/defects-list/Defects-list-navbar.vue"
import DialogCompleteWork from "@/components/defects-list/Dialog-complete-work"
import FixDefectDialog from "@/components/defects-list/Dialog-fix-defect.vue"
import DialogModelList from "@/components/defects-list/Dialog-model-list.vue"
import DialogSnapShiftModels from "@/components/defects-list/Dialog-snap-shift-models.vue"
import OperatingTimeControlPanel from "@/components/defects-list/Operating-time-control-panel.vue"

import DialogMassDefect from "@/components/defects-list/Dialog-mass-defect.vue"
import DialogChangingCircle from "@/components/operator-work-place-test/ui-components/DialogChangingCircle.vue"

/*  импорт http */
import { httpServer } from "@/api/httpClient"

import {
	collectModelsForRecipeLookup,
	collectUniqueModelsFromCircleMainData,
	findRecipeMatchedModelName,
	lastFormRecipeDisplayLabel,
	pickLastEndFormItem,
	pickBannerCircleStage,
	pickEarliestOpenShiftId,
	resolveSnapBannerMaxStageNumber,
	snapshotColumnKeyForModelName,
} from "@/general-functions/circleFormRecipeDisplay.js"
import {
	filterModelWorkByShift,
	findModelWorksMatchingRecipeBanner,
	isRecipeInShiftModelList,
} from "@/general-functions/snapRecipeScrapModelMatch.js"
import {
	normalizeDateYmd,
	resolveNearestSnapShiftId,
} from "@/general-functions/snapShiftSchedule.js"

import { mapGetters, mapState } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"

/** Артикул-заглушка колонок snapshot (как в ShiftInterfaceCopy / ShiftInformationTable). */
const SNAPSHOT_COPY_ARTICLE_PLACEHOLDER = "0000000"

export default {
	name: "DefectsListTestCopy",
	components: {
		// Общие UI

		GoBackButton,
		Preloader,

		// дочерние UI
		DefectsListNavbar,
		DefectsCards,
		DefectRegistrationGroupButtons,
		OperatingTimeControlPanel,
		DialogCompleteWork,
		DialogModelList,
		DialogSnapShiftModels,
		DialogMassDefect,
		DialogSettings,
		ShiftExit,

		DialogChangingCircle,
		FixDefectDialog,
		WorkpieceDetail,
	},
	data() {
		return {
			/* Переменные для логики подсчета дефектов */
			savedIdDefect: null,
			savedIndex: null,
			lastSavedIndex: null,
			lastIndexScrap: null,
			nrftOrScrap: "",

			/* пропсы в компонент --- MessageSnackbar*/

			backgroundSnackbarMessage: "",
			textSnackbarMessage: "",

			/* пропсы в компонент --- DefectsCards и в --- DefectRegistrationGroupButtons*/

			statusNrftOrScrap: false,
			loadingDefectCard: false,

			/* пропсы в компонент --- OperatingTimeControlPanel */
			nextWorkBatchArticles: [],
			masterCurrentBatch: [],
			masterNextBatch: null,
			statusWorkBatchNextArticle: null,
			statusWorkBatch: null,
			statusWorkBatchArticlesMany: null,
			statusWorkBatchNextArticleArticlesMany: null,
			loaderStatusSkeleton: false,
			loaderStatusButton: false,
			statusLoadingStart: false,
			nextWorkBatchArticlesAll: [],
			dataGetFinalWorkBatchCloseInOut: [],
			statusBtnDisabled: false,
			/* флаг статуса рекурсии */
			shouldContinueRecursion: true,

			/* ID наработки */
			developmentId: null,

			/* пропсы в компонент --- DialogCompleteWork*/
			isCompleteWorkDialog: false,
			qntProductionEntrance: null,
			qntProductionExit: null,
			isShowDialogChangingCircle: false,
			// Лоадер для первичной загрузки данных окна смены круга
			isCircleLoading: false,
			/* пропсы в компонент --- DialogCompleteWork*/
			isOpenDialogModelList: false,
			isShowDialogFixDefect: false,

			arrayBuff: [
				{
					title: "Этот участок",
					status: "current",
				},
				{
					title: "Предыдущий участок",
					status: "previous",
				},
			],
			/* пропсы в компонент --- DialogMassDefect*/
			arrayModelListToWork: [],
			isShowMassDefectDialog: false,
			defectId: null,
			defectTypeModel: null,
			qntDefectModel: null,
			typeDefect: [
				{
					title: "nrft",
				},
				{
					title: "scrap",
				},
			],
			intervalId: null,
			intervalIdUpdateStatusActivityArea: null,
			recursiveFunctionIdInterval: null,
			cancelTokenSource: null,
			isComponentMounted: true,
			cleanupFunctions: [],

			formData: {
				formsCount: {},
				speed: {},
			},
			showDialogSettings: false,
			shiftId: null,
			flagOneWay: false,

			saveItem: null,

			/** SNAP_AREA_ID: интервал опроса круга для плашки рецепта */
			intervalSnapRecipeId: null,
			/** Подпись рецепта с линии (Influx enter_recipe), приоритет над кругом */
			snapInfluxRecipeValue: "",
			/** Подсветка id смены после клика по карточке дефекта: ok | fail | null */
			snapBannerShiftIdHighlight: null,
			/** Кэш result_refract по id смены (getModel2Shift) для подсветки */
			snapShiftRefractByShiftId: {},
			isSnapShiftModelsDialogOpen: false,
			snapShiftModelsDialogLoading: false,
			snapShiftModelsDialogRows: [],
			snapShiftModelsDialogTitle: "",
		}
	},

	mounted() {
		this.fetchDefectsSecondLevel()
		this.setupIntervals()
		this.updateStatusActivityArea()
		this.intervalIdUpdateStatusActivityArea = setInterval(() => {
			this.updateStatusActivityArea()
		}, 15000)
		this.getModelWork()
		this.getAreaIdTitle()
		this.$store.dispatch("statusArrayShiftBatch/fetchStatusArrayShiftBatch", {
			areaId: this.areaId,
		})
	},

	watch: {
		isSnapArea() {
			this.syncSnapRecipePolling()
			this.snapBannerShiftIdHighlight = null
		},
		"getShiftData.id"() {
			this.syncSnapRecipePolling()
		},
		resolvedShiftIdForSnapRecipe() {
			this.syncSnapRecipePolling()
		},
		snapRecipeBannerDisplay() {
			this.snapBannerShiftIdHighlight = null
		},
		snapBannerShiftId(id) {
			this.snapBannerShiftIdHighlight = null
			if (this.isSnapArea && id) {
				for (const sid of this.collectSnapShiftIdsForHighlight()) {
					this.ensureSnapShiftRefractModels(sid)
				}
			}
		},
	},

	/**
	 * @description Очистка интервала при размонтировании компонента
	 */

	beforeDestroy() {
		this.isComponentMounted = false
		this.shouldContinueRecursion = false

		if (this.cancelTokenSource) {
			this.cancelTokenSource.cancel("Компонент размонтирован")
		}

		clearTimeout(this.recursiveFunctionIdInterval)
		clearInterval(this.intervalIdUpdateStatusActivityArea)
		this.clearSnapRecipeInterval()
		this.cleanupFunctions.forEach(cleanup => cleanup())
	},
	methods: {
		clearSnapRecipeInterval() {
			if (this.intervalSnapRecipeId != null) {
				clearInterval(this.intervalSnapRecipeId)
				this.intervalSnapRecipeId = null
			}
		},

		syncSnapRecipePolling() {
			this.clearSnapRecipeInterval()
			if (!this.isSnapArea) {
				this.snapInfluxRecipeValue = ""
				return
			}
			this.fetchSnapInfluxRecipeBanner()
			if (this.resolvedShiftIdForSnapRecipe) {
				this.bootstrapSnapRecipeData()
			}
			this.intervalSnapRecipeId = setInterval(() => {
				this.fetchSnapInfluxRecipeBanner()
				if (this.resolvedShiftIdForSnapRecipe) {
					this.refreshSnapCircleIteration()
				}
			}, 3000)
		},

		async fetchSnapInfluxRecipeBanner() {
			if (!this.isSnapArea || !this.isComponentMounted) return
			try {
				const { data } = await httpServer.post(
					"/master_workplace/get_snap_last_influx_recipe",
					{ area_id: this.areaId }
				)
				const v =
					data &&
					data.value != null &&
					String(data.value).trim() !== ""
						? String(data.value).trim()
						: ""
				this.snapInfluxRecipeValue = v
			} catch (e) {
				console.warn("DefectsList: get_snap_last_influx_recipe", e)
			}
		},

		async bootstrapSnapRecipeData() {
			const shiftId = this.resolvedShiftIdForSnapRecipe
			if (!shiftId || !this.isSnapArea) return
			try {
				await this.$store.dispatch("getSettingsFormSpeed/fetchSettings", {
					area_id: this.areaId,
					shift_id: shiftId,
				})
			} catch (e) {
				console.warn("DefectsList: fetchSettings для плашки рецепта", e)
			}
			await this.refreshSnapCircleIteration()
		},

		async refreshSnapCircleIteration() {
			const shiftId = this.resolvedShiftIdForSnapRecipe
			if (!shiftId || !this.isSnapArea) return
			try {
				await this.$store.dispatch(
					"getCircleIteration/loadCopyInterfaceCircleData",
					{ shiftId }
				)
				const snap = this.$store.getters[
					"getCircleIteration/getSnapshotTableMetrics"
				]
				await this.$store.dispatch(
					"getSettingsFormSpeed/applySnapshotTableMetrics",
					snap
				)
			} catch (e) {
				console.warn("DefectsList: loadCopyInterfaceCircleData (SNAP)", e)
				try {
					await this.$store.dispatch("getCircleIteration/getCircleIteration", {
						shiftId,
					})
				} catch (e2) {
					console.warn("DefectsList: getCircleIteration fallback", e2)
				}
			}
		},

		async fetchDefectsSecondLevel() {
			const payload = {
				id_area: this.$route.params.id,
				id_defects_1lvl: null,
			}
			try {
				this.$store.dispatch("getTop16Defects/fetchDefectsSecondLevel", {
					payload,
				})
			} catch (error) {
				console.log(error)
			}
		},
		/**
		 * Сохраняет изменения в круге
		 * @param {number} currentCircle - номер круга
		 * @returns {Promise<void>}
		 * @fires saveСircleIteration/saveChanges
		 */
		async saveChanges(currentCircle) {
			try {
				await this.$store.dispatch("saveСircleIteration/saveChanges", {
					shift_id: this.$route.params.id,
					stage: currentCircle,
				})
				this.$toast.success("Успешное сохранение круга")
			} catch (error) {
				this.$toast.error("Ошибка сохранения круга")
			}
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
				this.getCircleIteration()
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка удаления круга"
				)
			}
		},
		/**
		 * Сохраняет данные итерации коробки (формы)
		 * @param {number} currentCircle - текущий круг
		 * @param {number} boxNumber - номер коробки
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
			try {
				await this.$store.dispatch(
					"saveFormСircleIteration/saveBoxFormIteration",
					{
						shift_id: this.getShiftData.id,
						stage: currentCircle,
						box_index: boxNumber,
						box_value:
							skipType == null
								? currentModel
								: currentModel === null
								? skipType
								: currentModel + "-" + skipType,
					}
				)
				this.$toast.success("Успешное сохранение")
			} catch (error) {
				this.$toast.error("Ошибка сохранения")
			} finally {
				await this.$store.dispatch("getCircleIteration/getCircleIteration", {
					shiftId: this.getShiftData.id,
				})
				await this.$nextTick()
				this.$refs.refDialogChangingCircle?.syncLocalForm?.()
			}
		},
		async getCircleIteration() {
			this.$store.dispatch("getCircleIteration/getCircleIteration", {
				shiftId: this.getShiftData.id,
			})
		},
		showDialogChangingCircle() {
			this.isShowDialogChangingCircle = true
			this.isCircleLoading = true
			this.getCircleIteration()
			Promise.resolve()
				.then(() => {})
				.finally(() => (this.isCircleLoading = false))
		},

		async getAreaIdTitle() {
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchAreaTitle",
					{
						areaId: this.$route.params.id,
					}
				)
				this.flagOneWay = data.flag_one_way
			} catch (error) {
				console.log("Ошибка при получении названия участка:", error)
			}
		},
		logOut() {
			httpServer
				.post("/auth/logout")
				.then(() => {
					this.$router.push("/")
				})
				.catch(err => {
					console.error("Logout failed:", err)
				})
		},
		async isShowDialogSettings() {
			this.showDialogSettings = true

			const payload = {
				area_id: this.$route.params.id,
				shift_id: this.shiftId,
			}
			try {
				const response = await httpServer.post(
					"/master_workplace/getSettingsFormSpeed ",
					payload
				)
				this.formData.formsCount = response.data.formsCount
				this.formData.speed = response.data.speed
			} catch (error) {
				console.log("Ошибка сохранения данных", error)
			}
		},
		async saveSettings(formData) {
			const payload = {
				area_id: this.$route.params.id,
				shift_id: this.shiftId,
				formsCount: formData.formsCount,
				speed: formData.speed,
			}
			try {
				const response = await httpServer.post(
					"/master_workplace/editSettingsFormSpeed",
					payload
				)
				this.$toast.success("Успешное изменение данных")
			} catch (error) {
				console.log("Ошибка сохранения данных", error)
				this.$toast.error("Ошибка изменения данных")
			} finally {
				this.showDialogSettings = false
			}
		},

		/**
		 * @description Отправляет сигнал активности на сервер
		 */
		updateStatusActivityArea() {
			httpServer
				.post(
					"/andon/update_status_activity_area",
					{ id: this.$route.params.id },
					{
						headers: {
							Authorization: `Bearer ${localStorage.jwt}`,
						},
					}
				)
				.then(async () => {})
				.catch(error => {
					console.log("Ошибка ответа с сервера ", error)
				})
		},

		/**
		 * @description API для получения ID наработки, избыточное API, ID наработки можно получать в рекурсивном вызове API - getModelWork(), нужно поменять логику на серверной части
		 */
		// async getWorkBatchList() {
		// 	try {
		// 		const response = await httpServer.post('/ControlList/work_batch_list', {
		// 			area_id: this.areaId,
		// 		})
		// 		if (response.data.length !== 0) {
		// 			const firstData = response.data[0]

		// 			this.arrayModelListToWork = firstData.article
		// 			this.developmentId = firstData.id
		// 		}
		// 	} catch (error) {
		// 		console.error(error)
		// 	}
		// },

		/**
		 * @description Функция открытия модального окна при фиксации дефекта.
		 *              Учитывает флаг flagOneWay и автоматически фиксирует дефект,
		 *              если количество дефектов второго уровня равно 1.
		 */

		/**
		 * `POST .../scrap_nrft_*` на бэкенде кладёт `id_model` в `id_model_work` (таблица
		 * записей дефекта по наработке). В `model_work_2_fix_work_batch_status` это поле
		 * **`model_work_id`** строки (не справочный `data_model.id`).
		 */
		idModelWorkForScrapPayload(row) {
			if (!row || typeof row !== "object") return undefined
			const mw = row.model_work_id
			if (mw != null && String(mw).trim() !== "") return mw
			const dmId = row.data_model?.id
			if (dmId != null && String(dmId).trim() !== "") return dmId
			return undefined
		},

		fixDefectDelimited(defectId, index, item) {
			this.savedId = defectId
			this.savedIndex = index
			this.saveItem = item

			const batch = this.masterBatchForFixDefect || []
			if (batch.length === 0) {
				this.$toast.error(
					this.isSnapArea
						? "Нет моделей в данных открытой смены для фиксации. Проверьте перенос моделей в смену."
						: "Для фиксации дефекта начните наработку"
				)
				return
			}

			// Если более одной модели в работе — запрашиваем выбор модели
			if (!this.flagOneWay || batch.length > 1) {
				this.isShowDialogFixDefect = true
				return
			}

			// Одна модель — фиксируем сразу по первой
			const currentModel = batch[0]
			if (!currentModel) {
				this.$toast.error(
					this.isSnapArea
						? "Модель по данным открытой смены не найдена"
						: "Модель в наработке не найдена"
				)
				return
			}

			const idModel = this.idModelWorkForScrapPayload(currentModel)
			if (idModel == null || String(idModel).trim() === "") {
				this.$toast.error(
					"Не удалось определить id наработки (model_work_id) для фиксации"
				)
				return
			}

			const payload = {
				id_model: idModel,
				id_area: this.areaId,
				defects_title: item.title,
				// quant не передаем для одиночной фиксации
				type_defect: this.statusNrftOrScrap ? "scrap" : "nrft",
				id_defect: item.id,
				type_area: "current",
			}

			httpServer
				.post("/ControlList/scrap_nrft_defect", payload)
				.then(() => {
					this.$toast.success("Дефект зафиксирован")
					this.getModelWork()
				})
				.catch(error => {
					const serverMsg =
						error?.response?.data?.message &&
						String(error.response.data.message).trim() !== ''
							? String(error.response.data.message)
							: null
					this.$toast.error(serverMsg || "Ошибка при фиксации дефекта")
					console.error(error)
				})
		},

		/** Строка-якорь для «Смена N за DD.MM» (плашка может быть не в arrayShiftBatch). */
		resolveSnapCalendarAnchorRow() {
			const batch = Array.isArray(this.arrayShiftBatch)
				? this.arrayShiftBatch
				: []
			const bannerKey = String(this.snapBannerShiftId ?? "").trim()
			if (bannerKey) {
				const inBatch = batch.find(s => String(s?.id) === bannerKey)
				if (inBatch) return inBatch
			}
			const gd = this.getShiftData
			if (
				gd &&
				bannerKey &&
				String(gd.id ?? "").trim() === bannerKey
			) {
				return gd
			}
			if (bannerKey) {
				return { id: bannerKey, date: gd?.date, shift: gd?.shift }
			}
			return gd || null
		},

		/** Все id открытых смен с тем же номером и датой, что у якоря (как колонки в ShiftInterface). */
		collectSnapCalendarPeerShiftIds() {
			const batch = Array.isArray(this.arrayShiftBatch)
				? this.arrayShiftBatch
				: []
			const anchor = this.resolveSnapCalendarAnchorRow()
			if (!anchor) return []
			const ymd = normalizeDateYmd(anchor.date)
			const sn =
				anchor.shift != null ? String(anchor.shift).trim() : ""
			if (!ymd || !sn) return []
			const out = []
			for (const s of batch) {
				if (
					s?.id != null &&
					normalizeDateYmd(s?.date) === ymd &&
					String(s?.shift ?? "").trim() === sn
				) {
					out.push(String(s.id))
				}
			}
			return out
		},

		/** Id смен для проверки: плашка + наработка + открытые с тем же номером и датой (как «Смена 2 за 18.05»). */
		collectSnapShiftIdsForHighlight() {
			const ids = []
			const add = v => {
				const k = v != null ? String(v).trim() : ""
				if (k && !ids.includes(k)) ids.push(k)
			}
			try {
				add(sessionStorage.getItem("andon.snapShiftModelsForId"))
			} catch (_) {
				/* ignore */
			}
			add(this.snapBannerShiftId)
			add(this.resolvedShiftIdForSnapRecipe)
			add(this.getShiftData?.id)
			for (const peerId of this.collectSnapCalendarPeerShiftIds()) {
				add(peerId)
			}
			return ids
		},

		/** Подпись рецепта для подсветки (без «—»). */
		resolveSnapRecipeLabelForHighlight() {
			const influx = (this.snapInfluxRecipeValue || "").trim()
			if (influx) return influx
			const circle = (this.snapLastFormRecipeLabel || "").trim()
			if (circle) return circle
			const display = (this.snapRecipeBannerDisplay || "").trim()
			return display && display !== "—" ? display : ""
		},

		modelWorkRowsFromVuexShiftModels(shiftIds) {
			const arr = this.$store.state.getModelToShift?.modelInfoArray || []
			const filtered = arr.filter(m =>
				shiftIds.includes(String(m.id_shift))
			)
			const src = filtered.length > 0 ? filtered : arr
			return src.map(m => ({ data_model: { model: m.model } }))
		},

		masterReportModelRowsForHighlight(shiftIds) {
			let mrId = null
			try {
				mrId = sessionStorage.getItem("andon.snapShiftModelsForId")
			} catch (_) {
				/* ignore */
			}
			const arr = this.$store.state.masterReport?.modelInfoArray || []
			if (!arr.length) return []
			if (mrId && shiftIds.includes(String(mrId))) {
				return arr.map(r => ({ data_model: { model: r.model } }))
			}
			return []
		},

		async preloadMasterReportShiftModels(shiftId) {
			const key = shiftId != null ? String(shiftId).trim() : ""
			if (!key) return
			try {
				await this.$store.dispatch("masterReport/getModelData", key)
			} catch (e) {
				console.warn("DefectsList: masterReport/getModelData", e)
			}
		},

		/** Модели смены из getModel2Shift (как колонки в интерфейсе смены). */
		async ensureSnapShiftRefractModels(shiftId, { bustCache = false } = {}) {
			const key = shiftId != null ? String(shiftId).trim() : ""
			if (!key) return []
			if (bustCache) {
				this.$delete(this.snapShiftRefractByShiftId, key)
			}
			const cached = this.snapShiftRefractByShiftId[key]
			if (Array.isArray(cached) && cached.length > 0) {
				return cached
			}
			if (!this._snapRefractLoadPromises) {
				this._snapRefractLoadPromises = Object.create(null)
			}
			if (this._snapRefractLoadPromises[key]) {
				return this._snapRefractLoadPromises[key]
			}
			this._snapRefractLoadPromises[key] = (async () => {
				let rows = []
				try {
					const liteRes = await httpServer.post(
						"/master_workplace/getModel2Shift_lite",
						{ id_shift: key }
					)
					if (Array.isArray(liteRes.data)) {
						rows = liteRes.data
					}
				} catch (e) {
					console.warn("DefectsList: getModel2Shift_lite", e)
				}
				if (rows.length === 0) {
					try {
						const fullRes = await httpServer.post(
							"/master_workplace/getModel2Shift",
							{ id_shift: key }
						)
						rows = Array.isArray(fullRes.data?.result_refract)
							? fullRes.data.result_refract
							: []
					} catch (e) {
						console.warn("DefectsList: getModel2Shift", e)
					}
				}
				if (rows.length === 0) {
					try {
						await this.$store.dispatch(
							"getModelToShift/getModelShiftInformation",
							{ shiftId: key }
						)
						rows = (
							this.$store.state.getModelToShift?.modelInfoArray || []
						).filter(m => String(m.id_shift) === key)
					} catch (e) {
						console.warn("DefectsList: getModelShiftInformation", e)
					}
				}
				if (rows.length > 0) {
					this.$set(this.snapShiftRefractByShiftId, key, rows)
				} else {
					this.$delete(this.snapShiftRefractByShiftId, key)
				}
				return rows
			})()
				.catch(err => {
					console.warn("DefectsList: getModel2Shift для подсветки", err)
					this.$delete(this.snapShiftRefractByShiftId, key)
					return []
				})
				.finally(() => {
					delete this._snapRefractLoadPromises[key]
				})
			return this._snapRefractLoadPromises[key]
		},

		refractRowsToModelWorkShape(rows) {
			return (rows || []).map(r => ({
				data_model: { model: r?.model },
			}))
		},

		async resolveSnapModelsForHighlight({ bustCache = false } = {}) {
			const shiftIds = this.collectSnapShiftIdsForHighlight()
			const allRows = this.getAllModelListData || []
			const merged = []
			const seenMw = new Set()
			const pushRow = row => {
				const k =
					row?.model_work_id ??
					row?.data_model?.id ??
					row?.id ??
					row?.data_model?.model
				if (k != null && seenMw.has(String(k))) return
				if (k != null) seenMw.add(String(k))
				merged.push(row)
			}
			for (const sid of shiftIds) {
				await this.preloadMasterReportShiftModels(sid)
			}
			for (const row of this.masterReportModelRowsForHighlight(shiftIds)) {
				pushRow(row)
			}
			for (const sid of shiftIds) {
				for (const row of filterModelWorkByShift(allRows, sid)) {
					pushRow(row)
				}
			}
			for (const row of this.modelWorkRowsFromVuexShiftModels(shiftIds)) {
				pushRow(row)
			}
			if (merged.length > 0) {
				return merged
			}
			const refractMerged = []
			for (const sid of shiftIds) {
				const rows = await this.ensureSnapShiftRefractModels(sid, {
					bustCache,
				})
				refractMerged.push(...rows)
			}
			const fromRefract = this.refractRowsToModelWorkShape(refractMerged)
			for (const row of fromRefract) pushRow(row)
			for (const row of this.modelWorkRowsFromVuexShiftModels(shiftIds)) {
				pushRow(row)
			}
			return merged
		},

		/** Клик по ID смены в плашке: список моделей смены (строка «Продукция» в ShiftInterface). */
		/**
		 * Имена моделей из snapshot круга для смены (как ShiftInterfaceCopy: refresh + merge).
		 * @param {string|number} shiftId
		 * @returns {Promise<string[]>}
		 */
		async fetchCircleModelNamesForShift(shiftId) {
			const key = String(shiftId).trim()
			if (!key) return []
			try {
				await httpServer.post(
					"/master_workplace/refresh_snap_period_snapshot",
					{ id_shift: key },
					{
						headers: {
							Authorization: `Bearer ${localStorage.jwt}`,
						},
					}
				)
			} catch (e) {
				console.warn(
					"DefectsList: refresh_snap_period_snapshot для диалога",
					key,
					e
				)
			}
			try {
				await this.$store.dispatch(
					"getCircleIteration/loadCopyInterfaceCircleData",
					{ shiftId: key }
				)
			} catch (e) {
				console.warn(
					"DefectsList: loadCopyInterfaceCircleData для диалога",
					key,
					e
				)
				try {
					await this.$store.dispatch(
						"getCircleIteration/getCircleIteration",
						{ shiftId: key, source: "snapshot" }
					)
				} catch (e2) {
					try {
						await this.$store.dispatch(
							"getCircleIteration/getCircleIteration",
							{ shiftId: key }
						)
					} catch (e3) {
						console.warn(
							"DefectsList: getCircleIteration для диалога",
							key,
							e3
						)
						return []
					}
				}
			}
			return collectUniqueModelsFromCircleMainData(this.getCircleMainData)
		},

		/** Модели смены для диалога: snapshot круга (SNAP) + getModel2Shift / наработка. */
		async resolveSnapModelsForDialog() {
			const primary = String(this.snapBannerShiftId || "").trim()
			const shiftIds = [
				...new Set(
					[primary, ...this.collectSnapShiftIdsForHighlight()].filter(Boolean)
				),
			]
			const merged = []
			const seenNames = new Set()
			const pushRows = rows => {
				for (const row of rows || []) {
					const name = String(
						row?.model ?? row?.data_model?.model ?? ""
					).trim()
					if (!name || seenNames.has(name)) continue
					seenNames.add(name)
					merged.push({
						...row,
						model: name,
					})
				}
			}
			const circleIds = [
				...new Set(
					[
						primary,
						...this.collectSnapCalendarPeerShiftIds(),
						...shiftIds,
					].filter(Boolean)
				),
			]
			for (const sid of circleIds) {
				const names = await this.fetchCircleModelNamesForShift(sid)
				pushRows(names.map(name => ({ model: name })))
			}

			const allRows = this.getAllModelListData || []
			for (const sid of shiftIds) {
				pushRows(filterModelWorkByShift(allRows, sid))
			}
			for (const sid of shiftIds) {
				try {
					const data = await this.$store.dispatch(
						"masterReport/getModelData",
						sid
					)
					if (Array.isArray(data?.result_refract)) {
						pushRows(data.result_refract)
					}
				} catch (e) {
					console.warn("DefectsList: getModelData для диалога", sid, e)
				}
				try {
					await this.$store.dispatch(
						"getModelToShift/getModelShiftInformation",
						{ shiftId: sid }
					)
					const vuexRows = (
						this.$store.state.getModelToShift?.modelInfoArray || []
					).filter(m => String(m.id_shift) === String(sid))
					pushRows(vuexRows)
				} catch (e) {
					console.warn(
						"DefectsList: getModelShiftInformation для диалога",
						sid,
						e
					)
				}
				const refract = await this.ensureSnapShiftRefractModels(sid, {
					bustCache: true,
				})
				pushRows(refract)
			}
			return merged
		},

		async openSnapShiftModelsDialog(title = "Модели смены") {
			if (!this.isSnapArea || !this.snapBannerShiftId) return
			this.snapShiftModelsDialogTitle = title
			this.isSnapShiftModelsDialogOpen = true
			this.snapShiftModelsDialogLoading = true
			this.snapShiftModelsDialogRows = []
			try {
				const rows = await this.resolveSnapModelsForDialog()
				this.snapShiftModelsDialogRows = rows
				if (rows.length === 0) {
					this.$toast.warning("Модели для этой смены не найдены")
				}
			} catch (e) {
				console.warn("DefectsList: openSnapShiftModelsDialog", e)
				this.$toast.error("Не удалось загрузить модели смены")
			} finally {
				this.snapShiftModelsDialogLoading = false
			}
		},

		onSnapBannerShiftIdClick() {
			this.openSnapShiftModelsDialog("Модели смены")
		},

		/** Зелёный/красный id смены: рецепт плашки есть/нет в моделях этой смены. */
		async updateSnapBannerShiftIdHighlightOnDefectClick() {
			if (!this.isSnapArea || !this.snapBannerShiftId) {
				this.snapBannerShiftIdHighlight = null
				return
			}
			const recipeLabel = this.resolveSnapRecipeLabelForHighlight()
			if (!recipeLabel) {
				this.snapBannerShiftIdHighlight = null
				return
			}
			const models = await this.resolveSnapModelsForHighlight({
				bustCache: true,
			})
			this.snapBannerShiftIdHighlight = isRecipeInShiftModelList(
				models,
				recipeLabel
			)
				? "ok"
				: "fail"
		},

		snapDefectStatusLabel(typeDefect) {
			const isBor = BASE_LOCATION === "Bor"
			if (typeDefect === "scrap") return "Брак"
			return isBor ? "НП" : "Ремонт"
		},

		/**
		 * SNAP: добавить строку в shift_interface_copy_defects для модели,
		 * совпадающей с рецептом плашки (зелёный чип в диалоге моделей).
		 */
		async addSnapShiftInterfaceCopyDefect(item) {
			const shiftId = String(this.snapBannerShiftId || "").trim()
			if (!shiftId) {
				this.$toast.error("Не задана смена для фиксации дефекта")
				return false
			}
			const recipeLabel = this.resolveSnapRecipeLabelForHighlight()
			if (!recipeLabel) {
				this.$toast.error("Рецепт для сопоставления модели не определён")
				return false
			}

			await this.fetchCircleModelNamesForShift(shiftId)
			const circleData = this.getCircleMainData
			const modelNames = collectUniqueModelsFromCircleMainData(circleData)
			const modelName = findRecipeMatchedModelName(modelNames, recipeLabel)
			if (!modelName) {
				this.$toast.error(
					"В смене нет модели, совпадающей с рецептом плашки"
				)
				return false
			}
			const snapshotKey = snapshotColumnKeyForModelName(
				modelName,
				circleData
			)
			if (!snapshotKey) {
				this.$toast.error(
					"Не удалось определить колонку модели в снимке смены"
				)
				return false
			}

			const defect2Id = item?.id ?? this.savedId
			if (defect2Id == null || String(defect2Id).trim() === "") {
				this.$toast.error("Не выбран дефект")
				return false
			}

			const typeDefect = this.statusNrftOrScrap ? "scrap" : "nrft"
			const statusLabel = this.snapDefectStatusLabel(typeDefect)
			const areaNum = Number(this.areaId)
			const id1lvl =
				item?.id_1lvl != null && item.id_1lvl !== ""
					? Number(item.id_1lvl)
					: null

			this.loadingDefectCard = true
			try {
				const existing = await this.$store.dispatch(
					"shiftInterfaceCopyDefects/fetchDefects",
					{
						id_shift: shiftId,
						snapshot_column_key: snapshotKey,
					}
				)
				const newRow = {
					new_id_area: Number.isFinite(areaNum) ? areaNum : null,
					new_id_defect_1lvl: id1lvl,
					new_id_defect_2lvl: String(defect2Id),
					quant: "1",
					type_defect: typeDefect,
					description: null,
					reason: null,
					measures: null,
				}
				await this.$store.dispatch(
					"shiftInterfaceCopyDefects/saveDefects",
					{
						id_shift: shiftId,
						snapshot_column_key: snapshotKey,
						model_name: modelName,
						article_display: SNAPSHOT_COPY_ARTICLE_PLACEHOLDER,
						defects: [...(existing || []), newRow],
					}
				)
				await this.$store.dispatch(
					"shiftInterfaceCopyDefects/fetchDefectTotalsForShift",
					{ id_shift: shiftId }
				)
				this.$toast.success(
					`Дефект добавлен: ${statusLabel}, ${modelName}`
				)
				return true
			} catch (error) {
				const serverMsg =
					error?.response?.data?.message &&
					String(error.response.data.message).trim() !== ""
						? String(error.response.data.message)
						: null
				this.$toast.error(
					serverMsg || "Ошибка при сохранении дефекта в смену"
				)
				console.error("DefectsList: addSnapShiftInterfaceCopyDefect", error)
				return false
			} finally {
				this.loadingDefectCard = false
			}
		},

		async isShowFixDefectDialog(defectId, index, item) {
			this.savedId = defectId
			this.savedIndex = index
			this.saveItem = item

			if (this.isSnapArea) {
				await this.updateSnapBannerShiftIdHighlightOnDefectClick()
				await this.addSnapShiftInterfaceCopyDefect(item)
				return
			}

			const batch = this.masterBatchForFixDefect || []
			if (batch.length === 0) {
				this.$toast.error("Для фиксации дефекта начните наработку")
				return
			}

			if (!this.flagOneWay || batch.length > 1) {
				this.isShowDialogFixDefect = true
				return
			}

			this.completeFixDefect("current", item)
		},

		onCompleteFixDefectFromDialog(typeArea, defectItem, selectedModel) {
			const item = defectItem || this.saveItem
			this.completeFixDefect(typeArea, item, selectedModel)
		},

		/**
		 * @description Функция завершения фиксации дефекта (упрощенная версия без диалога)
		 */
		completeFixDefect(typeArea, defectItem, selectedModel = null) {
			if (!typeArea || !defectItem) {
				this.$toast.error("Заполните все поля")
				return
			}

			// Используем переданную модель или первую из набора (ОМ / SNAP-рецепт)
			const currentModel =
				selectedModel || (this.masterBatchForFixDefect || [])[0]
			if (!currentModel) {
				this.$toast.error(
					this.isSnapArea
						? "Модель по данным открытой смены не найдена"
						: "Модель в наработке не найдена"
				)
				return
			}

			const idModel = this.idModelWorkForScrapPayload(currentModel)
			if (idModel == null || String(idModel).trim() === "") {
				this.$toast.error(
					"Не удалось определить id наработки (model_work_id) для фиксации"
				)
				return
			}

			const payload = {
				id_model: idModel,
				id_area: this.areaId,

				type_defect: this.statusNrftOrScrap ? "scrap" : "nrft",
				id_defect: this.savedId,
				type_area: typeArea === "current" ? "current" : "previous",
			}

			httpServer
				.post("/ControlList/scrap_nrft_defect", payload)
				.then(() => {
					this.$toast.success("Дефект зафиксирован")
					// Обновляем данные после фиксации
					this.getModelWork()
				})
				.catch(error => {
					const serverMsg =
						error?.response?.data?.message &&
						String(error.response.data.message).trim() !== ''
							? String(error.response.data.message)
							: null
					this.$toast.error(serverMsg || "Ошибка при фиксации дефекта")
					console.error(error)
				})
		},

		/**
		 * @description функции компонента DefectRegistrationGroupButtons
		 */

		resetDefectQnt() {
			this.loadingDefectCard = true

			// Находим модель в наработке для получения ID
			const currentModel = this.getInWorkModelData[0]
			if (!currentModel) {
				this.$toast.error("Модель в наработке не найдена")
				this.loadingDefectCard = false
				return
			}

			// TODO: Возможно, нужно использовать другой API для отмены дефекта
			// или передавать id_model вместо checklist_id
			httpServer
				.post("/ControlList/delete_maxId_by_checklist_id", {
					currentModel: this.getInWorkModelData,
				})
				.then(response => {
					if (response.data.message === "Успешно") {
						this.$toast.success("Успешно")
					} else {
						this.$toast.warning(response.data.message)
					}

					this.getModelWork()
				})
				.catch(error => {
					this.$toast.error("Ошибка при отмене дефекта")
					console.error(error)
				})
				.finally(() => {
					this.loadingDefectCard = false
				})
		},

		changeListStatus() {
			this.statusNrftOrScrap = !this.statusNrftOrScrap
		},

		/**
		 * @description функция открытия окна массового дефекта
		 */

		addMassDefect() {
			this.isShowMassDefectDialog = true
		},

		/**
		 * @description функция сохранения массового дефекта
		 * @param {object} selectedCard - объект выбранной карточки (текущий участок или предыдущий участок)
		 * @param {object} selectedCardModel - объект выбранной карточки дефекта
		 * @param {number} defectId - id дефекта
		 * @param {string} defectTypeModel - тип дефекта scrap / nrft
		 * @param {number} qntDefectModel - количество дефекта
		 * @returns {boolean} Закрытие окна добавления массового дефекта
		 */
		saveMassDefect(
			selectedCardModel,
			defectId,
			defectTypeModel,
			qntDefectModel
		) {
			const idModel = this.idModelWorkForScrapPayload(selectedCardModel)
			if (idModel == null || String(idModel).trim() === "") {
				this.$toast.error(
					"Не удалось определить id наработки (model_work_id) для массового дефекта"
				)
				return
			}
			httpServer
				.post("/ControlList/massive_scrap_nrft_defect", {
					id_model: idModel,
					id_area: this.areaId,
					quant: qntDefectModel,
					type_defect: defectTypeModel,
					id_defect: defectId,
					type_area: "current",
				})
				.then(() => {
					this.$toast.success("Массовый дефект зафиксирован")
					this.isShowMassDefectDialog = false

					this.getModelWork()
				})
				.catch(error => {
					const serverMsg =
						error?.response?.data?.message &&
						String(error.response.data.message).trim() !== ''
							? String(error.response.data.message)
							: null
					this.$toast.error(serverMsg || "Ошибка при фиксации массового дефекта")
					console.error(error)
				})
				.finally(() => {
					this.selectedCardModel = null
					this.selectedCard = null
				})
		},

		setupIntervals() {
			const activityInterval = setInterval(() => {
				if (this.isComponentMounted) this.updateStatusActivityArea()
			}, 15000)

			this.cleanupFunctions.push(() => clearInterval(activityInterval))
		},
		async getModelWork() {
			try {
				this.$store.dispatch(
					"getModelWorkToFixWorkBatchStatus/fetchModelWorkToFixWorkBatchStatus",
					{
						areaId: this.$route.params.id,
					}
				)
			} catch (error) {
				console.error("Ошибка при вызове API:", error)
			}
		},

		/**
		 * @description функция начала наработки. Запрос к API.
		 * @param {string} area_id - id из роутинга
		 * @param {number} master_id - id мастера
		 * @param {number} model_id - id модели по которой начинается наработка
		 */

		startDevelop() {
			this.loaderStatusButton = true

			httpServer
				.post("/ControlList/work_batch_open", {
					area_id: this.$route.params.id,
					innext: this.getInNextModelData,
				})
				.then(() => {
					// this.getWorkBatchList()
					this.getModelWork()
				})
		},

		/**
		 * @description функция завершения наработки
		 */
		completeDevelop() {
			this.loaderStatusButton = true
			httpServer
				.post("/ControlList/work_batch_close", {
					area_id: this.$route.params.id,
					inwork: this.getInWorkModelData,
				})
				.then(() => {
					this.getModelWork()
				})
				.catch(err => {
					console.log(err)
				})
		},

		/**
		 * @description функции компонента - DialogCompleteWork
		 */

		showDialogCompleteWorkModel() {
			this.isCompleteWorkDialog = true
		},
		saveDataCompleteWorks(model) {
			httpServer
				.post("/master_workplace/close_work_batch_model_in_out", {
					id: model.article_id,
					in_value: model.in_value,
					out_value: model.out_value,
				})
				.then(() => {})
		},

		/**
		 * @description функции компонента - DefectsListNavbar. Показ модального окна запланированных моделей
		 */

		showDialogModelList() {
			this.isOpenDialogModelList = true
		},
	},
	computed: {
		...mapState("statusArrayShiftBatch", ["isSnapArea", "arrayShiftBatch"]),
		...mapGetters("getSettingsFormSpeed", ["getFormsTitle", "getTimeShift"]),
		...mapGetters("getTop16Defects", [
			"getDefectsSecondLevelActive",
			"getDefectsSecondLevelNotActive",
		]),
		...mapGetters("getModelWorkToFixWorkBatchStatus", [
			"getDefects",
			"getInWorkModelData",
			"getInNextModelData",
			"getShiftData",
			"getModelData",
			"getDefectsArray",
			"getAllModelListData",
		]),

		...mapGetters("getCircleIteration", ["getCircleMainData", "getCircleIterationRaw"]),

		defectsSecondLevelActive() {
			const defectsMap = new Map(
				(this.getDefectsArray || []).map(defect => [defect.id, defect])
			)

			// Фильтруем getDefectsSecondLevelActive по status === true
			const filteredActive = (this.getDefectsSecondLevelActive || []).filter(
				el => el.status === true
			)

			return filteredActive.map(el => {
				const defectData = defectsMap.get(el.id)
				return {
					...el,
					scrap: defectData?.scrap ?? 0,
					nrft: defectData?.nrft ?? 0,
				}
			})
		},
		defectsSecondLevelNotActive() {
			const defectsMap = new Map(
				(this.getDefectsArray || []).map(defect => [defect.id, defect])
			)

			// Фильтруем getDefectsSecondLevelNotActive по status === true
			const filteredNotActive = (
				this.getDefectsSecondLevelNotActive || []
			).filter(el => el.status === true)

			return filteredNotActive.map(el => {
				const defectData = defectsMap.get(el.id)
				return {
					...el,
					scrap: defectData?.scrap ?? 0,
					nrft: defectData?.nrft ?? 0,
				}
			})
		},
		areaId() {
			return this.$route.params.id
		},

		isMgc() {
			return BASE_LOCATION === "Jss"
		},

		getDefectsFirst() {
			return this.getDefects?.defects_first || []
		},

		getDefectsAnother() {
			return this.getDefects?.defects_another || []
		},

		getAllDefects() {
			return [...this.getDefectsFirst, ...this.getDefectsAnother]
		},

		getDefectsNrftCount() {
			return this.getDefects?.defects_nrft_count || 0
		},

		getDefectsScrapCount() {
			return this.getDefects?.defects_scrap_count || 0
		},
		accentBackground() {
			return accentBackground
		},
		accentBackgroundColor() {
			return accentBackgroundColor
		},
		cardBackground() {
			return cardBackground
		},

		accentBackgroundColor1() {
			return accentBackgroundColor1
		},
		redCardBackground() {
			return redCardBackground
		},
		buttonCanselBackground() {
			return buttonCanselBackground
		},

		/**
		 * Сначала смена из model_work_2_fix_work_batch_status; для SNAP иначе — из
		 * status_array_shift_batch (параллельные смены без наработки в ОМ).
		 */
		resolvedShiftIdForSnapRecipe() {
			const fromWork = this.getShiftData?.id
			if (fromWork != null && String(fromWork).trim() !== "") {
				return String(fromWork)
			}
			if (!this.isSnapArea) return null
			return pickEarliestOpenShiftId(this.arrayShiftBatch)
		},

		/**
		 * id открытой смены (andon_master_workplace.shift.id), ближайшей к текущему
		 * моменту по календарным границам SNAP (MSK).
		 */
		snapBannerShiftId() {
			if (!this.isSnapArea) return null
			const timeShiftMinutes =
				Number(this.getShiftData?.time_shift) ||
				Number(this.arrayShiftBatch?.[0]?.time_shift) ||
				Number(this.getTimeShift) ||
				480
			return resolveNearestSnapShiftId({
				timeShiftMinutes,
				openShifts: this.arrayShiftBatch,
				primaryShift: this.getShiftData,
			})
		},

		snapBannerShiftIdHighlightClass() {
			if (this.snapBannerShiftIdHighlight === "ok") {
				return "green--text text--accent-3"
			}
			if (this.snapBannerShiftIdHighlight === "fail") {
				return "red--text text--accent-2"
			}
			return "grey--text text--lighten-1"
		},

		snapBannerShiftIdHighlightStyle() {
			if (this.snapBannerShiftIdHighlight === "ok") {
				return { color: "#69F0AE" }
			}
			if (this.snapBannerShiftIdHighlight === "fail") {
				return { color: "#FF5252" }
			}
			return {}
		},

		/** Подпись рецепта для диалога моделей (зелёная подсветка совпадений). */
		snapRecipeLabelForDialog() {
			return this.resolveSnapRecipeLabelForHighlight()
		},

		/** Приоритет: Influx (`enter_recipe`), иначе подпись по кругам (merge ASPM+BRL4). */
		snapRecipeBannerDisplay() {
			if (!this.isSnapArea) return "—"
			const influx = (this.snapInfluxRecipeValue || "").trim()
			if (influx) return influx
			const fromCircle = (this.snapLastFormRecipeLabel || "").trim()
			return fromCircle || "—"
		},

		/**
		 * SNAP (SNAP_AREA_ID): любые строки из `all_model_list` для открытой смены
		 * (`resolvedShiftIdForSnapRecipe`), без требования «В_работе». Брак — сначала
		 * сужение по плашке рецепта; если нет совпадений — весь список смены (выбор в
		 * диалоге). Участки вне SNAP — только `getInWorkModelData`.
		 */
		snapShiftModelListForDefects() {
			if (!this.isSnapArea) return []
			const shiftKey = this.resolvedShiftIdForSnapRecipe ?? ""
			return filterModelWorkByShift(this.getAllModelListData || [], shiftKey)
		},

		modelListForMassDefectSnap() {
			if (!this.isSnapArea) return this.getInWorkModelData || []
			return this.snapShiftModelListForDefects
		},

		masterBatchForFixDefect() {
			if (!this.isSnapArea) {
				return this.getInWorkModelData || []
			}
			const inShift = this.snapShiftModelListForDefects
			if (!this.statusNrftOrScrap) {
				return inShift
			}
			const matched = findModelWorksMatchingRecipeBanner(
				inShift,
				this.snapRecipeBannerDisplay
			)
			return matched.length > 0 ? matched : inShift
		},

		snapLastFormRecipeLabel() {
			if (!this.isSnapArea || !this.resolvedShiftIdForSnapRecipe) return ""
			const raw = this.getCircleIterationRaw
			const merged = this.getCircleMainData
			const stageNum = resolveSnapBannerMaxStageNumber(raw, merged)
			if (stageNum == null) return ""
			const stage = pickBannerCircleStage(raw, merged, stageNum)
			const item = pickLastEndFormItem(stage)
			const titles = this.getFormsTitle || {}
			const circleRecipeTitle =
				typeof titles[stageNum] === "string"
					? titles[stageNum].trim()
					: typeof titles[String(stageNum)] === "string"
						? titles[String(stageNum)].trim()
						: ""
			const modelsForSelect = collectModelsForRecipeLookup({
				modelBatch: this.getModelData,
				shiftModels: this.$store.state.getModelToShift?.modelInfoArray,
				sapModels: this.$store.state.getModelToShiftSAP?.modelInfoArraySAP,
			})
			return lastFormRecipeDisplayLabel(item, {
				circleRecipeTitle,
				modelsForSelect,
				useRecipeFromSettingsForSkip: true,
			})
		},
	},
}
</script>

<style scoped>
/* 4× body-2 (0.875rem) — подпись рецепта на SNAP-плашке */
.snap-recipe-banner-value {
	font-size: 3.5rem;
	line-height: 1.15;
}
.snap-banner-shift-id {
	cursor: pointer;
	text-decoration: underline;
	text-underline-offset: 2px;
}
.snap-banner-shift-id:hover {
	opacity: 0.85;
}
</style>
