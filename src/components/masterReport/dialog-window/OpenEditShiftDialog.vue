<template>
	<div>
		<!-- Основное модальное окно -->
		<BaseDialog v-model="isLocalDialogVisible" :width="600" :max-width="700">
			<template #header>
				<div>
					<span>{{ dialogTitle }}</span>
				</div>
			</template>

			<template #default>
				<v-form>
					<v-row dense>
						<v-col>
							<div class="text-left">
								<span class="font-weight-bold">Дата:</span>
							</div>
							<CalenarDate
								class="mt-2"
								v-model="localDate"
								:dateLabel="dateStr"
							/>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col>
							<div class="text-left">
								<span class="font-weight-bold">Мастер:</span>
							</div>
							<v-autocomplete
								outlined
								dense
								class="mt-2"
								no-data-text="Список пуст"
								:items="mastersList"
								item-text="full_name"
								item-value="id"
								v-model="localMaster"
								label="Выберите мастера"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense v-if="!getLocations && isCreateMode">
						<v-col>
							<div class="text-left">
								<span class="font-weight-bold">Оператор:</span>
							</div>
							<v-autocomplete
								outlined
								dense
								class="mt-2"
								no-data-text="Список пуст"
								:items="mastersList"
								item-text="full_name"
								item-value="id"
								v-model="localOperator"
								label="Выберите оператора"
							></v-autocomplete>
						</v-col>
					</v-row>

					<v-row dense>
						<v-col>
							<div class="text-left">
								<span class="font-weight-bold">Смена:</span>
							</div>
							<v-autocomplete
								outlined
								dense
								class="mt-2"
								v-model="localShift"
								:items="shifts"
								item-value="value"
								item-text="text"
								label="Выберите смену"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col>
							<div class="text-left">
								<span class="font-weight-bold">Время смены:</span>
							</div>

							<v-text-field
								v-if="!getLocations"
								outlined
								dense
								v-model="localTimeShift"
								label="Введите время смены, минуты"
								:disabled="isScheduleBound"
								:hint="scheduleHint"
								:persistent-hint="isScheduleBound"
							></v-text-field>

							<v-autocomplete
								v-if="getLocations"
								:items="['480', '720']"
								item-value="value"
								item-text="text"
								label="Выберите время смены, минуты"
								v-model="localTimeShift"
								outlined
								dense
								:disabled="isScheduleBound"
								:hint="scheduleHint"
								:persistent-hint="isScheduleBound"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col>
							<div class="text-left">
								<span class="font-weight-bold">Количество персонала:</span>
							</div>
							<v-text-field
								outlined
								dense
								class="mt-2"
								v-model="localPersonalQnt"
								label="Введите количество персонала"
							></v-text-field>
						</v-col>
					</v-row>
				</v-form>
			</template>

			<template #footer>
				<div class="d-flex justify-end">
					<v-btn
						class="white--text mr-2"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="closeDialog()"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="openingShift()"
						:disabled="isSaveDisabled"
					>
						сохранить
					</v-btn>
				</div>
			</template>
		</BaseDialog>

		<BaseDialog v-model="prevModel" :width="800" :max-width="900">
			<template #header>
				<div>
					<span>Список моделей из предыдущей смены</span>
				</div>
			</template>

			<template #default>
				<v-card-text>
					<v-container fluid>
						<v-row>
							<v-col
								v-for="model in getPreviosShiftModelsData"
								:key="model.article"
								cols="12"
								sm="6"
								md="4"
								lg="3"
							>
								<v-card
									class="pa-3 text-center"
									:elevation="selectedModels.includes(model.id) ? 8 : 2"
									:style="{
										border: selectedModels.includes(model.id)
											? '2px solid #718896'
											: 'none',
									}"
									@click="toggleModelSelection(model.id)"
									style="cursor: pointer"
								>
									<div class="font-weight-bold">{{ model.model }}</div>
									<div class="text-caption text-grey mt-1">
										Артикул: {{ model.article }}
									</div>
								</v-card>
							</v-col>
						</v-row>
					</v-container>
				</v-card-text>
			</template>

			<template #footer>
				<v-card-actions class="justify-end">
					<v-btn
						color="#2d2d2d"
						class="white--text"
						small
						@click="prevModel = false"
					>
						Закрыть
					</v-btn>
					<v-btn
						color="#718896"
						class="white--text"
						small
						@click="transferSelectedModels"
					>
						Перенести
					</v-btn>
				</v-card-actions>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
/**
 * Компонент модального окна для открытия новой смены или редактирования существующей.
 * Поддерживает выбор даты, мастера, смены, времени смены и количества персонала.
 * В случае, если активен флаг "18 Way" (специфическая логика для определённого участка),
 * открывается дополнительное модальное окно для выбора моделей из предыдущей смены.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import CalenarDate from "@/components/CalendarLine.vue";
import {
    accentBackground,
    buttonCanselBackground,
    cardBackground,
} from "@/constans/colors.js";
import { mapGetters } from "vuex";
import { BASE_LOCATION } from "@/config/appEnv";

export default {
	name: "ShiftDialog",
	/**
	 * Список внешних компонентов используемых в шаблоне.
	 */
	components: {
		BaseDialog,
		CalenarDate,
	},
	/**
	 * Входные параметры (props) компонента.
	 *
	 * @prop {boolean} isOpenShifDialog - Управляет видимостью основного модального окна. Используется с .sync.
	 * @prop {Array} modelToPrevShift - Массив моделей из предыдущей смены (в настоящее время не используется напрямую).
	 * @prop {Array} mastersList - Список мастеров для выбора в автокомплите. Каждый элемент должен содержать `id` и `full_name`.
	 * @prop {Object} date - Объект даты (обычно Date или dayjs), передаваемый в календарь.
	 * @prop {string|number} master - ID выбранного мастера.
	 * @prop {string} shift - Номер смены.
	 * @prop {string} timeShift - Продолжительность смены в минутах (ожидается '480' или '720').
	 * @prop {string} personalQnt - Количество персонала на смене.
	 * @prop {string} dialogTitle - Заголовок модального окна.
	 * @prop {string} dateStr - Строка с форматированной датой для отображения в календаре.
	 * @prop {boolean} [flag18Way=false] - Флаг, указывающий на специфическую логику обработки смены (например, для зоны 18 Way).
	 */
	props: {
		isOpenShifDialog: {
			type: Boolean,
			required: true,
		},
		modelToPrevShift: {
			type: Array,
			default: () => [],
		},
		mastersList: {
			type: Array,
			default: () => [],
		},
		date: {
			type: Object,
			default: () => ({}),
		},
		master: {
			type: [String, Number],
			required: true,
		},
		shift: {
			type: String,
			required: true,
		},
		timeShift: {
			type: String,
			required: true,
		},
		personalQnt: {
			type: String,
			required: true,
		},
		operator: {
			type: [String, Number, null],
			default: null,
		},
		isCreateMode: {
			type: Boolean,
			default: false,
		},
		dialogTitle: {
			type: String,
			required: true,
		},
		dateStr: {
			type: String,
			required: true,
		},
		flag18Way: Boolean,
		// Смена под графиком смен: время взято из графика и руками не меняется.
		// scheduleRange - границы по графику для подсказки, например "08:00–16:00".
		isScheduleBound: {
			type: Boolean,
			default: false,
		},
		scheduleRange: {
			type: String,
			default: "",
		},
		/** Участок SNAP_AREA_ID — после переноса моделей открыть ShiftInterfaceCopy */
		isSnapArea: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
			isLocalDialogVisible: this.isOpenShifDialog,
			localDate: this.date,
			localMaster: this.master,
			localShift: this.shift,
			localTimeShift: this.timeShift,
			localPersonalQnt: this.personalQnt,
			localOperator: this.operator,
			prevModel: false,
			selectedModels: [],
			// Статические данные
			shifts: [
				{ value: "1", text: "Смена 1" },
				{ value: "2", text: "Смена 2" },
				{ value: "3", text: "Смена 3" },
			],
			// Цвета
			accentBackground,
			buttonCanselBackground,
			cardBackground,
		}
	},
	/**
	 * Вычисляемые свойства компонента.
	 *
	 * @computed
	 * @property {boolean} getFlag18Way - Получает флаг 18 Way из Vuex-геттера 'getAreaTitle/getFlag18Way'.
	 * @property {Array} getPreviosShiftModelsData - Массив моделей из предыдущей смены из геттера 'getPreviosModelShift/getPreviosShiftModelsData'.
	 * @property {number} getModelId - ID созданной смены из геттера 'addShift2Area/getModelId'.
	 * @property {boolean} isSaveDisabled - Отключает кнопку "Сохранить", если не все обязательные поля заполнены корректно.
	 *   Требуется: дата, мастер, смена, количество персонала и время смены должно быть '480' или '720'.
	 */
	computed: {
		...mapGetters("getAreaTitle", ["getFlag18Way"]),
		...mapGetters("getPreviosModelShift", [
			"getPreviosShiftModelsData",
			"getPreviosShiftDataH",
		]),
		...mapGetters("addShift2Area", ["getModelId"]),
		scheduleHint() {
			if (!this.isScheduleBound) return ""
			return (
				"Время смены взято из графика смен" +
				(this.scheduleRange ? ` (${this.scheduleRange})` : "") +
				" и вручную не меняется"
			)
		},
		getLocations() {
			return BASE_LOCATION === "Bor"
		},
		isSaveDisabled() {
			const operatorValid =
				this.getLocations || !this.isCreateMode || Boolean(this.localOperator)
			return !(
				this.localDate &&
				this.localMaster &&
				this.localShift &&
				this.localPersonalQnt &&
				operatorValid
			)
		},
	},

	/**
	 * Наблюдатели (watchers) за изменениями пропсов и локальных данных.
	 *
	 * @watch
	 * - `isOpenShifDialog` → синхронизирует локальное состояние видимости.
	 * - `isLocalDialogVisible` → эмитит обновление пропса и при открытии окна с заголовком "Открытие новой смены"
	 *   запрашивает данные о зоне через `getAreaTitle/fetchAreaTitle`.
	 * - `master`, `shift`, `timeShift`, `personalQnt` → синхронизируют локальные значения при изменении пропсов.
	 */
	watch: {
		isOpenShifDialog(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:isOpenShifDialog", newVal)
			if (newVal && this.dialogTitle === "Открытие новой смены") {
				this.$store.dispatch("getAreaTitle/fetchAreaTitle", {
					areaId: this.$route.params.id,
				})
			}
		},
		master(newValue) {
			this.localMaster = newValue
		},
		shift(newValue) {
			this.localShift = newValue
		},
		timeShift(newValue) {
			this.localTimeShift = newValue
		},
		personalQnt(newValue) {
			this.localPersonalQnt = newValue
		},
		operator(newValue) {
			this.localOperator = newValue
		},
	},

	/**
	 * Методы компонента.
	 */
	methods: {
		/**
		 * Закрывает основное модальное окно.
		 */
		closeDialog() {
			this.isLocalDialogVisible = false
		},

		/**
		 * Обрабатывает нажатие кнопки "Сохранить".
		 * Если флаг 18 Way активен — загружает модели из предыдущей смены и открывает окно выбора.
		 * Иначе — эмитит событие `openingShift` с данными смены.
		 *
		 * @async
		 * @throws {Error} В случае ошибки при загрузке моделей предыдущей смены.
		 */
		async openingShift() {
			if (this.getFlag18Way) {
				try {
					await this.$store.dispatch(
						"getPreviosModelShift/fetchPreviosModelShift",
						{
							areaId: this.$route.params.id,
						}
					)

					if (
						this.getPreviosShiftModelsData &&
						this.getPreviosShiftModelsData.length > 0
					) {
						const payload = {
							date: this.localDate,
							master_id: this.localMaster,
							id_operator_jss: this.getLocations ? null : this.localOperator,
							shift: this.localShift,
							time_shift: this.localTimeShift,
							quantity_personnel: this.localPersonalQnt,
						}
						await this.$store.dispatch("addShift2Area/openShiftEdit", {
							areaId: this.$route.params.id,
							payloadForm: payload,
						})
						this.prevModel = true
						this.selectedModels = []
					} else {
						const payload = {
							date: this.localDate,
							master_id: this.localMaster,
							id_operator_jss: this.getLocations ? null : this.localOperator,
							shift: this.localShift,
							time_shift: this.localTimeShift,
							quantity_personnel: this.localPersonalQnt,
						}
						this.$emit("openingShift", payload)
					}
				} catch (error) {
					console.error("Ошибка загрузки моделей предыдущей смены:", error)
				}
			} else {
				const payload = {
					date: this.localDate,
					master_id: this.localMaster,
					id_operator_jss: this.getLocations ? null : this.localOperator,
					shift: this.localShift,
					time_shift: this.localTimeShift,
					quantity_personnel: this.localPersonalQnt,
				}
				this.$emit("openingShift", payload)
			}
		},

		toggleModelSelection(modelId) {
			const index = this.selectedModels.indexOf(modelId)
			if (index === -1) {
				this.selectedModels.push(modelId)
			} else {
				this.selectedModels.splice(index, 1)
			}
		},

		/**
		 * Переносит выбранные модели в новую смену.
		 * 1. Создаёт новую смену через `addShift2Area/openShiftEdit`.
		 * 2. Получает ID созданной смены (`getModelId`).
		 * 3. Передаёт выбранные модели через `insertPreviosModelShift/fetchInsertPreviosModelShift`.
		 * 4. Перенаправляет пользователя на страницу интерфейса смены.
		 *
		 * @async
		 * @throws {Error} При ошибках создания смены или вставки моделей.
		 */
		async transferSelectedModels() {
			try {
				const insertPayload = {
					id_shift: this.getModelId,
					model_arr: this.selectedModels,
					data_h: this.getPreviosShiftDataH,
				}

				await this.$store.dispatch(
					"insertPreviosModelShift/fetchInsertPreviosModelShift",
					insertPayload
				)

				const base = this.isSnapArea
					? "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterfaceCopy"
					: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface"
				this.$router.push(`${base}/${this.getModelId}`)
			} catch (error) {
				console.log(this.getModelId, "<--- id смены")
				this.$toast.error("Ошибка переноса моделей")
			} finally {
				this.prevModel = false
			}
		},
	},

	created() {},
}
</script>
