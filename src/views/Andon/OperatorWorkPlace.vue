<template>
	<div class="text-subtitle-2">
		<div class="text-right">
			<ShiftExit @logOut="logOut" />
		</div>
		<div class="mt-2 mb-2">
			<WorkpieceDetail :areaTitle="areaTitle" :article="article" />
		</div>

		<div class="d-flex justify-space-between align-center">
			<NavigationPanel
				:accentBackground="accentBackground"
				:accentBackgroundColor="accentBackgroundColor"
				:navigateAreaId="navigateAreaId"
				:areasId="areaId"
				:isOpenDialogActions.sync="isOpenDialogActions"
				:historyAreaArray="historyAreaArray"
				:accentBackgroundColor1="accentBackgroundColor1"
				@goToInfotmationOperatingtime="goToInfotmationOperatingtime"
				@goToProdBoard="goToProdBoard"
				@goToRevisionNp="goToRevisionNp"
			/>

			<OperatorWorkplaceHeaderActions
				:show-downtimes-button="isShiftTimelineVisible"
				:has-unfilled-type-downtime="hasUnfilledTypeDowntime"
				@open-downtimes="showDialogUnallocatedDowntimes"
				@open-completed-models="showDialogCompleteWorkModel"
				@open-model-list="showDialogModelList"
			/>
		</div>

		<OperatingTimeControlPanel
			class="mt-2 mb-2"
			:flag18-way-from-area="flag18WayArea"
			:use-production-output-dialog="isMgc"
			@start-develop="startDevelop"
			@complete-develop="completeDevelop"
			@show-dialog-complete-work-model="showDialogCompleteWorkModel"
			@show-dialog-changing-circle="showDialogChangingCircle"
		/>

		<v-divider class="mb-5"></v-divider>
		<div class="text-right">
			<IsOpenHistoryArea
				:accentBackgroundColor="accentBackgroundColor"
				@showDialogActions="showDialogActions"
				v-if="historyAreaArray.length !== 0"
			/>
		</div>
		<EmptyState
			message="Список простоев пуст"
			v-if="!getDownTimers.length"
		/>

		<DownTimersList
			:problems_area="getDownTimers"
			:colors="colors"
			:statusWorkBatch="isShiftTimelineVisible"
			:current-time="currentTime"
			@changeStatusButton="changeStatusButton"
		/>

		<v-dialog v-model="isOpenDialogActions" width="1100px">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					История простоев:
				</v-card-title>
				<v-card-text class="text-subtitle-2 text-left">
					<v-data-table
						:headers="headers"
						:items="historyAreaArray"
						class="elevation-1"
						hide-default-footer
						:items-per-page="historyAreaArray.length"
					>
						<template v-slot:[`item.action`]="{ item }">
							<v-btn
								color="red"
								text
								@click="openActionDialog(item.operation_id, item.id)"
							>
								Заполнить причину
							</v-btn>
						</template>
						<template v-slot:no-data>
							<h4 class="red--text">Простои отсутствуют</h4>
						</template>
					</v-data-table>
				</v-card-text>
				<v-divider></v-divider>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="red" text @click="isOpenDialogActions = false"
						>Закрыть</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<div class="unallocated-downtimes-dialog-root">
			<BaseDialog
				:value="isOpenDialogUnallocatedDowntimes"
				width="90%"
				@input="isOpenDialogUnallocatedDowntimes = $event"
			>
				<template #header>
					<div class="text-subtitle-2">Нераспределенные простои</div>
				</template>
				<template #default>
					<v-data-table
						:headers="unallocatedDowntimesHeaders"
						:items="unallocatedDowntimesTableItems"
						:item-class="unallocatedRowClass"
						class="elevation-1"
						hide-default-footer
						:items-per-page="-1"
					>
						<template v-slot:[`item.type_downtime`]="{ item }">
							<v-autocomplete
								v-model="item.type_downtime"
								:items="downtimeTypesForSplit"
								item-text="title"
								item-value="value"
								outlined
								dense
								hide-details
								clearable
								placeholder="Выберите вид простоя"
							/>
						</template>
						<template v-slot:[`item.losses`]="{ item }">
							<v-text-field
								v-model="item.losses"
								type="number"
								outlined
								dense
								hide-details
							/>
						</template>
						<template v-slot:[`item.root_cause`]="{ item }">
							<v-text-field
								v-model="item.root_cause"
								outlined
								dense
								hide-details
							/>
						</template>
						<template v-slot:[`item.measures_taken`]="{ item }">
							<v-text-field
								v-model="item.measures_taken"
								outlined
								dense
								hide-details
							/>
						</template>
						<template v-slot:[`item.action`]="{ item }">
							<div class="d-flex align-center" style="gap: 8px">
								<v-menu
									v-if="
										canMergeUnallocatedWithAny(getUnallocatedItemIndex(item))
									"
									offset-y
									:close-on-content-click="true"
								>
									<template v-slot:activator="{ on, attrs }">
										<v-btn v-bind="attrs" v-on="on" text small color="#2d2d2d">
											<v-icon small>mdi-merge</v-icon>
											<span class="ml-1">Объединить</span>
										</v-btn>
									</template>
									<v-list dense>
										<v-list-item
											v-for="mergeItem in getMergeableUnallocatedDowntimes(
												getUnallocatedItemIndex(item),
											)"
											:key="mergeItem.index"
											@click="
												mergeUnallocatedWith(
													getUnallocatedItemIndex(item),
													mergeItem.index,
												)
											"
										>
											<v-list-item-content>
												<v-list-item-title>
													{{ mergeItem.label }}
												</v-list-item-title>
												<v-list-item-subtitle
													v-if="mergeItem.gapMinutes != null"
												>
													разрыв {{ mergeItem.gapMinutes }} мин
												</v-list-item-subtitle>
											</v-list-item-content>
										</v-list-item>
									</v-list>
								</v-menu>
								<v-btn
									text
									small
									color="#2d2d2d"
									@click="onSplitUnallocatedDowntime(item)"
								>
									<v-icon small left>mdi-call-split</v-icon>
									Разделить
								</v-btn>
							</div>
						</template>
						<template v-slot:no-data>
							<h4 class="red--text">Нераспределенные простои отсутствуют</h4>
						</template>
					</v-data-table>
				</template>
				<template #footer>
					<div class="d-flex justify-end align-center" style="gap: 12px">
						<v-btn
							class="white--text"
							style="background-color: #718896"
							@click="saveUnallocatedAndClose"
						>
							Сохранить и закрыть
						</v-btn>
						<v-btn
							color="red"
							text
							@click="isOpenDialogUnallocatedDowntimes = false"
						>
							Закрыть
						</v-btn>
					</div>
				</template>
			</BaseDialog>
		</div>

		<v-dialog v-model="actionDialog" max-width="500">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-left white--text mb-10"
					>Добавить действия</v-card-title
				>
				<v-card-text>
					<v-autocomplete
						:items="options_list"
						item-text="title"
						item-value="title"
						v-model="title_actions"
						outlined
						dense
						chips
						small-chips
						label="Действия"
						multiple
					></v-autocomplete>
				</v-card-text>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="blue darken-1" text @click="actionDialog = false"
						>Отмена</v-btn
					>
					<v-btn color="blue darken-1" text @click="saveAction()"
						>Сохранить</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<MessageSnackbar
			:showSnackbar.sync="showSnackbar"
			:backgroundSnackbarMessage="backgroundSnackbarMessage"
			:textSnackbarMessage="textSnackbarMessage"
		/>

		<DialogRepair
			v-if="!getIsMinimized"
			:isShowDialogRepair.sync="isShowDialogRepair"
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:buttons="buttons"
			:modelGlass="modelGlass"
			:showButtons="showButtons"
			:mainShowFieldStatus="mainShowFieldStatus"
			:clickDownTimeStatus="clickDownTimeStatus"
			:statusShowFields="statusShowFields"
			:currentLabel="currentLabel"
			:isShowTimer="isShowTimer"
			:timer="timer"
			:problemDescription="problemDescription"
			:shortTermActions="shortTermActions"
			:rootCause="rootCause"
			:currentHours="currentHours"
			:currentMinutes="currentMinutes"
			:currentDay="currentDay"
			:currentMonth="currentMonth"
			:currentYear="currentYear"
			:isIncidentTimeDisabled="isIncidentTimeDisabled"
			:workers="workers"
			:worker="worker"
			:equipmentsListStruct="equipmentsListStruct"
			:equipment="equipment"
			:formatTime="formatTime"
			:shiftNumbers="shiftNumbers"
			:shiftValue="shiftValue"
			:downtimesList="downtimesList"
			:malfunction="malfunction"
			:downtimeValue="downtimeValue"
			:usedParts="usedParts"
			:humanHours="humanHours"
			:humanQnt="humanQnt"
			:impactOee="impactOee"
			:emergencyMarriage="emergencyMarriage"
			@handleButtonClick="handleButtonClick"
			@saveMaitanence="saveMaitanence"
			@closeDialogRepair="closeDialogRepair"
			@confrimClose="confrimClose"
			@addUsedParts="addUsedParts"
			@deletePartsGroup="deletePartsGroup"
		/>

		<DialogComments
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:isShowDialogCommentsDowntime.sync="isShowDialogCommentsDowntime"
			:commentDowntime="commentDowntime"
			@addCommentDowntime="addCommentDowntime"
		/>

		<DialogChangingCircle
			ref="refDialogChangingCircle"
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:isShowDialogChangingCircle.sync="isShowDialogChangingCircle"
			:getCircleMainData="getCircleMainData"
			:nextWorkBatchArticlesAll="nextWorkBatchArticlesAll"
			:shiftIdAbc="circleShiftId"
			:initialLoading="isCircleLoading"
			@saveForm="saveForm"
			@saveChanges="saveChanges"
			@deleteCircle="deleteCircle"
			@refreshCircleData="getCircleIteration"
		/>

		<DialogCompleteWork :isCompleteWorkDialog.sync="isCompleteWorkDialog" />

		<DialogSettings
			:showDialogSettings.sync="showDialogSettings"
			:formData="formData"
			@saveFormData="saveFormData"
		/>

		<DialogModelList :is-open-dialog-model-list.sync="isOpenDialogModelList" />

		<SystemPreloader
			:is-loading="isLoading"
			:title="loadingTitle"
			:subtitle="loadingSubtitle"
			:show-progress="showProgress"
			:progress="loadingProgress"
		/>

		<div class="mt-4">
			<ShiftTimeline
				v-if="isShiftTimelineVisible"
				:shift-data="shiftTimelineData"
				:model-production-data="modelProductionData"
				:current-time="currentTime"
				:on-save-downtime-type="onSaveTimelineDowntimeType"
				@status-change="onTimelineStatusChange"
			/>
		</div>

		<DialogFixAutoDowntime
			v-model="isAutoDowntimeDialogOpen"
			:accentBackgroundColor="accentBackgroundColor"
			:downtimeStartTime="
				autoDowntimeLatestRow?.start_interval_time ??
				autoDowntimeLatestRow?.time_start ??
				null
			"
			:options="autoDowntimeVisibleOptions"
			:selectedKey="autoDowntimeSelectedKey"
			@selectOption="onAutoDowntimeSelect"
		/>

		<SplitAutoDowntimeDialog
			v-model="isSplitUnallocatedDialogOpen"
			:source-downtime="selectedDowntimeForSplit"
			:downtime-types="downtimeTypesForSplit"
			@save="onSplitUnallocatedSave"
		/>

		<v-fab-transition v-if="getIsMinimized">
			<v-chip
				v-if="getIsMinimized"
				color="red"
				text-color="white"
				class="fixed white--text font-weight-bold"
				style="
					position: absolute;
					bottom: 0;
					left: 50%;
					transform: translateX(-50%);
					cursor: pointer;
					z-index: 99;
				"
				@click="unwrapDialog"
			>
				<span class="mr-2">Идёт ремонт (нажмите, чтобы развернуть)</span>

				<v-icon small>mdi-arrow-expand-up</v-icon>
			</v-chip>
		</v-fab-transition>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import { externalAppUrl, BASE_LOCATION } from "@/config/appEnv"
import DialogCompleteWork from "@/components/defects-list/Dialog-complete-work"
import DialogModelList from "@/components/defects-list/Dialog-model-list.vue"
import OperatorWorkplaceHeaderActions from "@/components/operator-workplace/OperatorWorkplaceHeaderActions.vue"
import OperatingTimeControlPanel from "@/components/defects-list/Operating-time-control-panel.vue"
import MessageSnackbar from "@/components/general-ui/message-ui/MessageSnackbar.vue"
import NavigationPanel from "@/components/general-ui/NavigationPanel.vue"
import ShiftExit from "@/components/general-ui/ShiftExit.vue"
import WorkpieceDetail from "@/components/general-ui/WorkpieceDetail.vue"
import IsOpenHistoryArea from "@/components/operator-work-place-test/ui-components/IsOpenHistoryArea.vue"
import DialogSettings from "@/components/shift-interface/dialogs/DialogSettings.vue"
import {
	accentBackground,
	accentBackgroundColor,
	accentBackgroundColor1,
	buttonCanselBackground,
	cardBackground,
	redCardBackground,
} from "@/constans/colors.js"

import { mapGetters } from "vuex"

import EmptyState from "@/components/general-ui/EmptyState.vue"
import ShiftTimeline from "@/components/operator-work-place-test/ui-components/ShiftTimeline.vue"

import DialogRepair from "@/components/operator-work-place-test/ui-components/DialogRepair.vue"

import DownTimersList from "@/components/operator-work-place-test/ui-components/DownTimersList.vue"

import DialogComments from "@/components/operator-work-place-test/ui-components/DialogComments.vue"

import BaseDialog from "@/components/base-components/BaseDialog.vue"
import DialogChangingCircle from "@/components/operator-work-place-test/ui-components/DialogChangingCircle.vue"
import DialogFixAutoDowntime from "@/components/operator-work-place-test/ui-components/DialogFixAutoDowntime.vue"
import SplitAutoDowntimeDialog from "@/components/shift-interface/dialogs/SplitAutoDowntimeDialog.vue"

import SystemPreloader from "@/components/common/SystemPreloaderApp.vue"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"

/**
 * Компонент рабочего места оператора
 * @displayName OperatorWorkPlace
 * @author [Ваше имя]
 * @version 1.0.0
 */
export default {
	name: "OperatorWorkPlace",
	components: {
		ShiftTimeline,
		DialogSettings,
		MessageSnackbar,
		NavigationPanel,
		IsOpenHistoryArea,
		WorkpieceDetail,
		EmptyState,
		DialogRepair,
		DownTimersList,
		DialogComments,
		OperatingTimeControlPanel,
		DialogCompleteWork,
		DialogModelList,
		OperatorWorkplaceHeaderActions,
		ShiftExit,
		DialogChangingCircle,
		DialogFixAutoDowntime,
		SplitAutoDowntimeDialog,
		BaseDialog,
		SystemPreloader,
	},

	data() {
		return {
			/**
			 * Данные формы настроек
			 * @type {Object}
			 * @property {Object} formsCount - Количество форм
			 * @property {Object} formsCount_switch - Количество форм переключения
			 * @property {Object} formsCount_setup - Количество форм настройки
			 * @property {Object} speed - Скорость
			 * @property {Object} time_iter - Время итерации
			 */
			formData: {
				formsCount: {},
				formsCount_switch: {},
				formsCount_setup: {},
				speed: {},
				time_iter: {},
			},
			/**
			 * Массив текущей мастерской партии
			 * @type {Array}
			 */
			masterCurrentBatch: [],
			/**
			 * Массив следующих артикулов рабочей партии
			 * @type {Array}
			 */
			nextWorkBatchArticles: [],
			/**
			 * Статус следующего артикула рабочей партии
			 * @type {any}
			 */
			statusWorkBatchNextArticleArticlesMany: null,
			/**
			 * Статус начала загрузки
			 * @type {boolean}
			 */
			statusLoadingStart: false,
			/**
			 * Статус скелетона загрузки
			 * @type {boolean}
			 */
			loaderStatusSkeleton: false,
			/**
			 * Статус кнопки загрузки
			 * @type {boolean}
			 */
			loaderStatusButton: false,
			/**
			 * Статус отключения кнопки
			 * @type {boolean}
			 */
			statusBtnDisabled: false,
			/**
			 * Цвет фона акцента
			 * @type {string}
			 */
			accentBackground,
			/**
			 * Цвет фона кнопки отмены
			 * @type {string}
			 */
			buttonCanselBackground,
			/**
			 * Цвет фона акцента
			 * @type {string}
			 */
			accentBackgroundColor,
			/**
			 * Красный цвет фона карточки
			 * @type {string}
			 */
			redCardBackground,
			/**
			 * Цвет фона карточки
			 * @type {string}
			 */
			cardBackground,
			/**
			 * Цвет фона акцента 1
			 * @type {string}
			 */
			accentBackgroundColor1,
			/**
			 * Статус отображения диалога ремонта
			 * @type {boolean}
			 */
			isShowDialogRepair: false,
			/**
			 * Статус диалога завершения работы
			 * @type {boolean}
			 */
			isCompleteWorkDialog: false,
			/**
			 * Количество входов в производство
			 * @type {number|null}
			 */
			qntProductionEntrance: null,

			/**
			 * Флаг множественного артикула простоя
			 * @type {boolean}
			 */
			flagManyArticleDowntime: false,

			/** flag_18_way участка — для кнопки «Смена круга» до старта наработки */
			flag18WayArea: false,

			/** id открытой смены на участке (status_array_shift_batch), если наработки ещё нет */
			openShiftIdForCircle: null,

			/**
			 * Статус диалога завершения работы
			 * @type {boolean}
			 */
			isCompleteWorkDialog: false,
			/**
			 * Количество входов в производство
			 * @type {number|null}
			 */
			qntProductionEntrance: null,
			/**
			 * Количество выходов из производства
			 * @type {number|null}
			 */
			qntProductionExit: null,

			/**
			 * Статус открытия диалога действий
			 * @type {boolean}
			 */
			isOpenDialogActions: false,
			/**
			 * Статус диалога действия
			 * @type {boolean}
			 */
			actionDialog: false,
			/**
			 * ID операции сохранения
			 * @type {number|null}
			 */
			save_operation_id: null,
			/**
			 * ID сохранения
			 * @type {number|null}
			 */
			save_id: null,

			/**
			 * Заголовки действий
			 * @type {Array}
			 */
			title_actions: [],
			/**
			 * Сообщение снекбара
			 * @type {string}
			 */
			messageSnackbar: "",
			/**
			 * Статус успеха снекбара
			 * @type {boolean}
			 */
			successSnackbar: false,
			/**
			 * Статус ошибки снекбара
			 * @type {boolean}
			 */
			errorSnackbar: false,

			/**
			 * Список опций
			 * @type {Array}
			 */
			options_list: [],
			/**
			 * Цвета
			 * @type {Array}
			 */
			colors: [],

			/**
			 * Сохраненное имя материала
			 * @type {string}
			 */
			save_material_name: "",
			/**
			 * Артикул
			 * @type {Array}
			 */
			article: [],
			/**
			 * Массив истории области
			 * @type {Array}
			 */
			historyAreaArray: [],
			/**
			 * Изменение статуса
			 * @type {Array}
			 */
			changeStatus: [],
			/**
			 * Заголовки таблицы
			 * @type {Array}
			 */
			headers: [
				{
					text: "Название простоя",
					value: "title",
				},
				{
					text: "Диапазон времени простоя",
					value: "range",
				},
				{
					text: "Количество времени простоя мин.",
					value: "time_problem",
				},
				{
					text: "Действия",
					value: "action",
					sortable: false,
				},
			],
			/**
			 * @type {boolean} Флаг открытия диалога нераспределенных простоев
			 */
			isOpenDialogUnallocatedDowntimes: false,
			/**
			 * @type {Array} Элементы таблицы нераспределенных простоев (название, диапазон, время, raw)
			 */
			unallocatedDowntimesTableItems: [],
			/**
			 * Заголовки таблицы нераспределенных простоев
			 * @type {Array}
			 */
			unallocatedDowntimesHeaders: [
				{ text: "Название простоя", value: "title" },
				{ text: "Диапазон времени простоя", value: "range" },
				{ text: "Время простоя", value: "time_problem" },
				{ text: "Вид простоя", value: "type_downtime" },
				{ text: "Потери в шт.", value: "losses" },
				{ text: "Корневая причина", value: "root_cause" },
				{ text: "Действия", value: "measures_taken" },
				{ text: "Операции", value: "action", sortable: false },
			],
			isSplitUnallocatedDialogOpen: false,
			selectedDowntimeForSplit: null,
			selectedDowntimeIndexForSplit: null,
			/**
			 * Кнопки
			 * @type {Array}
			 */
			buttons: [
				{
					buttonTitle: "Дежурный приступил к ремонту",
					active: false,
					disabled: false,
				},
				{
					buttonTitle: "ОКОНЧАНИЕ РЕМОНТА",
					active: false,
					disabled: true,
				},
			],
			/**
			 * Показать кнопки
			 * @type {boolean}
			 */
			showButtons: false,
			/**
			 * Текущее действие
			 * @type {string}
			 */
			currentAction: "",
			/**
			 * Таймер
			 * @type {number}
			 */
			timer: 0,
			/**
			 * Интервал
			 * @type {any}
			 */
			interval: null,
			/**
			 * Показать таймер
			 * @type {boolean}
			 */
			showTimer: false,
			/**
			 * Текущее состояние
			 * @type {any}
			 */
			currentState: null,
			/**
			 * Номер интерфейса
			 * @type {number}
			 */
			interfaceNumber: 3,

			/**
			 * Прошедшее время в секундах
			 * @type {number}
			 */
			elapsedSeconds: 0,
			/**
			 * Частота интервала до
			 * @type {number}
			 */
			toFrequencyInterval: 10,
			/**
			 * Частота интервала после
			 * @type {number}
			 */
			afterFrequencyInterval: 2,
			/**
			 * Частота интервала
			 * @type {number}
			 */
			frequencyInterval: 30,
			/**
			 * Проигрывать звук простоя
			 * @type {boolean}
			 */
			playSoundDownTime: false,

			/**
			 * ID интервала
			 * @type {any}
			 */
			intervalId: null,
			/**
			 * ID интервала обновления статуса активности области
			 * @type {any}
			 */
			intervalIdUpdateStatusActivityArea: null,

			/**
			 * Статус клика по времени простоя
			 * @type {boolean}
			 */
			clickDownTimeStatus: false,
			/**
			 * Выбранная проблема
			 * @type {any}
			 */
			selectedProblem: null,
			/**
			 * Описание проблемы
			 * @type {string}
			 */
			problemDescription: "",
			/**
			 * Краткосрочные действия
			 * @type {string}
			 */
			shortTermActions: "",
			/**
			 * Коренная причина
			 * @type {string}
			 */
			rootCause: "",

			/**
			 * Статус показа полей
			 * @type {string}
			 */
			statusShowFields: "",
			/**
			 * Статус основного поля показа
			 * @type {boolean}
			 */
			mainShowFieldStatus: false,

			/**
			 * Показать снекбар
			 * @type {boolean}
			 */
			showSnackbar: false,
			/**
			 * Цвет фона сообщения снекбара
			 * @type {string}
			 */
			backgroundSnackbarMessage: "",
			/**
			 * Текст сообщения снекбара
			 * @type {string}
			 */
			textSnackbarMessage: "",

			/**
			 * Текущие часы
			 * @type {number|null}
			 */
			currentHours: null,
			/**
			 * Текущие минуты
			 * @type {number|null}
			 */
			currentMinutes: null,
			/**
			 * Текущий день
			 * @type {number|null}
			 */
			currentDay: null,
			/**
			 * Текущий месяц
			 * @type {number|null}
			 */
			currentMonth: null,
			/**
			 * Текущий год
			 * @type {number|null}
			 */
			currentYear: null,

			/**
			 * Статус обслуживания
			 * @type {boolean}
			 */
			maitanenceStatus: false,

			/**
			 * Работники
			 * @type {Array}
			 */
			workers: [],
			/**
			 * Работник
			 * @type {any}
			 */
			worker: null,

			/**
			 * Список оборудования структуры
			 * @type {Array}
			 */
			equipmentsListStruct: [],
			/**
			 * Оборудование
			 * @type {any}
			 */
			equipment: null,
			/**
			 * ID структуры
			 * @type {any}
			 */
			structureId: null,

			/**
			 * ID сохраненной проблемы
			 * @type {any}
			 */
			saveIdProblem: null,

			/**
			 * Сохраненная проблема
			 * @type {any}
			 */
			saveProblem: null,
			/**
			 * Номера смен
			 * @type {Array}
			 */
			shiftNumbers: [
				{
					shift: "Смена 1",
					shiftValue: 1,
				},
				{
					shift: "Смена 2",
					shiftValue: 2,
				},
				{
					shift: "Смена 3",
					shiftValue: 3,
				},
			],
			/**
			 * Значение смены
			 * @type {any}
			 */
			shiftValue: null,
			/**
			 * Статус подтверждения диалога
			 * @type {boolean}
			 */
			isShowDialogСonfirmation: false,
			/**
			 * Название области
			 * @type {string}
			 */
			areaTitle: "",

			/**
			 * Статус скелетона загрузки
			 * @type {boolean}
			 */
			loaderStatusSkeleton: false,
			/**
			 * Статус кнопки загрузки
			 * @type {boolean}
			 */
			loaderStatusButton: false,
			/**
			 * Статус начала загрузки
			 * @type {boolean}
			 */
			statusLoadingStart: false,
			/**
			 * Следующие артикулы рабочей партии
			 * @type {Array}
			 */
			nextWorkBatchArticles: [],
			/**
			 * Мастерская текущая партия
			 * @type {Array}
			 */
			masterCurrentBatch: [],
			/**
			 * Мастерская следующая партия
			 * @type {any}
			 */
			masterNextBatch: null,
			/**
			 * Статус рабочей партии
			 * @type {any}
			 */
			statusWorkBatch: null,
			/**
			 * Статус артикула рабочей партии
			 * @type {any}
			 */
			statusWorkBatchArticlesMany: null,
			/**
			 * Статус следующего артикула рабочей партии
			 * @type {any}
			 */
			statusWorkBatchNextArticleArticlesMany: null,
			/**
			 * Все следующие артикулы рабочей партии
			 * @type {Array}
			 */
			nextWorkBatchArticlesAll: [],
			/**
			 * Данные закрытия финальной рабочей партии
			 * @type {Array}
			 */
			dataGetFinalWorkBatchCloseInOut: [],
			/**
			 * Статус отключения кнопки
			 * @type {boolean}
			 */
			statusBtnDisabled: false,
			/**
			 * Должна ли продолжаться рекурсия
			 * @type {boolean}
			 */
			shouldContinueRecursion: true,
			/**
			 * Рекурсивное состояние
			 * @type {Object}
			 */
			recursiveState: {},
			/**
			 * ID смены ABC
			 * @type {any}
			 */
			shiftIdAbc: null,
			/**
			 * Список простоев
			 * @type {Array}
			 */
			downtimesList: [
				{ title: "Настройка", value: "Настройка" },
				{ title: "Серия", value: "Серия" },
				{ title: "Прочее", value: "Прочее" },
				{ title: "Ппр", value: "Ппр" },
				{ title: "Развитие", value: "Развитие" },
				{ title: "Переход модель", value: "Переход модель" },
				{ title: "Переход версия", value: "Переход версия" },
			],
			/**
			 * Значение простоя
			 * @type {string}
			 */
			downtimeValue: "",
			/**
			 * Неисправность
			 * @type {string}
			 */
			malfunction: "",
			/**
			 * Модель
			 * @type {string}
			 */
			modelGlass: "",
			/**
			 * ID рекурсивного интервала
			 * @type {any}
			 */
			intervalIdRecursive: null,

			/**
			 * Статус отображения диалога комментариев простоя
			 * @type {boolean}
			 */
			isShowDialogCommentsDowntime: false,
			/**
			 * Статус отображения диалога изменения круга
			 * @type {boolean}
			 */
			isShowDialogChangingCircle: false,

			/**
			 * Статус загрузки круга
			 * @type {boolean}
			 */
			isCircleLoading: false,
			/**
			 * Комментарий простоя
			 * @type {string}
			 */
			commentDowntime: "",
			/**
			 * Человеческие часы
			 * @type {number|null}
			 */
			humanHours: null,
			/**
			 * Человеческое количество
			 * @type {number|null}
			 */
			humanQnt: null,
			/**
			 * Используемые детали
			 * @type {Array}
			 */
			usedParts: [
				{
					sapNumber: "",
					name: "",
					value: "",
				},
			],
			/**
			 * Влияние на OEE
			 * @type {any}
			 */
			impactOee: null,
			/**
			 * Аварийный брак
			 * @type {any}
			 */
			emergencyMarriage: null,
			/**
			 * Показать диалог настроек
			 * @type {boolean}
			 */
			showDialogSettings: false,
			/**
			 * ID смены
			 * @type {any}
			 */
			shiftId: null,

			/**
			 * Открыт ли диалог модели списка
			 * @type {boolean}
			 */
			isOpenDialogModelList: false,

			/**
			 * Форма круга
			 * @type {Array}
			 */
			circleForm: [],
			/**
			 * Основные данные круга
			 * @type {Array}
			 */
			circleMainData: [],

			/**
			 * Текущее время
			 * @type {Date}
			 */
			currentTime: new Date(),
			/**
			 * Интервалы статуса линии для таймлайна (из API)
			 * @type {Array}
			 */
			shiftTimelineData: [],
			/**
			 * Интервалы статуса линии для таймлайна (interval_dt из get_interval_work_area)
			 * @type {Array}
			 */
			intervalTimelineData: [],
			modelProductionData: [],
			/**
			 * Имя таймлайна для авто-простоев (если null — таймлайн не показываем)
			 * @type {string|null}
			 */
			flagAutoDowntime: null,
			// опрос состояния кнопок простоев: простой могут включить/выключить снаружи
			// (Pi.one, автоматика BRL2, другой экран) - без опроса кнопка обновится только по F5
			problemsPollIntervalId: null,
			activeProblemsKey: null,
			/**
			 * Окно со списком простоев при авто-простое
			 * @type {boolean}
			 */
			isAutoDowntimeDialogOpen: false,
			/**
			 * Выбранный автоматический простой (ключ из списка)
			 * @type {string|null}
			 */
			autoDowntimeSelectedKey: null,
			/**
			 * Ключ последнего интервала, для которого уже показывали диалог
			 * (чтобы не переоткрывать на каждом polling'е)
			 * @type {string|null}
			 */
			lastAutoDowntimeDialogKeyShown: null,
			lastAutoDowntimeStart: null,
			/**
			 * ID интервала обновления таймлайна
			 * @type {any}
			 */
			shiftTimelineIntervalId: null,
			/**
			 * ID интервала обновления текущего времени
			 * @type {any}
			 */
			currentTimeIntervalId: null,
			/**
			 * Время начала смены
			 * @type {Date|null}
			 */
			shiftStartTime: null,
			/**
			 * Флаг: окно ремонта открыто по сценарию авто-простоя,
			 * в этом случае время возникновения должно быть нередактируемым
			 * @type {boolean}
			 */
			isIncidentTimeDisabled: false,
			/**
			 * Время окончания смены
			 * @type {Date|null}
			 */
			shiftEndTime: null,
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
		}
	},

	created() {
		const routeId = this.$route.params.id
		const savedRepairDialog = localStorage.getItem(`isDialogVisible_${routeId}`)
		if (savedRepairDialog === "true") {
			this.isShowDialogRepair = true
		}
		const savedIncidentDisabled = localStorage.getItem(
			`isIncidentTimeDisabled_${routeId}`,
		)
		if (savedIncidentDisabled === "true") {
			this.isIncidentTimeDisabled = true
		}
		this.problemListByArea()
		this.historyGetArea()
		this.setInterval()
		this.currentTimeIntervalId = setInterval(() => {
			this.currentTime = new Date()
		}, 1000)

		this.setPorductionId()
		this.getAreaIdTitle()
	},

	async mounted() {
		this.getAreaIdTitle()

		await Promise.allSettled([
			this.getModelWork(),
			this.getStructure(),
			this.updateStatusActivityArea(),
			this.maintProblem(),
			this.getWorkersByPosition(),
		])

		this.intervalIdUpdateStatusActivityArea = setInterval(() => {
			this.updateStatusActivityArea()
		}, 15000)
		this.problemsPollIntervalId = setInterval(() => {
			this.refreshProblemsFromServer()
		}, 10000)

		this.updateButtonStatesBasedOnStatus()
	},

	beforeDestroy() {
		clearInterval(this.intervalId)
		clearInterval(this.interval)
		clearInterval(this.problemsPollIntervalId)
		clearInterval(this.intervalIdRecursive)
		clearInterval(this.intervalIdUpdateStatusActivityArea)
		clearInterval(this.currentTimeIntervalId)
		clearInterval(this.shiftTimelineIntervalId)
	},
	methods: {
		async saveDowntime(option) {
			try {
				const isMaintenance =
					option?.raw?.maitanence_status === "true" ||
					option?.raw?.maitanence_status === true

				const latestRow = this.autoDowntimeLatestRow
				if (!latestRow?.id) {
					this.$toast.error(
						"Нет активного простоя без типа (time_end = null, type = null).",
					)
					return
				}
				this.lastAutoDowntimeStart =
					latestRow.time_start ??
					latestRow.start_interval_time ??
					null

				const payload = {
					id_downtime: latestRow.id,
					id_dt: option.raw.id,
				}

				await this.$store.dispatch(
					"operatorWorkplaceActions/saveAutoDowntime",
					payload,
				)
				this.$toast.success("Простой успешно выбран")
				await this.fetchShiftTimelineData()
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка выбора простоя",
				)
				throw error
			}
		},
		async onAutoDowntimeSelect(option) {
			try {
				await this.saveDowntime(option)
				this.autoDowntimeSelectedKey = option.key

				const isMaintenance =
					option?.raw?.maitanence_status === "true" ||
					option?.raw?.maitanence_status === true
				if (isMaintenance && Array.isArray(this.getDownTimers)) {
					const problemIndex = this.getDownTimers.findIndex(
						p => p && p.id === option.raw.id,
					)
					if (problemIndex !== -1) {
						this.changeStatusButton(
							problemIndex,
							this.getDownTimers[problemIndex],
							true,
						)
					}
				}

				this.isAutoDowntimeDialogOpen = false
			} catch (error) {
				console.error("Ошибка выбора простоя:", error)
			}
		},
		async openAutoDowntimeDialog() {
			if (this.isShowDialogRepair) return
			await this.problemListByArea()
			this.isAutoDowntimeDialogOpen = true
			this.autoDowntimeSelectedKey = null
		},

		async fetchShiftTimelineData() {
			if (this.flagAutoDowntime == null) {
				this.shiftTimelineData = []
				this.modelProductionData = []
				return
			}
			try {
				const id_shift = this.getShiftData?.id
				if (!id_shift) {
					console.warn("Нет данных смены (id_shift) для загрузки таймлайна")
					this.shiftTimelineData = []
					this.modelProductionData = []
					return
				}

				const intervalData = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchIntervalWorkArea",
					{
						id_area: this.areaId,
					},
				)

				this.intervalTimelineData =
					intervalData?.rows || intervalData?.interval_dt || []

				this.modelProductionData =
					intervalData?.modelProductionRows || intervalData?.model_work || []

				const response = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchListAutoDt",
					{ id_shift },
				)
				const intervalDt = Array.isArray(response)
					? response
					: Array.isArray(response?.data)
					? response.data
					: response?.data?.data ??
					  response?.interval_dt ??
					  response?.list ??
					  []

				this.shiftTimelineData = intervalDt.map(item => {
					const hasDowntimeType =
						item.type_downtime != null && item.type_downtime !== ""
					const isActiveDowntime = item.time_end == null
					const isDowntime = hasDowntimeType || isActiveDowntime
					const statusLine = isDowntime ? "NOK" : "OK"

					return {
						id: item.id ?? null,
						status_line: statusLine,
						statusLine: statusLine,
						start_interval_time: item.time_start,
						end_interval_time: item.time_end,
						time_start: item.time_start,
						time_end: item.time_end,
						timer_id_currents: item.timer_id_currents ?? null,
						type_downtime: item.type_downtime ?? null,
						typeDowntime: item.type_downtime ?? null,
						operation_id: item.operation_id ?? item.operationId ?? null,
						operationId: item.operation_id ?? item.operationId ?? null,
						diff: item.diff ?? null,
						id_model_work: item.id_model_work ?? null,
						status_auto: item.status_auto ?? null,
						description: item.description ?? null,
						root_cause: item.root_cause ?? item.rootCause ?? null,
						measures_taken: item.measures_taken ?? item.measuresTaken ?? null,
						area: item.area ?? null,
						losses: item.losses ?? null,
					}
				})
			} catch (error) {
				console.error("Ошибка при получении данных таймлайна:", error)
				this.shiftTimelineData = []
				this.modelProductionData = []
			}
		},

		setupShiftTimelinePolling() {
			clearInterval(this.shiftTimelineIntervalId)
			this.shiftTimelineIntervalId = null

			if (this.flagAutoDowntime == null) return

			this.shiftTimelineIntervalId = setInterval(() => {
				this.fetchShiftTimelineData()
			}, 30000)
		},

		/**
		 * @description Вызывает getProblemListByArea при смене статуса таймлайна.
		 */
		onTimelineStatusChange() {
			this.problemListByArea()
		},

		async onSaveTimelineDowntimeType({ segment, type_downtime }) {
			const id_shift = this.getShiftData?.id

			if (!id_shift) {
				this.$toast.warning(
					"Нет данных смены (id_shift). Загрузите данные смены.",
				)
				return
			}

			if (!segment || !segment.start || !segment.end) {
				this.$toast.error("Не удалось определить интервал простоя")
				return
			}

			const originalIntervalById = this.shiftTimelineData.find(
				item => item.id === segment.id,
			)

			const startIso = segment.start.toISOString()
			const endIso = segment.end.toISOString()

			const originalInterval =
				originalIntervalById ||
				this.shiftTimelineData.find(item => {
					const itemStart =
						item.time_start || item.start_interval_time || item.timeStart
					const itemEnd =
						item.time_end || item.end_interval_time || item.timeEnd
					return itemStart === startIso && itemEnd === endIso
				}) ||
				null

			const timeStart =
				originalInterval?.time_start ??
				originalInterval?.start_interval_time ??
				segment.start.toISOString()
			const timeEnd =
				originalInterval?.time_end ??
				originalInterval?.end_interval_time ??
				segment.end.toISOString()

			const calcMinutes = (start, end) => {
				if (!start || !end) return null
				const ms = new Date(end).getTime() - new Date(start).getTime()
				if (!Number.isFinite(ms) || ms <= 0) return null
				return Math.round(ms / 60000)
			}

			const isTargetInterval = item => {
				if (segment.id != null && item.id === segment.id) return true
				const itemStart =
					item.time_start || item.start_interval_time || item.timeStart
				const itemEnd =
					item.time_end || item.end_interval_time || item.timeEnd
				return itemStart === startIso && itemEnd === endIso
			}

			const dt = (this.shiftTimelineData || []).map(item => {
				const itemStart =
					item.time_start || item.start_interval_time || item.timeStart
				const itemEnd = item.time_end || item.end_interval_time || item.timeEnd
				const minutes =
					item.time_downtime ??
					item.time_problem_raw ??
					item.diff ??
					calcMinutes(itemStart, itemEnd)

				return {
					id: item.id ?? null,
					id_model_work: item.id_model_work ?? item.idModelWork ?? null,
					time_start: itemStart ?? null,
					time_end: itemEnd ?? null,
					timer_id_currents: item.timer_id_currents ?? item.timerIdCurrents ?? null,
					type_downtime: isTargetInterval(item)
						? this.normalizeTypeDowntimeForSave(type_downtime)
						: this.normalizeTypeDowntimeForSave(
								item.type_downtime ?? item.typeDowntime,
						  ),
					time_downtime: minutes,
					description: item.description ?? null,
					root_cause: item.root_cause ?? item.rootCause ?? null,
					measures_taken: item.measures_taken ?? item.measuresTaken ?? null,
					area: item.area ?? null,
					losses: item.losses ?? null,
				}
			})

			if (!dt.length) {
				dt.push({
					id: originalInterval?.id ?? segment.id ?? null,
					id_model_work:
						originalInterval?.id_model_work ??
						originalInterval?.idModelWork ??
						null,
					time_start: timeStart,
					time_end: timeEnd ?? null,
					timer_id_currents:
						originalInterval?.timer_id_currents ??
						originalInterval?.timerIdCurrents ??
						null,
					type_downtime: this.normalizeTypeDowntimeForSave(type_downtime),
					time_downtime:
						originalInterval?.time_downtime ??
						originalInterval?.time_problem_raw ??
						originalInterval?.diff ??
						calcMinutes(timeStart, timeEnd),
					description: originalInterval?.description ?? null,
					root_cause:
						originalInterval?.root_cause ??
						originalInterval?.rootCause ??
						null,
					measures_taken:
						originalInterval?.measures_taken ??
						originalInterval?.measuresTaken ??
						null,
					area: originalInterval?.area ?? null,
					losses: originalInterval?.losses ?? null,
				})
			}

			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/saveAutoDtWorkPlace",
					{ dt, id_shift },
				)
				this.$toast.success("Вид простоя сохранён")
				await this.fetchShiftTimelineData()
				await this.problemListByArea()
			} catch (error) {
				console.error(
					"[save_auto_dt_work_place] Ошибка при сохранении из таймлайна:",
					error,
				)
				this.$toast.error(
					error?.response?.data?.message ||
						error?.message ||
						"Не удалось сохранить вид простоя",
				)
				throw error
			}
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
		 * Получает историю области
		 * @async
		 * @returns {Promise<void>}
		 */
		async historyGetArea() {
			if (this.routerName === "OperatorWorkPlace") {
				try {
					// закомментировано по просьбе — не дёргать /andon/history_get_area
					// const data = await this.$store.dispatch(
					// 	"operatorWorkplaceActions/fetchHistoryArea",
					// 	{
					// 		areaId: this.$route.params.id,
					// 	},
					// )
					// this.historyAreaArray = data?.ress || []

					// this.historyAreaArray.forEach(el => {
					// 	el.range =
					// 		new Date(el.time_start).toLocaleDateString() +
					// 		", " +
					// 		new Date(el.time_start).toLocaleTimeString() +
					// 		" - " +
					// 		new Date(el.time_end).toLocaleDateString() +
					// 		", " +
					// 		new Date(el.time_end).toLocaleTimeString()
					// 	el.time_problem = el.time_problem + " мин."

					// 	el.category = el.category || el.title || ""
					// })
				} catch (error) {
					console.error("Ошибка при получении истории простоев:", error)
				}
			}
		},

		/**
		 * Генерирует тестовые простои
		 * @async
		 * @returns {Promise<void>}
		 */
		async generateTestDowntimes() {
			const testDowntimes = [
				{
					id: "test1",
					title: "Техническое обслуживание",
					time_start: new Date(Date.now() - 3600000).toISOString(),
					time_end: new Date(Date.now() - 1800000).toISOString(),
					category: "Техническое обслуживание",
					time_problem: 30,
				},
				{
					id: "test2",
					title: "Наладка оборудования",
					time_start: new Date(Date.now() - 7200000).toISOString(),
					time_end: new Date(Date.now() - 5400000).toISOString(),
					category: "",
					time_problem: 30,
				},
			]

			this.historyAreaArray = [...this.historyAreaArray, ...testDowntimes]
		},
		/**
		 * Развертывает диалог
		 * @returns {void}
		 */
		unwrapDialog() {
			this.$store.dispatch("stateDialogSettings/toggleMinimize")
		},
		/**
		 * Переключает минимизацию
		 * @returns {void}
		 */
		toggleMinimize() {},
		/**
		 * Добавляет комментарий к простою
		 * @async
		 * @param {string} comment - Комментарий
		 * @returns {Promise<void>}
		 */
		async addCommentDowntime(comment) {
			const payload = {
				problem_id: this.saveProblem.id,
				title: comment,
			}

			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/addCommentDowntime",
					payload,
				)
				this.$toast.success(`${data.message} сохранено`)
			} catch (error) {
				this.$toast.error("Ошибка сохранения комментария")
			}
		},
		/**
		 * Сохраняет изменения в круге
		 * @async
		 * @param {any} currentCircle - Текущий круг
		 * @returns {Promise<void>}
		 */
		async saveChanges(currentCircle) {
			this.showPreloader("Сохранение круга", "Обработка изменений...", true)
			const payload = {
				shift_id: this.getShiftData.id,
				stage: currentCircle,
			}
			try {
				this.updateProgress(30)
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/saveCircleIteration",
					payload,
				)
				this.updateProgress(70)
				this.$toast.success(data.message)
				this.getCircleIteration()
			} catch (err) {
				this.$toast.error(err.data.message)
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},
		/**
		 * Удаляет последний круг
		 * @async
		 * @param {any} currentCircle - Текущий (последний) круг
		 * @returns {Promise<void>}
		 */
		async deleteCircle(currentCircle) {
			this.showPreloader("Удаление круга", "Обработка изменений...", true)
			const payload = {
				shift_id: this.getShiftData.id,
				stage: currentCircle,
			}
			try {
				this.updateProgress(30)
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/deleteLastCircle",
					payload,
				)
				this.updateProgress(70)
				this.$toast.success(data.message)
				this.getCircleIteration()
			} catch (err) {
				this.$toast.error(
					err?.response?.data?.message || "Ошибка удаления круга"
				)
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},
		/**
		 * Сохраняет форму
		 * @async
		 * @param {any} currentCircle - Текущий круг
		 * @param {number} boxNumber - Номер коробки
		 * @param {any} currentModel - Текущая модель
		 * @param {any} skipType - Тип пропуска
		 * @returns {Promise<void>}
		 */
		async saveForm(
			currentCircle,
			boxNumber,
			currentModel,
			skipType,
			_skipModelLabel = null
		) {
			this.showPreloader("Сохранение формы", "Обработка изменений...", true)
			const payload = {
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
			try {
				this.updateProgress(30)
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/saveBoxFormIteration",
					payload,
				)
				this.updateProgress(70)
				this.$toast.success(data.message)
				await this.getCircleIteration()
				await this.$nextTick()
				this.$refs.refDialogChangingCircle?.syncLocalForm?.()
			} catch (err) {
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},
		/**
		 * Получает итерацию круга
		 * @async
		 * @returns {Promise<void>}
		 */
		async fetchOpenShiftForCircle() {
			try {
				const { data } = await httpServer.post(
					"/master_workplace/status_array_shift_batch",
					{ area_id: this.$route.params.id },
				)
				const shifts = Array.isArray(data?.shift) ? data.shift : []
				this.openShiftIdForCircle = shifts[0]?.id ?? null
			} catch (error) {
				console.error("fetchOpenShiftForCircle:", error)
				this.openShiftIdForCircle = null
			}
		},

		async getCircleIteration() {
			if (!this.circleShiftId) {
				return
			}
			return this.$store.dispatch("getCircleIteration/getCircleIteration", {
				shiftId: this.circleShiftId,
			})
		},
		/**
		 * Показывает диалог изменения круга
		 * @returns {void}
		 */
		showDialogChangingCircle() {
			this.isShowDialogChangingCircle = true
			this.isCircleLoading = true
			this.getCircleIteration()
			Promise.resolve()
				.then(() => {})
				.finally(() => (this.isCircleLoading = false))
		},
		/**
		 * Выход из системы
		 * @async
		 * @returns {Promise<void>}
		 */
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
		/**
		 * Показывает диалог списка моделей
		 * @returns {void}
		 */
		showDialogModelList() {
			this.isOpenDialogModelList = true
		},
		/**
		 * @description Открывает диалог нераспределенных простоев и загружает данные из API.
		 * @returns {Promise<void>}
		 */
		async showDialogUnallocatedDowntimes() {
			this.isOpenDialogUnallocatedDowntimes = true
			const id_shift = this.getShiftData?.id
			if (!id_shift) {
				this.$toast.warning(
					"Нет данных смены (id_shift). Загрузите данные смены.",
				)
				this.unallocatedDowntimesTableItems = []
				return
			}
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchListAutoDt",
					{ id_shift },
				)
				const list = Array.isArray(data)
					? data
					: data?.list ?? data?.data ?? data?.ress ?? []
				const toMs = value => {
					if (!value) return null
					const d = new Date(value)
					const ms = d.getTime()
					return Number.isFinite(ms) ? ms : null
				}
				const getStartMs = el =>
					toMs(el?.time_start) ??
					toMs(el?.timeStart) ??
					toMs(el?.start_interval_time) ??
					toMs(el?.start_interval) ??
					null

				this.unallocatedDowntimesTableItems = [...list]
					.sort((a, b) => {
						const aMs = getStartMs(a)
						const bMs = getStartMs(b)
						if (aMs == null && bMs == null) return 0
						if (aMs == null) return 1
						if (bMs == null) return -1
						return bMs - aMs
					})
					.map(el => {
					const timeStart = el.time_start ?? el.timeStart
					const timeEnd = el.time_end ?? el.timeEnd
					let range = "—"
					if (timeStart && timeEnd) {
						range =
							new Date(timeStart).toLocaleDateString() +
							", " +
							new Date(timeStart).toLocaleTimeString() +
							" — " +
							new Date(timeEnd).toLocaleDateString() +
							", " +
							new Date(timeEnd).toLocaleTimeString()
					} else if (timeStart && !timeEnd) {
						range =
							new Date(timeStart).toLocaleDateString() +
							", " +
							new Date(timeStart).toLocaleTimeString() +
							" — по текущее время"
					}
					const minutes = el.time_downtime ?? el.timeDowntime ?? el.time_problem
					const timeProblem = minutes != null ? `${minutes} мин.` : "—"
					return {
						...el,
						title: el.title ?? el.type_downtime ?? el.category ?? "—",
						range,
						time_problem: timeProblem,
					}
				})
			} catch (error) {
				console.error("Ошибка при загрузке нераспределенных простоев:", error)
				this.unallocatedDowntimesTableItems = []
				this.$toast.error("Не удалось загрузить нераспределенные простои")
			}
		},
		/**
		 * @description Открывает диалог «Разделить автоматический простой» для выбранного простоя.
		 * @param {Object} item - Элемент простоя (id, time_start, time_end)
		 */
		onSplitUnallocatedDowntime(item) {
			const time_start = item.time_start ?? item.timeStart ?? null
			const time_end = item.time_end ?? item.timeEnd ?? null
			if (!time_start) {
				this.$toast.warning("У выбранного простоя нет времени начала")
				return
			}
			const index = this.getUnallocatedItemIndex(item)
			this.selectedDowntimeForSplit = { time_start, time_end }
			this.selectedDowntimeIndexForSplit = index >= 0 ? index : null
			this.$nextTick(() => {
				this.isSplitUnallocatedDialogOpen = true
			})
		},

		/**
		 * @description Подставляет результат разделения в таблицу нераспределённых и открывает диалог.
		 * @param {Array<{ time_start: string, time_end: string, typeDownTime: string|null }>} intervals - Интервалы (ISO)
		 */
		async onSplitUnallocatedSave(intervals) {
			if (!intervals || intervals.length === 0) return

			const index = this.selectedDowntimeIndexForSplit
			if (
				index != null &&
				index >= 0 &&
				index < this.unallocatedDowntimesTableItems.length
			) {
				const originalItem = this.unallocatedDowntimesTableItems[index]
				const parentIdModelWork =
					originalItem.id_model_work ?? originalItem.idModelWork
				const lastIndex = intervals.length - 1
				const newRows = intervals.map((int, i) => {
					const timeStart = int.time_start
					const timeEnd = int.time_end
					let range = "—"
					if (timeStart && timeEnd) {
						range =
							new Date(timeStart).toLocaleDateString() +
							", " +
							new Date(timeStart).toLocaleTimeString() +
							" — " +
							new Date(timeEnd).toLocaleDateString() +
							", " +
							new Date(timeEnd).toLocaleTimeString()
					} else if (timeStart && !timeEnd) {
						range =
							new Date(timeStart).toLocaleDateString() +
							", " +
							new Date(timeStart).toLocaleTimeString() +
							" — по текущее время"
					}
					let minutes = null
					if (timeStart && timeEnd) {
						const ms =
							new Date(timeEnd).getTime() - new Date(timeStart).getTime()
						minutes = Math.round(ms / 60000)
					}
					const timeProblem = minutes != null ? `${minutes} мин.` : "—"
					const title =
						int.typeDownTime || `Часть простоя ${i + 1}` || originalItem?.title
					return {
						id_model_work: parentIdModelWork,
						idModelWork: parentIdModelWork,
						timer_id_currents:
							i === lastIndex
								? originalItem.timer_id_currents ??
								  originalItem.timerIdCurrents ??
								  null
								: null,
						description: originalItem.description,
						root_cause: originalItem.root_cause ?? originalItem.rootCause,
						measures_taken:
							originalItem.measures_taken ?? originalItem.measuresTaken,
						area: originalItem.area,
						losses: originalItem.losses,
						time_start: timeStart,
						time_end: timeEnd,
						timeStart,
						timeEnd,
						title,
						type_downtime: int.typeDownTime,
						range,
						time_problem: timeProblem,
						time_downtime: minutes,
						time_problem_raw: minutes,
					}
				})
				this.unallocatedDowntimesTableItems.splice(index, 1, ...newRows)
			}

			this.selectedDowntimeForSplit = null
			this.selectedDowntimeIndexForSplit = null
			this.isOpenDialogUnallocatedDowntimes = true
			this.$toast.success("Время автоматического простоя распределено")
			await this.fetchShiftTimelineData()
		},

		/**
		 * @description Индекс строки в unallocatedDowntimesTableItems по элементу.
		 * @param {Object} item - Элемент простоя
		 * @returns {number}
		 */
		getUnallocatedItemIndex(item) {
			if (!item) return -1

			const directIndex = this.unallocatedDowntimesTableItems.indexOf(item)
			if (directIndex !== -1) return directIndex

			const time_start = item.time_start ?? item.timeStart
			const time_end = item.time_end ?? item.timeEnd
			return this.unallocatedDowntimesTableItems.findIndex(
				i =>
					(i.time_start ?? i.timeStart) === time_start &&
					(i.time_end ?? i.timeEnd) === time_end,
			)
		},

		/**
		 * @description Проверяет, можно ли объединить простой с другими (разрыв ≤ 1 мин).
		 * @param {number} index - Индекс в unallocatedDowntimesTableItems
		 * @returns {boolean}
		 */
		canMergeUnallocatedWithAny(index) {
			return this.getMergeableUnallocatedDowntimes(index).length > 0
		},

		/**
		 * @description Список простоев, с которыми можно объединить текущий (разрыв ≤ 1 мин).
		 * @param {number} index - Индекс в unallocatedDowntimesTableItems
		 * @returns {Array<{ index: number, label: string, gapMinutes: number }>}
		 */
		getMergeableUnallocatedDowntimes(index) {
			const items = this.unallocatedDowntimesTableItems
			if (index < 0 || index >= items.length) return []
			const current = items[index]
			const toSecondMs = value => {
				if (!value) return null
				const ms = new Date(value).getTime()
				return Number.isFinite(ms) ? Math.floor(ms / 1000) * 1000 : null
			}
			const startA = current?.time_start ?? current?.timeStart
			const endA = current?.time_end ?? current?.timeEnd
			const tStartA = toSecondMs(startA)
			const tEndA = toSecondMs(endA)
			if (
				tStartA == null ||
				!Number.isFinite(tStartA)
			)
				return []
			const result = []
			for (let j = 0; j < items.length; j++) {
				if (j === index) continue
				const other = items[j]
				const startB = other?.time_start ?? other?.timeStart
				const endB = other?.time_end ?? other?.timeEnd
				const tStartB = toSecondMs(startB)
				const tEndB = toSecondMs(endB)
				if (
					tStartB == null ||
					!Number.isFinite(tStartB)
				)
					continue
				let gapMs = null
				const hasEndA = tEndA != null && Number.isFinite(tEndA)
				const hasEndB = tEndB != null && Number.isFinite(tEndB)

				if (hasEndA && hasEndB) {
					if (tEndA <= tStartB) {
						gapMs = tStartB - tEndA
					} else if (tEndB <= tStartA) {
						gapMs = tStartA - tEndB
					}
				} else if (hasEndA && !hasEndB) {
					if (tEndA <= tStartB) {
						gapMs = tStartB - tEndA
					}
				} else if (!hasEndA && hasEndB) {
					if (tEndB <= tStartA) {
						gapMs = tStartA - tEndB
					}
				}
				if (gapMs == null || gapMs < 0 || gapMs > 60000) continue
				const gapMinutes = Math.round(gapMs / 60000)
				const label = `Простой ${j + 1} (${other.range || "—"})`
				result.push({ index: j, label, gapMinutes })
			}
			return result
		},

		/**
		 * @description Объединяет два нераспределённых простоя.
		 * @param {number} parentIndex - Индекс родительского простоя
		 * @param {number} otherIndex - Индекс простоя, с которым объединяем
		 */
		mergeUnallocatedWith(parentIndex, otherIndex) {
			const list = this.getMergeableUnallocatedDowntimes(parentIndex)
			if (!list.some(item => item.index === otherIndex)) return
			const items = this.unallocatedDowntimesTableItems
			const parent = items[parentIndex]
			const other = items[otherIndex]
			const startAStr = parent.time_start ?? parent.timeStart
			const endAStr = parent.time_end ?? parent.timeEnd
			const startBStr = other.time_start ?? other.timeStart
			const endBStr = other.time_end ?? other.timeEnd

			const toSecondMs = value => {
				if (!value) return null
				const ms = new Date(value).getTime()
				return Number.isFinite(ms) ? Math.floor(ms / 1000) * 1000 : null
			}
			const tStartA = toSecondMs(startAStr)
			const tEndA = toSecondMs(endAStr)
			const tStartB = toSecondMs(startBStr)
			const tEndB = toSecondMs(endBStr)

			if (
				tStartA == null ||
				!Number.isFinite(tStartA) ||
				tStartB == null ||
				!Number.isFinite(tStartB)
			)
				return

			const mergedStartMs = Math.min(tStartA, tStartB)
			const mergedStart = new Date(mergedStartMs)

			let mergedEnd = null
			if (
				tEndA != null &&
				Number.isFinite(tEndA) &&
				tEndB != null &&
				Number.isFinite(tEndB)
			) {
				const mergedEndMs = Math.max(tEndA, tEndB)
				mergedEnd = new Date(mergedEndMs)
			}

			const time_start = mergedStart.toISOString()
			const time_end = mergedEnd ? mergedEnd.toISOString() : null

			let range = "—"
			if (time_start && time_end) {
				range =
					mergedStart.toLocaleDateString() +
					", " +
					mergedStart.toLocaleTimeString() +
					" — " +
					mergedEnd.toLocaleDateString() +
					", " +
					mergedEnd.toLocaleTimeString()
			} else if (time_start && !time_end) {
				range =
					mergedStart.toLocaleDateString() +
					", " +
					mergedStart.toLocaleTimeString() +
					" — по текущее время"
			}

			let minutes = null
			if (time_start && time_end) {
				minutes = Math.round(
					(mergedEnd.getTime() - mergedStart.getTime()) / 60000,
				)
			}
			const timeProblem = minutes != null ? `${minutes} мин.` : "—"

			const mergedRow = {
				...parent,
				id_model_work: parent.id_model_work ?? parent.idModelWork,
				idModelWork: parent.id_model_work ?? parent.idModelWork,
				time_start,
				time_end,
				timeStart: time_start,
				timeEnd: time_end,
				range,
				time_problem: timeProblem,
				time_downtime: minutes,
				time_problem_raw: minutes,
				title: parent.title ?? parent.type_downtime ?? "—",
			}
			this.unallocatedDowntimesTableItems.splice(otherIndex, 1)
			const newParentIndex =
				otherIndex < parentIndex ? parentIndex - 1 : parentIndex
			this.unallocatedDowntimesTableItems.splice(newParentIndex, 1, mergedRow)
		},

		/**
		 * @description Возвращает null, если вид простоя не заполнен (пусто, "-", "—"), иначе значение.
		 * @param {*} value
		 * @returns {string|null}
		 */
		normalizeTypeDowntimeForSave(value) {
			if (value == null) return null
			const s = String(value).trim()
			if (s === "" || s === "-" || s === "—") return null
			return value
		},

		/**
		 * @description Класс строки таблицы нераспределённых простоев: красная подсветка, если вид простоя не заполнен.
		 * @param {Object} item
		 * @returns {string}
		 */
		unallocatedRowClass(item) {
			const v = String(item.type_downtime ?? "").trim()
			return v === "" || v === "-" || v === "—"
				? "unallocated-row--unfilled-type"
				: ""
		},

		/**
		 * @description Сохраняет список нераспределённых простоев и закрывает диалог.
		 * @returns {Promise<void>}
		 */
		async saveUnallocatedAndClose() {
			const id_shift = this.getShiftData?.id
			if (!id_shift) {
				this.$toast.warning(
					"Нет данных смены (id_shift). Загрузите данные смены.",
				)
				return
			}
			const dt = this.unallocatedDowntimesTableItems.map(item => ({
				id: item.id,
				id_model_work: item.id_model_work ?? item.idModelWork ?? null,
				time_start: item.time_start ?? item.timeStart,
				time_end: item.time_end ?? item.timeEnd,
				timer_id_currents: item.timer_id_currents ?? null,
				type_downtime: this.normalizeTypeDowntimeForSave(
					item.type_downtime ?? item.title,
				),
				time_downtime: item.time_downtime ?? item.time_problem_raw ?? null,
				description: item.description ?? null,
				root_cause: item.root_cause ?? item.rootCause ?? null,
				measures_taken: item.measures_taken ?? item.measuresTaken ?? null,
				area: item.area ?? null,
				losses: item.losses ?? null,
			}))
			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/saveAutoDtWorkPlace",
					{ dt, id_shift },
				)
				this.$toast.success("Данные нераспределённых простоев сохранены")
				await this.fetchShiftTimelineData()
			} catch (err) {
				console.error("[save_auto_dt_work_place] Ошибка:", err)
				this.$toast.error(
					err?.response?.data?.message ||
						err?.message ||
						"Не удалось сохранить нераспределённые простои",
				)
				return
			}
			this.isOpenDialogUnallocatedDowntimes = false
		},
		/**
		 * Сохраняет форму данных
		 * @async
		 * @param {Object} formData - Данные формы
		 * @param {any} startLineSetting - Настройка начала линии
		 * @param {any} endLineSetting - Настройка окончания линии
		 * @param {any} flagLineSetting - Настройка флага линии
		 * @returns {Promise<void>}
		 */
		async saveFormData(
			formData,
			startLineSetting,
			endLineSetting,
			flagLineSetting,
		) {
			const payload = {
				area_id: this.$route.params.id,
				shift_id: this.getShiftData.id,
				formsCount: formData.formsCount,
				formsCount_switch: formData.formsCount_switch,
				formsCount_setup: formData.formsCount_setup,
				speed: formData.speed,
				time_iter: formData.time_iter,
				start_line_setting: startLineSetting,
				end_line_setting: endLineSetting,
				flag_line_setting: flagLineSetting,
			}
			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/editSettingsFormSpeed",
					payload,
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
		 * Начинает наработку
		 * @returns {void}
		 */
		async startDevelop() {
			this.showPreloader(
				"Начало наработки",
				"Отправка запроса на открытие рабочей партии...",
				true,
			)

			try {
				this.updateProgress(30)

				await this.$store.dispatch("operatorWorkplaceActions/openWorkBatch", {
					area_id: this.$route.params.id,
					innext: this.getInNextModelData,
				})

				this.updateProgress(60)

				await this.getModelWork()

				this.updateProgress(100)
			} catch (error) {
				console.error("Ошибка при начале наработки:", error)
				this.$toast.error(
					error?.response?.data?.message || "Ошибка при начале наработки",
				)
			} finally {
				this.hidePreloader()
				this.loaderStatusButton = false
			}
		},
		/**
		 * Завершает развитие
		 * @returns {void}
		 */
		async completeDevelop() {
			this.loaderStatusButton = true
			try {
				await this.$store.dispatch("operatorWorkplaceActions/closeWorkBatch", {
					area_id: this.$route.params.id,
					inwork: this.getInWorkModelData,
				})
				await this.getModelWork()
				this.defectsListOneLevel = this.defectsListOneLevel.map(el => ({
					...el,
					qnt_nrft: 0,
					qnt_scrap: 0,
					nrft_scrap: "",
				}))
			} catch (err) {
				console.log(err)
			}
		},

		/**
		 * Показывает диалог завершения работы модели
		 * @returns {void}
		 */
		showDialogCompleteWorkModel() {
			this.isCompleteWorkDialog = true
		},
		/**
		 * Добавляет используемые детали
		 * @returns {void}
		 */
		addUsedParts() {
			this.usedParts.push({
				sapNumber: "",
				name: "",
				value: "",
			})
		},
		/**
		 * Удаляет группу деталей
		 * @param {number} index - Индекс
		 * @returns {void}
		 */
		deletePartsGroup(index) {
			if (this.usedParts.length !== 1) {
				this.usedParts.splice(index, 1)
			}
		},
		/**
		 * Получает информацию для диалога ремонта
		 * @async
		 * @returns {Promise<void>}
		 */
		async getInfoForDialogRepair() {
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchModelWorkToFixWorkBatchStatusRaw",
					{
						area_id: this.$route.params.id,
						diff_obj: {},
					},
				)
				if (data.curent_work_batch_articles[0]) {
					this.modelGlass = data.curent_work_batch_articles[0].model_sum
					this.downtimeValue = data.curent_work_batch_articles[0].type
				}
			} catch (err) {
				console.log(err)
			}
		},
		/**
		 * Получает модель работы
		 * @async
		 * @returns {Promise<void>}
		 */
		async getModelWork() {
			this.showPreloader("Загрузка данных", "Получение информации...", true)
			try {
				this.updateProgress(30)
				await this.$store.dispatch(
					"getModelWorkToFixWorkBatchStatus/fetchModelWorkToFixWorkBatchStatus",
					{
						areaId: String(this.$route.params.id),
					},
				)
				this.updateProgress(70)
			} catch (error) {
				console.error("Ошибка при вызове API:", error)
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},
		/**
		 * Получает ID и название области
		 * @async
		 * @returns {Promise<void>}
		 */
		async getAreaIdTitle() {
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchAreaTitle",
					{
						areaId: this.$route.params.id,
					},
				)
				this.areaTitle = data.area_title
				this.flag18WayArea = !!data.flag_18_way
				this.flagManyArticleDowntime = data.flag_many_article_downtime
				this.flagAutoDowntime =
					data.flag_auto_downtime != null
						? String(data.flag_auto_downtime)
						: null
				this.structureId =
					data.structure_area != null ? data.structure_area : null

				if (this.structureId != null) {
					this.getEquipmentsListStruct()
				}

				if (this.flag18WayArea) {
					await this.fetchOpenShiftForCircle()
				} else {
					this.openShiftIdForCircle = null
				}

				await this.fetchShiftTimelineData()
				this.setupShiftTimelinePolling()
			} catch (error) {
				console.log("Ошибка при получении названия участка:", error)
			}
		},
		/**
		 * Получает структуру
		 * @async
		 * @returns {Promise<void>}
		 */
		async getStructure() {
			try {
				if (this.structureId == null) {
					const data = await this.$store.dispatch(
						"operatorWorkplaceActions/fetchAreaTitle",
						{
							areaId: this.$route.params.id,
						},
					)
					this.structureId = data.structure_area
				}
				if (this.structureId != null) {
					this.getEquipmentsListStruct()
				}
			} catch (error) {
				console.log("Ошибка при получении структуры:", error)
			}
		},
		/**
		 * Получает работников по должности
		 * @async
		 * @returns {Promise<void>}
		 */
		async getWorkersByPosition() {
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchWorkersByPosition",
				)
				this.workers = data
			} catch (error) {
				console.error("Ошибка при получении списка работников:", error)
			}
		},
		/**
		 * Получает список оборудования структуры
		 * @async
		 * @returns {Promise<void>}
		 */
		async getEquipmentsListStruct() {
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchEquipmentsListStruct",
					{
						structureId: this.structureId,
					},
				)
				this.equipmentsListStruct = data
			} catch (error) {
				console.error("Ошибка при получении оборудования:", error)
			}
		},

		/**
		 * Переходит к ревизии НП только на Бору
		 * @returns {void}
		 */
		goToRevisionNp() {
			let id = this.$route.params.id
			this.$router.push(
				"/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/" + id,
			)
		},

		/**
		 * Сохраняет обслуживание
		 * @async
		 * @param {string} problemDescription - Описание проблемы
		 * @param {string} rootCause - Коренная причина
		 * @param {string} shortTermActions - Краткосрочные действия
		 * @param {any} worker - Работник
		 * @param {any} equipment - Оборудование
		 * @param {any} date - Дата
		 * @param {any} shiftValue - Значение смены
		 * @param {string} modelGlass - Модель стекла
		 * @param {string} downtimeValue - Значение простоя
		 * @param {string} malfunction - Неисправность
		 * @param {Array} localUsedParts - Локальные используемые детали
		 * @param {any} localHumanHours - Локальные человеческие часы
		 * @param {any} localImpactOee - Локальное влияние на OEE
		 * @param {any} localEmergencyMarriage - Локальный аварийный брак
		 * @returns {Promise<void>}
		 */
		async saveMaitanence(
			problemDescription,
			rootCause,
			shortTermActions,
			worker,
			equipment,
			date,
			shiftValue,
			modelGlass,
			downtimeValue,
			malfunction,
			localUsedParts,
			localHumanHours,
			localImpactOee,
			localEmergencyMarriage,
		) {
			try {
				const saveProblemId = localStorage.getItem("saveProblemId")
				await this.$store.dispatch(
					"operatorWorkplaceActions/saveRootCauseAndMaintData",
					{
						id: this.$route.params.id,
						root_case: rootCause,
						problem_description: problemDescription,
						comment: shortTermActions,
						worker,
						equip: equipment,
						time: date,
						shift: shiftValue,
						glass_model: modelGlass,
						status_line_in_time_problem: downtimeValue,
						malfunction,
						laborcosts: localHumanHours,
						spare: localUsedParts,
						impactOee: localImpactOee,
						emergencyMarriage: localEmergencyMarriage,
					},
				)

				this.mainShowFieldStatus = false
				this.$toast.success("Успешное сохранение")

				if (!this.isIncidentTimeDisabled) {
					await this.$store.dispatch(
						"operatorWorkplaceActions/changeStatusByProblem",
						{
							id: saveProblemId,
							status: "выключен",
							showTimer: false,
						},
					)
					this.problemListByArea()
					this.beforeDestroy()
					this.timer = 0
					this.playSoundDownTime = false
					this.statusShowFields = "неизвестно"
					this.rootCause = ""
					this.problemDescription = ""
					this.shortTermActions = ""
					this.mainShowFieldStatus = false
					this.buttons[0].disabled = false
					this.buttons[1].active = false
					this.maintProblem()
					this.historyGetArea()
					this.clickDownTimeStatus = false
					this.selectedProblem = null
					localStorage.removeItem("saveProblem")
				}
			} catch (error) {
				this.$toast.error("Ошибка сохранения")
				console.error("Ошибка при сохранении данных ремонта:", error)
			} finally {
				this.mainShowFieldStatus = false
				if (this.isIncidentTimeDisabled) {
					this.isIncidentTimeDisabled = false
				}
			}
		},
		/**
		 * Получает проблему обслуживания
		 * @async
		 * @returns {Promise<void>}
		 */
		async maintProblem() {
			try {
				const data = await this.$store.dispatch(
					"operatorWorkplaceActions/fetchMaintProblem",
					{
						areaId: this.$route.params.id,
					},
				)
				this.statusShowFields = data.message
			} catch (error) {
				console.log("Ошибка ответа с сервера ", error)
			}
		},
		/**
		 * Обновляет статус активности области
		 * @async
		 * @returns {Promise<void>}
		 */
		async updateStatusActivityArea() {
			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/updateStatusActivityArea",
					{
						areaId: this.$route.params.id,
					},
				)
			} catch (error) {
				console.error("Ошибка при обновлении активности области:", error)
			}
		},
		/**
		 * Переходит к доске производства
		 * @returns {void}
		 */
		goToProdBoard() {
			let id = this.$route.params.id
			let date = new Date().toLocaleDateString()
			let areaId = this.areaTitle

			let url = `${externalAppUrl("production-board", "/ProductionBoard/")}  ${id}=${date}=${areaId}`

			window.open(url, "_blank")
		},
		/**
		 * Устанавливает ID производства
		 * @returns {void}
		 */
		setPorductionId() {
			const id = this.$route.params.id
			localStorage.setItem("productionId", id)
		},
		/**
		 * Переходит к информации о времени работы
		 * @returns {void}
		 */
		goToInfotmationOperatingtime() {
			this.$router.push(
				"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/" +
					this.areaId,
			)
		},

		/**
		 * Показывает действия диалога
		 * @returns {void}
		 */
		showDialogActions() {
			this.isOpenDialogActions = true
		},
		/**
		 * Форматирует время
		 * @param {number} seconds - Секунды
		 * @returns {string} Форматированное время
		 */
		formatTime(seconds) {
			const minutes = Math.floor(seconds / 60)
			const remainingSeconds = seconds % 60
			return `${String(minutes).padStart(2, "0")}:${String(
				remainingSeconds,
			).padStart(2, "0")}`
		},

		/**
		 * Перед уничтожением компонента
		 * @returns {void}
		 */
		beforeDestroy() {
			clearInterval(this.interval)
		},

		/**
		 * Устанавливает интервал
		 * @returns {void}
		 */
		setInterval() {
			if (this.interval) {
				clearInterval(this.interval)
			}
			this.interval = setInterval(() => {
				this.historyGetArea()
			}, 5000)
		},

		/**
		 * Сбрасывает таймер
		 * @returns {void}
		 */
		resetTimer() {
			const activeProblem = this.getDownTimers.find(
				problem => problem.point_active === "включен",
			)
			if (activeProblem) {
				this.timer = 0
				this.startTimer()
			}
		},

		/**
		 * Запускает таймер
		 * @returns {void}
		 */
		startTimer() {
			if (this.interval) {
				clearInterval(this.interval)
			}
			this.interval = setInterval(() => {
				this.timer++
			}, 1000)
		},
		/**
		 * Обновляет состояния кнопок на основе статуса
		 * @returns {void}
		 */
		updateButtonStatesBasedOnStatus() {
			if (this.statusShowFields === "repair") {
				this.buttons[0].disabled = false
				this.buttons[0].active = true
				this.buttons[1].disabled = true
				this.buttons[1].active = false
			} else if (this.statusShowFields === "end_repair") {
				this.buttons[0].disabled = true
				this.buttons[0].active = false
				this.buttons[1].disabled = false
				this.buttons[1].active = true
			} else if (this.statusShowFields === "start_line") {
				this.showButtons = false
			}
		},
		/**
		 * Открывает диалог действия
		 * @param {number} operation_id - ID операции
		 * @param {number} id - ID
		 * @returns {void}
		 */
		openActionDialog(operation_id, id) {
			this.save_operation_id = operation_id
			this.save_id = id
			this.currentAction = ""
			this.actionDialog = true
		},
		/**
		 * Обрабатывает нажатие кнопки
		 * @async
		 * @param {number} buttonIndex - Индекс кнопки
		 * @returns {Promise<void>}
		 */
		async handleButtonClick(buttonIndex) {
			const activeProblem = this.getDownTimers.find(
				problem => problem.point_active === "включен",
			)
			if (activeProblem) {
				this.resetTimer()
			}

			const id = this.$route.params.id
			if (buttonIndex === 0) {
				this.buttons[0].disabled = true
				this.buttons[1].disabled = false
				this.buttons[1].active = true
				try {
					await this.$store.dispatch(
						"operatorWorkplaceActions/setTimeMainWait",
						{
							areaId: id,
						},
					)

					this.maintProblem()
				} catch (error) {
					console.error("Ошибка при установке времени ожидания:", error)
				}
			} else if (buttonIndex === 1) {
				this.startTimer()
				try {
					await this.$store.dispatch(
						"operatorWorkplaceActions/setTimeMainStart",
						{
							areaId: id,
						},
					)
					this.showButtons = false
					this.maintProblem()
				} catch (error) {
					console.log("Ошибка ответа с сервера ", error)
				}
			}
		},

		/**
		 * Сохраняет действие
		 * @async
		 * @returns {Promise<void>}
		 */
		async saveAction() {
			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/addHistoryGetArea",
					{
						id: this.save_id,
						history: this.title_actions,
					},
				)
				this.historyGetArea()
				this.messageSnackbar = "Действие успешно сохранено"
				this.successSnackbar = true
				this.$refs.messageSnackbar.showMessageSnackbar()
			} catch (error) {
				this.messageSnackbar = "Ошибка сохранения"
				this.errorSnackbar = true
				this.$refs.messageSnackbar.showMessageSnackbar()
				console.error("Ошибка при сохранении действий:", error)
			}
			this.actionDialog = false
		},

		/**
		 * Получает историю области
		 * @async
		 * @returns {Promise<void>}
		 */
		async historyGetArea() {
			if (this.routerName === "OperatorWorkPlace") {
				try {
					// закомментировано по просьбе — не дёргать /andon/history_get_area
					// const data = await this.$store.dispatch(
					// 	"operatorWorkplaceActions/fetchHistoryArea",
					// 	{
					// 		areaId: this.$route.params.id,
					// 	},
					// )
					// this.historyAreaArray = data?.ress || []
					// this.historyAreaArray.forEach(el => {
					// 	el.range =
					// 		new Date(el.time_start).toLocaleDateString() +
					// 		", " +
					// 		new Date(el.time_start).toLocaleTimeString() +
					// 		" - " +
					// 		new Date(el.time_end).toLocaleDateString() +
					// 		", " +
					// 		new Date(el.time_end).toLocaleTimeString()
					// 	el.time_problem = el.time_problem + " мин."
					// })
				} catch (error) {
					console.error("Ошибка при получении истории простоев:", error)
				}
			}
		},
		/**
		 * Получает список проблем по области
		 * @async
		 * @returns {Promise<void>}
		 */
		async problemListByArea() {
			try {
				await this.$store.dispatch(
					"getProblemListByArea/fetchProblemListByArea",
					{
						areaId: this.$route.params.id,
					},
				)
				this.activeProblemsKey = this.activeProblemsSignature()
				this.updateStateBasedOnProblems()
				this.updateButtonStates()
				this.updateColors()
			} catch (error) {
				console.error("Ошибка при получении списка проблем:", error)
			}
		},

		/** Какие кнопки включены и как (автопростой или нет) - чтобы замечать изменения снаружи. */
		activeProblemsSignature() {
			return (this.getDownTimers || [])
				.filter(problem => problem.point_active === "включен")
				.map(problem => `${problem.id}:${problem.auto_dt_not_click ? 1 : 0}`)
				.join(",")
		},

		/**
		 * Периодический опрос кнопок: список перечитывается всегда (цвета и таймеры на карточках
		 * идут из store), а состояние экрана пересчитывается только если набор включённых кнопок
		 * изменился - чтобы не сбрасывать то, что оператор делает сейчас.
		 * @async
		 * @returns {Promise<void>}
		 */
		async refreshProblemsFromServer() {
			try {
				await this.$store.dispatch(
					"getProblemListByArea/fetchProblemListByArea",
					{
						areaId: this.$route.params.id,
					},
				)
				const signature = this.activeProblemsSignature()
				if (signature === this.activeProblemsKey) return
				this.activeProblemsKey = signature
				this.updateStateBasedOnProblems()
				this.updateButtonStates()
				this.updateColors()
			} catch (error) {
				console.error("Ошибка при опросе списка проблем:", error)
			}
		},

		/**
		 * Получает список проблем
		 * @async
		 * @returns {Promise<any>}
		 */
		async fetchProblemList() {
			return this.$store.dispatch(
				"operatorWorkplaceActions/fetchProblemListByAreaRaw",
				{
					point_id: this.$route.params.id,
				},
			)
		},

		/**
		 * Обновляет состояние на основе проблем
		 * @returns {void}
		 */
		updateStateBasedOnProblems() {
			const hasActivePoint = this.getDownTimers.some(
				problem => problem.point_active === "включен",
			)
			const hasMaintenance = this.getDownTimers.some(
				problem => problem.maitanence_status === true,
			)

			if (hasActivePoint) {
				this.currentState = "waiting"
				this.clickDownTimeStatus = true
				this.mainShowFieldStatus = true
			} else {
				this.clickDownTimeStatus = false
				this.mainShowFieldStatus = false
			}

			this.showButtons = this.getDownTimers.some(
				el => el.point_active === "включен" && el.maitanence_status === "true",
			)
		},

		/**
		 * Обновляет состояния кнопок
		 * @returns {void}
		 */
		updateButtonStates() {
			let disableButton0 = false
			let activeButton1 = false
			let disableButton1 = this.showButtons

			for (const problem of this.getDownTimers) {
				if (problem.maintence_status_wait === "wait") {
					disableButton0 = true
					disableButton1 = false
					activeButton1 = true
				}
				if (problem.maintence_status_wait === "start") {
					this.showButtons = false
					break
				}
			}

			this.buttons[0].active = this.showButtons
			this.buttons[0].disabled = disableButton0
			this.buttons[1].disabled = disableButton1
			this.buttons[1].active = activeButton1
		},

		/**
		 * Обновляет цвета
		 * @returns {void}
		 */
		updateColors() {
			this.colors = this.getDownTimers.map(problem => ({
				bgColor: problem.point_active === "выключен" ? "#D1D1D1" : "#2D2D2D",
				textColor: problem.point_active === "выключен" ? "#000000" : "#cc0606",
			}))
		},
		/**
		 * Изменяет статус кнопки
		 * @param {number} index - Индекс
		 * @param {any} problem - Проблема
		 * @param {boolean} fromAutoDowntime - Открытие из диалога авто-простоя
		 * @returns {void}
		 */
		changeStatusButton(index, problem, fromAutoDowntime = false) {
			if (
				this.statusWorkBatch === 0 &&
				problem.point_active === "выключен" &&
				this.statusWorkBatchNextArticle !== 0
			) {
				this.$toast.error("Для фиксации простоя начните наработку!")
			} else {
				const isCurrentlyDisabled = this.colors[index].bgColor === "#D1D1D1"
				this.updateColor(index, isCurrentlyDisabled)

				this.showTimer = isCurrentlyDisabled
				if (!this.showTimer) {
					this.isIncidentTimeDisabled = false
				}
				if (!this.showTimer) {
					this.beforeDestroy()
					this.timer = 0
					this.playSoundDownTime = false
					this.statusShowFields = "неизвестно"
					this.rootCause = ""
					this.problemDescription = ""
					this.shortTermActions = ""
					this.mainShowFieldStatus = false
				}

				if (this.showTimer) {
					this.playSoundDownTime = true
					this.startSoundDownTimeIndication(problem)
					this.mainShowFieldStatus = true

					const isMaintenance =
						problem.maitanence_status === "true" ||
						problem.maitanence_status === true
					if (isMaintenance) {
						this.startTimer()
						this.isIncidentTimeDisabled = fromAutoDowntime === true
						this.isShowDialogRepair = true
						this.getInfoForDialogRepair()
						if (fromAutoDowntime === true) {
							this.statusShowFields = "start_line"
							const start =
								this.lastAutoDowntimeStart ??
								this.autoDowntimeLatestRow?.time_start ??
								this.autoDowntimeLatestRow?.start_interval_time ??
								null
							if (start) {
								this.setIncidentTimeFromValue(start)
							} else {
								this.setIncidentTimeFromValue(new Date())
							}
						} else {
							this.setIncidentTimeFromValue(new Date())
						}
					} else {
						this.isShowDialogCommentsDowntime = true
					}
				}
				this.saveProblem = problem

				localStorage.setItem("saveProblemId", JSON.stringify(problem.id))
				this.changeStatusByProblem()
			}
		},
		/**
		 * Изменяет статус по проблеме
		 * @async
		 * @returns {Promise<void>}
		 */
		async changeStatusByProblem() {
			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/changeStatusByProblem",
					{
						id: this.saveProblem.id,
						status: this.showTimer ? "включен" : "выключен",
						showTimer:
							this.showTimer &&
							(this.saveProblem.maitanence_status === "true" ||
								this.saveProblem.maitanence_status === true),
					},
				)
				this.problemListByArea()
				this.buttons[0].disabled = false
				this.buttons[1].active = false
				if (!this.isIncidentTimeDisabled) {
					this.maintProblem()
				}
				this.historyGetArea()
				if (
					this.saveProblem.maitanence_status === "true" ||
					this.saveProblem.maitanence_status === true
				) {
					this.clickDownTimeStatus = true
					this.selectedProblem = this.saveProblem
					this.currentState = "repairing"
				} else {
					this.clickDownTimeStatus = false
					this.selectedProblem = null
				}
			} catch (error) {
				console.error("Ошибка при изменении статуса проблемы:", error)
			}
		},
		/**
		 * Устанавливает время возникновения простоя из даты.
		 * @param {Date|string} value
		 * @returns {void}
		 */
		setIncidentTimeFromValue(value) {
			const d = value instanceof Date ? value : new Date(value)
			if (!Number.isFinite(d.getTime())) return
			this.currentHours = String(d.getHours()).padStart(2, "0")
			this.currentMinutes = String(d.getMinutes()).padStart(2, "0")
			this.currentDay = String(d.getDate()).padStart(2, "0")
			this.currentMonth = String(d.getMonth() + 1).padStart(2, "0")
			this.currentYear = d.getFullYear()
		},
		/**
		 * Запускает индикацию звука простоя
		 * @param {any} problem - Проблема
		 * @returns {void}
		 */
		startSoundDownTimeIndication(problem) {
			const initialDelay = Number(problem.kd_melodu) * 60
			const normalInterval = 3

			this.elapsedSeconds = 0
			this.intervalId = setInterval(() => {
				if (!this.playSoundDownTime) {
					clearInterval(this.intervalId)
					this.intervalId = null
					return
				}

				this.elapsedSeconds += 1

				if (this.elapsedSeconds === initialDelay) {
					this.playSound()
				} else if (this.elapsedSeconds > initialDelay) {
					if ((this.elapsedSeconds - initialDelay) % normalInterval === 0) {
						this.playSound()
					}
				}
			}, 1000)
		},
		/**
		 * Проигрывает звук
		 * @returns {void}
		 */
		playSound() {
			const audio = new Audio(
				require("../../../public/sound-project/pisk1.mp3"),
			)
			audio.play()
		},
		/**
		 * Обновляет цвет
		 * @param {number} index - Индекс
		 * @param {boolean} isEnable - Включен ли
		 * @returns {void}
		 */
		updateColor(index, isEnable) {
			this.colors[index] = {
				bgColor: isEnable ? "#2D2D2D" : "#D1D1D1",
				textColor: isEnable ? "#EC0000" : "#000000",
			}
		},
		/**
		 * Закрывает диалог ремонта
		 * @async
		 * @returns {Promise<void>}
		 */
		async closeDialogRepair() {
			try {
				await this.$store.dispatch(
					"operatorWorkplaceActions/cancelMaintProblem",
					{
						id: this.saveProblem.id,
					},
				)
			} catch (error) {
				console.error("Ошибка при отмене обслуживания:", error)
			}
		},
		/**
		 * Подтверждает закрытие
		 * @async
		 * @returns {Promise<void>}
		 */
		confrimClose() {
			this.$store
				.dispatch("operatorWorkplaceActions/cancelMaintProblem", {
					id: this.saveProblem.id,
				})
				.then(() => {})
				.catch(() => {})
		},
	},
	computed: {
		/**
		 * Возвращает статус минимизации
		 * @returns {boolean}
		 */
		...mapGetters("stateDialogSettings", ["getIsMinimized"]),

		/**
		 * Возвращает таймеры простоя
		 * @returns {Array}
		 */
		...mapGetters("getProblemListByArea", ["getDownTimers"]),

		/**
		 * Возвращает данные смены, данные модели работы и данные следующей модели
		 * @returns {Object}
		 */
		...mapGetters("getModelWorkToFixWorkBatchStatus", [
			"getShiftData",
			"getInWorkModelData",
			"getInNextModelData",
		]),
		/**
		 * Возвращает основные данные круга
		 * @returns {Array}
		 */
		...mapGetters("getCircleIteration", ["getCircleMainData"]),

		circleShiftId() {
			return this.getShiftData?.id ?? this.openShiftIdForCircle ?? null
		},

		isShiftTimelineVisible() {
			return this.flagAutoDowntime != null
		},

		isMgc() {
			return BASE_LOCATION === "Jss"
		},

		downtimeTypesForSplit() {
			return DOWNTIME_TYPES || []
		},

		hasUnfilledTypeDowntime() {
			const items = this.unallocatedDowntimesTableItems || []
			return items.some(item => {
				const v = String(item.type_downtime ?? "").trim()
				return v === "" || v === "-" || v === "—"
			})
		},

		hasWorkOrPlannedModels() {
			return (
				(Array.isArray(this.getInWorkModelData) &&
					this.getInWorkModelData.length > 0) ||
				(Array.isArray(this.getInNextModelData) &&
					this.getInNextModelData.length > 0)
			)
		},

		autoDowntimeLatestRow() {
			const rows = Array.isArray(this.shiftTimelineData)
				? this.shiftTimelineData
				: []
			if (!rows.length) return null
			const candidates = rows.filter(row => {
				const timeEndIsNull =
					row.time_end == null &&
					row.end_interval_time == null
				const typeDowntimeIsNull =
					row.type_downtime == null || row.type_downtime === ""
				return timeEndIsNull && typeDowntimeIsNull
			})
			if (!candidates.length) return null

			const toMs = v => {
				const d = new Date(v)
				const ms = d.getTime()
				return Number.isFinite(ms) ? ms : null
			}

			return candidates.reduce((best, cur) => {
				if (!best) return cur
				const bestMs = toMs(best.time_start)
				const curMs = toMs(cur.time_start)
				if (bestMs == null && curMs == null) return best
				if (bestMs == null) return cur
				if (curMs == null) return best
				return curMs > bestMs ? cur : best
			}, null)
		},

		shouldShowAutoDowntimeButton() {
			const row = this.autoDowntimeLatestRow
			return (
				this.isShiftTimelineVisible &&
				this.hasWorkOrPlannedModels &&
				row != null
			)
		},

		autoDowntimeOptions() {
			const items = Array.isArray(this.getDownTimers) ? this.getDownTimers : []
			const toMs = value => {
				if (!value) return null
				const d = new Date(value)
				const ms = d.getTime()
				return Number.isFinite(ms) ? ms : null
			}
			const getStartMs = p =>
				toMs(p?.time_start) ??
				toMs(p?.timeStart) ??
				toMs(p?.start_interval_time) ??
				toMs(p?.start_interval) ??
				null

			return [...items]
				.sort((a, b) => {
					const aMs = getStartMs(a)
					const bMs = getStartMs(b)
					if (aMs == null && bMs == null) return 0
					if (aMs == null) return 1
					if (bMs == null) return -1
					return bMs - aMs
				})
				.map((p, idx) => ({
					key: String(p?.id ?? `idx-${idx}`),
					title: p?.title ?? `Простой #${idx + 1}`,
					raw: p,
				}))
		},
		autoDowntimeVisibleOptions() {
			return this.autoDowntimeOptions
		},
		autoDowntimeDialogTriggerKey() {
			const row = this.autoDowntimeLatestRow
			if (!row) return null
			return String(
				row.id ??
					row.start_interval_time ??
					row.start_interval ??
					row.time_start ??
					"unknown",
			)
		},
		/**
		 * Проверяет валидность формы
		 * @returns {boolean}
		 */
		isFormValid() {
			return (
				this.problemDescription !== "" &&
				this.shortTermActions !== "" &&
				this.rootCause !== "" &&
				this.statusShowFields === "start_line"
			)
		},
		/**
		 * Возвращает имя маршрута
		 * @returns {string}
		 */
		routerName() {
			return this.$route.name
		},
		/**
		 * Возвращает ID области
		 * @returns {any}
		 */
		navigateAreaId() {
			return localStorage.getItem("areaId")
		},
		/**
		 * Возвращает ID области
		 * @returns {number}
		 */
		areaId() {
			return Number(this.$route.params.id)
		},
		/**
		 * Возвращает текущую метку
		 * @returns {string}
		 */
		currentLabel() {
			if (this.statusShowFields === "repair") {
				return "Ожидание дежурного"
			} else if (this.statusShowFields === "end_repair") {
				return "Идет ремонт"
			} else if (this.statusShowFields === "start_line") {
				return "Запуск линии после аварии"
			}
			return ""
		},

		/**
		 * Фильтрует статус обслуживания
		 * @returns {any}
		 */
		filterMaitanenceStatus() {
			return this.getDownTimers.find(problem => problem.maintence_status_wait)
		},
		/**
		 * Проверяет показ таймера
		 * @returns {boolean}
		 */
		isShowTimer() {
			return this.getDownTimers.some(problem => problem.show_timer)
		},
	},
	watch: {
		isShowDialogRepair(newVal) {
			if (newVal) {
				this.isAutoDowntimeDialogOpen = false
			}
		},
		isIncidentTimeDisabled(newVal) {
			const routeId = this.$route.params.id
			const key = `isIncidentTimeDisabled_${routeId}`
			if (newVal) {
				localStorage.setItem(key, "true")
			} else {
				localStorage.removeItem(key)
			}
		},
		/**
		 * Наблюдатель за таймерами простоя
		 * @param {Array} newTimers - Новые таймеры
		 */
		getDownTimers: {
			immediate: true,
			handler(newTimers) {
				if (Array.isArray(newTimers)) {
					this.colors = newTimers.map(problem => ({
						bgColor:
							problem.point_active === "выключен" ? "#D1D1D1" : "#2D2D2D",
						textColor:
							problem.point_active === "выключен" ? "#000000" : "#cc0606",
					}))
				}
			},
		},
		/**
		 * Наблюдатель за параметром ID маршрута
		 * @param {any} next - Следующее значение
		 * @param {any} prev - Предыдущее значение
		 */
		"$route.params.id"(next, prev) {
			if (next !== prev) {
				this.getModelWork()
				this.updateStatusActivityArea()
				this.getAreaIdTitle()
			}
		},

		shouldShowAutoDowntimeButton: {
			immediate: true,
			handler(shouldOpen) {
				if (!shouldOpen) return
				if (this.isShowDialogRepair) return
				if (this.isAutoDowntimeDialogOpen) return

				const key = this.autoDowntimeDialogTriggerKey
				if (!key) return
				if (this.lastAutoDowntimeDialogKeyShown === key) return

				this.lastAutoDowntimeDialogKeyShown = key
				this.openAutoDowntimeDialog()
			},
		},
		getShiftData: {
			immediate: false,
			handler(shiftData) {
				if (shiftData?.id && this.flagAutoDowntime != null) {
					this.fetchShiftTimelineData()
					this.setupShiftTimelinePolling()
				}
			},
		},
	},
}
</script>

<style scoped>
.unallocated-downtimes-dialog-root >>> .base-dialog {
	z-index: 9997;
}
.unallocated-downtimes-dialog-root >>> tr.unallocated-row--unfilled-type {
	background-color: rgba(198, 40, 40, 0.12);
}
</style>
