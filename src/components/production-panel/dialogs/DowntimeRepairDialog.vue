<template>
	<div>
		<BaseDialog :value="value" width="900px" @input="onOverlayInput">
			<template #header>
				<span>Ремонт</span>
			</template>

			<div v-if="showTimer" class="downtime-repair-dialog__timer-sheet">
				<span class="mr-2">{{ currentLabel }}:</span>
				<span>{{ formatTime(localTimer) }} мин.</span>
			</div>

			<div v-if="showDutyButtons" class="downtime-repair-dialog__duty-buttons">
				<button
					type="button"
					class="pp-button"
					:class="{ 'pp-button--active': isDutyButtonActive(0) }"
					:disabled="isDutyButtonDisabled(0)"
					@click="onDutyButtonClick(0)"
				>
					Дежурный приступил к ремонту
				</button>
				<button
					type="button"
					class="pp-button"
					:class="{ 'pp-button--active': isDutyButtonActive(1) }"
					:disabled="isDutyButtonDisabled(1)"
					@click="onDutyButtonClick(1)"
				>
					ОКОНЧАНИЕ РЕМОНТА
				</button>
			</div>

			<div class="downtime-repair-dialog__section">
				<div class="downtime-repair-dialog__section-label">Время возникновения:</div>
				<div
					ref="timeFieldsContainer"
					class="downtime-repair-dialog__time-fields"
					:class="{ 'has-error': isIncidentTimeInvalid }"
				>
					<label>
						Ч.
						<input
							v-model.number="localCurrentHours"
							type="number"
							:disabled="incidentTimeDisabled"
							@input="validateIncidentTime"
						/>
					</label>
					<label>
						М.
						<input
							v-model.number="localCurrentMinutes"
							type="number"
							:disabled="incidentTimeDisabled"
							@input="validateIncidentTime"
						/>
					</label>
					<label>
						Д.
						<input
							v-model.number="localCurrentDay"
							type="number"
							:disabled="incidentTimeDisabled"
							@input="validateIncidentTime"
						/>
					</label>
					<label>
						М.
						<input
							v-model.number="localCurrentMonth"
							type="number"
							:disabled="incidentTimeDisabled"
							@input="validateIncidentTime"
						/>
					</label>
					<label>
						Г.
						<select
							v-model.number="localCurrentYear"
							:disabled="incidentTimeDisabled"
							@change="validateIncidentTime"
						>
							<option v-for="y in availableYears" :key="y" :value="y">{{ y }}</option>
						</select>
					</label>
				</div>
				<p v-if="isIncidentTimeInvalid" class="downtime-repair-dialog__error">
					Введённые дата и время не могут быть позже текущих!
				</p>
			</div>

			<CollapsibleSection title="Заполняется оператором" :default-open="true" header-text-color="#ffffff">
				<div class="downtime-repair-dialog__row">
					<label class="downtime-repair-dialog__field">
						<span>Добавить оборудование:</span>
						<select
							v-model="localEquipment"
							:class="{ 'has-error': highlightedFields.equipment }"
							@change="clearFieldHighlight('equipment')"
						>
							<option value="">—</option>
							<option v-for="eq in equipmentsListStruct" :key="eq.id" :value="eq.id">
								{{ eq.prod_equipment_title }}
							</option>
						</select>
					</label>
					<label class="downtime-repair-dialog__field">
						<span>Открыл наряд заказ:</span>
						<select
							v-model="localWorker"
							:class="{ 'has-error': highlightedFields.worker }"
							@change="clearFieldHighlight('worker')"
						>
							<option value="">—</option>
							<option v-for="w in workers" :key="w.id" :value="w.id">
								{{ w.fullname }}
							</option>
						</select>
					</label>
					<label class="downtime-repair-dialog__field downtime-repair-dialog__field--narrow">
						<span>Выбор смены:</span>
						<select
							v-model.number="localShiftValue"
							:class="{ 'has-error': highlightedFields.shift }"
							@change="clearFieldHighlight('shift')"
						>
							<option :value="null">—</option>
							<option
								v-for="s in shiftNumbers"
								:key="s.shiftValue"
								:value="s.shiftValue"
							>
								{{ s.shift }}
							</option>
						</select>
					</label>
				</div>

				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Описание проблемы:</span>
					<textarea
						v-model="localProblemDescription"
						rows="2"
						:class="{ 'has-error': highlightedFields.problemDescription }"
						@input="clearFieldHighlight('problemDescription')"
					></textarea>
				</label>

				<div class="downtime-repair-dialog__row">
					<label class="downtime-repair-dialog__field">
						<span>Укажите состояние линии на момент аварии:</span>
						<select
							v-model="localDowntimeValue"
							:class="{ 'has-error': highlightedFields.downtimeValue }"
							@change="clearFieldHighlight('downtimeValue')"
						>
							<option value="">—</option>
							<option v-for="opt in lineStatusOptions" :key="opt.value" :value="opt.value">
								{{ opt.title }}
							</option>
						</select>
					</label>
					<label class="downtime-repair-dialog__field">
						<span>Продукция:</span>
						<input
							v-model="localModelGlass"
							type="text"
							:class="{ 'has-error': highlightedFields.modelGlass }"
							@input="clearFieldHighlight('modelGlass')"
						/>
					</label>
				</div>
			</CollapsibleSection>

			<CollapsibleSection
				v-if="showDutyFields"
				title="Заполняется дежурным"
				:default-open="false"
				header-text-color="#ffffff"
			>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Количество человек:</span>
					<input
						v-model.number="localHumanQnt"
						type="number"
						:class="{ 'has-error': highlightedFields.humanQnt }"
						@input="clearFieldHighlight('humanQnt')"
					/>
				</label>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Трудозатраты (человеко-часы):</span>
					<input
						v-model.number="localHumanHours"
						type="number"
						:class="{ 'has-error': highlightedFields.humanHours }"
						@input="clearFieldHighlight('humanHours')"
					/>
				</label>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Корневая причина:</span>
					<textarea
						v-model="localRootCause"
						rows="2"
						:class="{ 'has-error': highlightedFields.rootCause }"
						@input="clearFieldHighlight('rootCause')"
					></textarea>
				</label>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Краткосрочные действия:</span>
					<textarea
						v-model="localShortTermActions"
						rows="2"
						:class="{ 'has-error': highlightedFields.shortTermActions }"
						@input="clearFieldHighlight('shortTermActions')"
					></textarea>
				</label>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Неисправность:</span>
					<textarea
						v-model="localMalfunction"
						rows="2"
						:class="{ 'has-error': highlightedFields.malfunction }"
						@input="clearFieldHighlight('malfunction')"
					></textarea>
				</label>
			</CollapsibleSection>

			<CollapsibleSection
				v-if="showDutyFields"
				title="Используемые материалы"
				:default-open="false"
				header-text-color="#ffffff"
			>
				<div
					v-for="(part, index) in localUsedParts"
					:key="index"
					class="downtime-repair-dialog__parts-row"
				>
					<label class="downtime-repair-dialog__field">
						<span>SAP номер:</span>
						<input
							v-model.number="part.sapNumber"
							type="number"
							:class="{ 'has-error': highlightedFields[`sapNumber_${index}`] }"
							@input="clearFieldHighlight(`sapNumber_${index}`)"
						/>
					</label>
					<label class="downtime-repair-dialog__field">
						<span>Наименование:</span>
						<input
							v-model="part.name"
							type="text"
							:class="{ 'has-error': highlightedFields[`name_${index}`] }"
							@input="clearFieldHighlight(`name_${index}`)"
						/>
					</label>
					<label class="downtime-repair-dialog__field">
						<span>Количество запчастей шт.:</span>
						<input
							v-model.number="part.value"
							type="number"
							:class="{ 'has-error': highlightedFields[`value_${index}`] }"
							@input="clearFieldHighlight(`value_${index}`)"
						/>
					</label>
					<button
						type="button"
						class="downtime-repair-dialog__delete-part"
						aria-label="Удалить материал"
						@click="deletePartsGroup(index)"
					>
						&#128465;
					</button>
				</div>
				<div class="downtime-repair-dialog__parts-add">
					<button type="button" class="pp-button pp-button--secondary" @click="addUsedParts">
						Добавить материал
					</button>
				</div>
			</CollapsibleSection>

			<CollapsibleSection
				v-if="showOeeFields"
				title="Влияние на ОЕЕ / Аварийный брак"
				:default-open="false"
				header-text-color="#ffffff"
			>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Влияние на OEE мин.:</span>
					<input
						v-model.number="localImpactOee"
						type="number"
						:class="{ 'has-error': highlightedFields.impactOee }"
						@input="clearFieldHighlight('impactOee')"
					/>
				</label>
				<label class="downtime-repair-dialog__field downtime-repair-dialog__field--wide">
					<span>Аварийный брак шт.:</span>
					<input
						v-model.number="localEmergencyMarriage"
						type="number"
						:class="{ 'has-error': highlightedFields.emergencyMarriage }"
						@input="clearFieldHighlight('emergencyMarriage')"
					/>
				</label>
			</CollapsibleSection>

			<template #footer>
				<button type="button" class="pp-button pp-button--secondary" @click="requestClose">
					ОТМЕНИТЬ
				</button>
				<button
					type="button"
					class="pp-button pp-button--primary"
					:disabled="!isFormValid || isIncidentTimeInvalid"
					@click="handleSaveClick"
				>
					запустить в поток и деактивировать простой
				</button>
			</template>
		</BaseDialog>

		<!-- Подтверждение закрытия -->
		<BaseDialog
			:value="isConfirmCloseOpen"
			width="480px"
			@input="isConfirmCloseOpen = false"
		>
			<template #header>
				<span>Подтвердить закрытие окна?</span>
			</template>
			<template #footer>
				<button
					type="button"
					class="pp-button pp-button--secondary"
					@click="isConfirmCloseOpen = false"
				>
					ОТМЕНИТЬ
				</button>
				<button type="button" class="pp-button pp-button--primary" @click="confirmClose">
					ПОДТВЕРДИТЬ
				</button>
			</template>
		</BaseDialog>

		<!-- Незаполненные поля -->
		<BaseDialog
			:value="isEmptyFieldsDialogOpen"
			width="520px"
			@input="isEmptyFieldsDialogOpen = false"
		>
			<template #header>
				<span>Информация о незаполненных полях</span>
			</template>
			<p class="downtime-repair-dialog__error">У вас есть незаполненные поля:</p>
			<ul class="downtime-repair-dialog__empty-list">
				<li v-for="(field, index) in emptyFields" :key="index">{{ field }}</li>
			</ul>
			<p><strong>Вы уверены, что хотите запустить линию в поток?</strong></p>
			<template #footer>
				<button
					type="button"
					class="pp-button pp-button--secondary"
					@click="isEmptyFieldsDialogOpen = false"
				>
					Отмена
				</button>
				<button type="button" class="pp-button pp-button--primary" @click="confirmSave">
					Подтвердить
				</button>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
/**
 * @fileoverview Основной диалог ремонта простоя (`ProductionPanel`, план — пункт 10c). Перенос
 * `DialogRepair.vue` из старого `OperatorWorkPlace.vue`: конечный автомат стадий ремонта
 * (`repair` → `end_repair` → `start_line`), двухэтапные кнопки дежурного, валидация
 * обязательных полей (разная на разных стадиях) с диалогом «незаполненные поля»,
 * подтверждение закрытия, и **черновик формы в localStorage** — переживает перезагрузку
 * страницы (подтверждено пользователем как важное поведение, переносим как есть).
 *
 * «Глупый» относительно Vuex — все действия (смена статуса простоя, смена стадии,
 * сохранение) эмитятся наверх в `ProductionPanel.vue`, который и дёргает vuex-экшены
 * (пункт 10a). Локально этот компонент управляет только вводом формы, её валидацией и
 * персистентностью черновика. Построен поверх общего `BaseDialog.vue` (хост модалок с
 * анимацией появления, уже используется в остальном приложении).
 */
import CollapsibleSection from "../ui-components/CollapsibleSection.vue"
import BaseDialog from "@/components/base-components/BaseDialog.vue"

/** Поля, черновик которых сохраняется в localStorage (простые скаляры) */
const PERSISTED_SCALAR_FIELDS = [
	"localProblemDescription",
	"localShortTermActions",
	"localRootCause",
	"localWorker",
	"localEquipment",
	"localShiftValue",
	"localDowntimeValue",
	"localModelGlass",
	"localMalfunction",
	"localHumanQnt",
	"localHumanHours",
	"localImpactOee",
	"localEmergencyMarriage",
	"localCurrentHours",
	"localCurrentMinutes",
	"localCurrentDay",
	"localCurrentMonth",
	"localCurrentYear",
]

export default {
	/**
	 * @vue-component DowntimeRepairDialog
	 * @description Форма регистрации ремонта простоя (maintenance-простои)
	 */
	name: "DowntimeRepairDialog",
	components: { BaseDialog, CollapsibleSection },

	props: {
		/** @type {boolean} Открыт ли диалог (v-model) */
		value: { type: Boolean, default: false },
		/** @type {string} Текущая стадия ремонта: 'repair' | 'end_repair' | 'start_line' | '' */
		statusShowFields: { type: String, default: "" },
		/** @type {boolean} Показывать ли сверху сводку «стадия + таймер» */
		showTimer: { type: Boolean, default: false },
		/** @type {Array<Object>} Справочник работников ({id, fullname}) */
		workers: { type: Array, default: () => [] },
		/** @type {Array<Object>} Справочник оборудования участка ({id, prod_equipment_title}) */
		equipmentsListStruct: { type: Array, default: () => [] },
		/** @type {string|number} Ключ для черновика в localStorage (обычно id участка) */
		storageKey: { type: [String, Number], required: true },
		/** @type {Date|string|null} Время возникновения для предзаполнения (по умолчанию — сейчас) */
		initialIncidentTime: { type: [Date, String], default: null },
		/** @type {boolean} Заблокированы ли поля времени возникновения (сценарий авто-простоя) */
		incidentTimeDisabled: { type: Boolean, default: false },
	},

	data() {
		return {
			...this.readDraft(),

			isIncidentTimeInvalid: false,
			highlightedFields: {},
			emptyFields: [],
			isEmptyFieldsDialogOpen: false,
			isConfirmCloseOpen: false,

			localTimer: 0,
			timerIntervalId: null,

			shiftNumbers: [
				{ shift: "Смена 1", shiftValue: 1 },
				{ shift: "Смена 2", shiftValue: 2 },
				{ shift: "Смена 3", shiftValue: 3 },
			],
			lineStatusOptions: [
				{ title: "Настройка", value: "Настройка" },
				{ title: "Серия", value: "Серия" },
				{ title: "Прочее", value: "Прочее" },
				{ title: "Ппр", value: "Ппр" },
				{ title: "Развитие", value: "Развитие" },
				{ title: "Переход модель", value: "Переход модель" },
				{ title: "Переход версия", value: "Переход версия" },
			],
		}
	},

	computed: {
		availableYears() {
			const y = new Date().getFullYear()
			return [y, y - 1]
		},

		/** @returns {boolean} Показывать ли кнопки дежурного (repair/end_repair) */
		showDutyButtons() {
			return ["repair", "end_repair"].includes(this.statusShowFields)
		},

		/** @returns {boolean} Показывать ли секции «Заполняется дежурным»/«Материалы» */
		showDutyFields() {
			return ["end_repair", "start_line"].includes(this.statusShowFields)
		},

		/** @returns {boolean} Показывать ли секцию «OEE/Аварийный брак» */
		showOeeFields() {
			return this.statusShowFields === "start_line"
		},

		currentLabel() {
			if (this.statusShowFields === "repair") return "Ожидание дежурного"
			if (this.statusShowFields === "end_repair") return "Идёт ремонт"
			if (this.statusShowFields === "start_line") return "Запуск линии после аварии"
			return ""
		},

		isFormValid() {
			const timeFieldsFilled =
				!Number.isNaN(parseInt(this.localCurrentHours, 10)) &&
				!Number.isNaN(parseInt(this.localCurrentMinutes, 10)) &&
				!Number.isNaN(parseInt(this.localCurrentDay, 10)) &&
				!Number.isNaN(parseInt(this.localCurrentMonth, 10)) &&
				!Number.isNaN(parseInt(this.localCurrentYear, 10))

			return (
				!!this.localWorker &&
				!!this.localProblemDescription &&
				!!this.localShiftValue &&
				timeFieldsFilled &&
				!this.isIncidentTimeInvalid &&
				this.statusShowFields === "start_line"
			)
		},
	},

	watch: {
		value(isOpen) {
			if (isOpen) {
				this.prefillIncidentTime()
				this.startTimer()
			} else {
				this.stopTimer()
			}
		},
		/**
		 * ProductionPanel при переходе на другой участок переиспользует тот же экземпляр
		 * (меняется только :id роута), поэтому и диалог не пересоздаётся - без этого в
		 * форме оставались данные предыдущего участка. Перечитываем черновик нового участка.
		 */
		storageKey() {
			this.applyDraft()
			this.localTimer = 0
		},
		statusShowFields() {
			// Сброс локального счётчика при переходе между стадиями ремонта (как в старом
			// handleButtonClick — «сколько времени в текущей под-стадии»)
			this.localTimer = 0
		},
	},

	created() {
		PERSISTED_SCALAR_FIELDS.forEach(field => {
			this.$watch(field, value => this.saveToLocalStorage(field, value))
		})
		this.$watch(
			"localUsedParts",
			value => this.saveToLocalStorage("localUsedParts", value),
			{ deep: true }
		)
	},

	beforeDestroy() {
		this.stopTimer()
	},

	methods: {
		getFromLocalStorage(key) {
			const fullKey = `${key}_${this.storageKey}`
			const item = localStorage.getItem(fullKey)
			return item ? JSON.parse(item) : null
		},

		saveToLocalStorage(key, value) {
			const fullKey = `${key}_${this.storageKey}`
			if (value !== null && value !== undefined) {
				localStorage.setItem(fullKey, JSON.stringify(value))
			} else {
				localStorage.removeItem(fullKey)
			}
		},

		/**
		 * Черновик формы текущего участка (`storageKey`) из localStorage, пустые значения по
		 * умолчанию для отсутствующих полей.
		 * @returns {Object} значения всех полей формы
		 */
		readDraft() {
			return {
				localImpactOee: this.getFromLocalStorage("localImpactOee") ?? "",
				localEmergencyMarriage: this.getFromLocalStorage("localEmergencyMarriage") ?? "",
				localHumanHours: this.getFromLocalStorage("localHumanHours") ?? null,
				localHumanQnt: this.getFromLocalStorage("localHumanQnt") ?? null,
				localMalfunction: this.getFromLocalStorage("localMalfunction") ?? "",
				localDowntimeValue: this.getFromLocalStorage("localDowntimeValue") ?? "",
				localModelGlass: this.getFromLocalStorage("localModelGlass") ?? "",
				localProblemDescription:
					this.getFromLocalStorage("localProblemDescription") ?? "",
				localShortTermActions: this.getFromLocalStorage("localShortTermActions") ?? "",
				localRootCause: this.getFromLocalStorage("localRootCause") ?? "",
				localWorker: this.getFromLocalStorage("localWorker") ?? "",
				localEquipment: this.getFromLocalStorage("localEquipment") ?? "",
				localShiftValue: this.getFromLocalStorage("localShiftValue") ?? null,
				localUsedParts: this.getFromLocalStorage("localUsedParts") ?? [
					{ sapNumber: "", name: "", value: "" },
				],
				localCurrentHours: this.getFromLocalStorage("localCurrentHours"),
				localCurrentMinutes: this.getFromLocalStorage("localCurrentMinutes"),
				localCurrentDay: this.getFromLocalStorage("localCurrentDay"),
				localCurrentMonth: this.getFromLocalStorage("localCurrentMonth"),
				localCurrentYear: this.getFromLocalStorage("localCurrentYear"),
			}
		},

		/** Перезаливает поля формы черновиком текущего участка и сбрасывает подсветку ошибок */
		applyDraft() {
			Object.assign(this, this.readDraft())
			this.highlightedFields = {}
			this.isIncidentTimeInvalid = false
		},

		/**
		 * Удаляет черновик из localStorage и очищает саму форму - иначе после закрытия окна
		 * поля в памяти оставались заполненными и всплывали при следующем открытии.
		 */
		clearDraft() {
			;[...PERSISTED_SCALAR_FIELDS, "localUsedParts"].forEach(field => {
				localStorage.removeItem(`${field}_${this.storageKey}`)
			})
			this.applyDraft()
		},

		/** Предзаполняет поля времени возникновения — из `initialIncidentTime` или текущим временем */
		prefillIncidentTime() {
			if (this.localCurrentHours != null) return // уже есть черновик — не затираем
			const d = this.initialIncidentTime
				? new Date(this.initialIncidentTime)
				: new Date()
			this.localCurrentHours = String(d.getHours()).padStart(2, "0")
			this.localCurrentMinutes = String(d.getMinutes()).padStart(2, "0")
			this.localCurrentDay = String(d.getDate()).padStart(2, "0")
			this.localCurrentMonth = String(d.getMonth() + 1).padStart(2, "0")
			this.localCurrentYear = d.getFullYear()
		},

		validateIncidentTime() {
			const hours = parseInt(this.localCurrentHours, 10)
			const minutes = parseInt(this.localCurrentMinutes, 10)
			const day = parseInt(this.localCurrentDay, 10)
			const month = parseInt(this.localCurrentMonth, 10) - 1
			const year = parseInt(this.localCurrentYear, 10)
			if ([hours, minutes, day, month, year].some(Number.isNaN)) {
				this.isIncidentTimeInvalid = true
				return
			}
			const userDate = new Date(year, month, day, hours, minutes)
			this.isIncidentTimeInvalid = userDate > new Date()
		},

		clearFieldHighlight(fieldKey) {
			this.$set(this.highlightedFields, fieldKey, false)
		},

		addUsedParts() {
			this.localUsedParts.push({ sapNumber: "", name: "", value: "" })
		},

		deletePartsGroup(index) {
			if (this.localUsedParts.length !== 1) {
				this.localUsedParts.splice(index, 1)
			}
		},

		formatTime(seconds) {
			const minutes = Math.floor(seconds / 60)
			const remaining = seconds % 60
			return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`
		},

		startTimer() {
			this.stopTimer()
			this.timerIntervalId = setInterval(() => {
				this.localTimer++
			}, 1000)
		},

		stopTimer() {
			if (this.timerIntervalId) {
				clearInterval(this.timerIntervalId)
				this.timerIntervalId = null
			}
		},

		/**
		 * @param {number} index 0 — «Дежурный приступил», 1 — «Окончание ремонта»
		 * @returns {boolean}
		 */
		isDutyButtonActive(index) {
			if (index === 0) return this.statusShowFields === "repair"
			return this.statusShowFields === "end_repair"
		},

		isDutyButtonDisabled(index) {
			if (index === 0) return this.statusShowFields !== "repair"
			return this.statusShowFields !== "end_repair"
		},

		/**
		 * @param {number} buttonIndex
		 * @returns {void}
		 * @emits duty-button-click
		 */
		onDutyButtonClick(buttonIndex) {
			this.localTimer = 0
			this.$emit("duty-button-click", buttonIndex)
		},

		/**
		 * `BaseDialog` не закрывается по клику на оверлей (такого поведения там нет вообще),
		 * но всё равно эмитит `input` по Escape/кнопке ×  — маршрутизируем это через то же
		 * подтверждение, что и кнопка «ОТМЕНИТЬ», а не закрываем диалог напрямую
		 * @param {boolean} isOpen
		 */
		onOverlayInput(isOpen) {
			if (!isOpen) {
				this.requestClose()
			}
		},

		requestClose() {
			this.isConfirmCloseOpen = true
		},

		/**
		 * @returns {void}
		 * @emits cancel-repair
		 */
		confirmClose() {
			this.isConfirmCloseOpen = false
			this.stopTimer()
			this.clearDraft()
			this.$emit("cancel-repair")
			this.$emit("input", false)
		},

		/** Собирает поля, обязательные на текущей стадии, и подсвечивает пустые */
		collectEmptyFields() {
			const empty = []
			const highlighted = {}

			const check = (value, label, key) => {
				if (value === "" || value === null || value === undefined) {
					empty.push(label)
					highlighted[key] = true
				}
			}

			check(this.localProblemDescription, "Описание проблемы", "problemDescription")
			check(this.localWorker, "Открыл наряд заказ", "worker")
			check(this.localShiftValue, "Выбор смены", "shift")
			check(this.localCurrentHours, "Часы времени возникновения", "hours")
			check(this.localCurrentMinutes, "Минуты времени возникновения", "minutes")
			check(this.localCurrentDay, "День времени возникновения", "day")
			check(this.localCurrentMonth, "Месяц времени возникновения", "month")
			check(this.localCurrentYear, "Год времени возникновения", "year")

			if (this.showDutyFields) {
				check(this.localHumanQnt, "Количество человек", "humanQnt")
				check(this.localHumanHours, "Трудозатраты (человеко-часы)", "humanHours")
				check(this.localRootCause, "Корневая причина", "rootCause")
				check(this.localShortTermActions, "Краткосрочные действия", "shortTermActions")
				check(this.localMalfunction, "Неисправность", "malfunction")

				this.localUsedParts.forEach((part, index) => {
					check(part.sapNumber, "SAP номер", `sapNumber_${index}`)
					check(part.name, "Наименование", `name_${index}`)
					check(part.value, "Количество запчастей шт.", `value_${index}`)
				})
			}

			if (this.showOeeFields) {
				check(this.localImpactOee, "Влияние на OEE мин.", "impactOee")
				check(this.localEmergencyMarriage, "Аварийный брак шт.", "emergencyMarriage")
			}

			this.emptyFields = empty
			this.highlightedFields = highlighted
			return empty
		},

		handleSaveClick() {
			const empty = this.collectEmptyFields()
			if (empty.length > 0) {
				this.isEmptyFieldsDialogOpen = true
				return
			}
			this.confirmSave()
		},

		/**
		 * @returns {void}
		 * @emits save
		 */
		confirmSave() {
			const hours = parseInt(this.localCurrentHours, 10)
			const minutes = parseInt(this.localCurrentMinutes, 10)
			const day = parseInt(this.localCurrentDay, 10)
			const month = parseInt(this.localCurrentMonth, 10) - 1
			const year = parseInt(this.localCurrentYear, 10)
			const incidentTime = new Date(year, month, day, hours, minutes)

			this.$emit("save", {
				problemDescription: this.localProblemDescription,
				rootCause: this.localRootCause,
				shortTermActions: this.localShortTermActions,
				worker: this.localWorker,
				equipment: this.localEquipment,
				time: incidentTime,
				shift: this.localShiftValue,
				modelGlass: this.localModelGlass,
				downtimeValue: this.localDowntimeValue,
				malfunction: this.localMalfunction,
				usedParts: this.localUsedParts,
				humanHours: this.localHumanHours,
				impactOee: this.localImpactOee,
				emergencyMarriage: this.localEmergencyMarriage,
			})

			this.isEmptyFieldsDialogOpen = false
			this.stopTimer()
			this.clearDraft()
			this.$emit("input", false)
		},
	},
}
</script>

<style scoped>
.downtime-repair-dialog__timer-sheet {
	background: #718896;
	color: #ffffff;
	padding: 8px 12px;
	border-radius: 4px;
	text-align: center;
	font-weight: 700;
	margin-bottom: 12px;
}

.downtime-repair-dialog__duty-buttons {
	display: flex;
	gap: 16px;
	margin-bottom: 16px;
	flex-wrap: wrap;
}

.downtime-repair-dialog__duty-buttons .pp-button {
	flex: 1 1 220px;
}

.downtime-repair-dialog__section {
	margin-bottom: 16px;
}

.downtime-repair-dialog__section-label {
	font-weight: 700;
	margin-bottom: 6px;
}

.downtime-repair-dialog__time-fields {
	display: flex;
	gap: 10px;
	flex-wrap: wrap;
	padding: 6px;
	border-radius: 4px;
	transition: all 0.2s ease;
}

.downtime-repair-dialog__time-fields.has-error {
	border: 1px solid red;
	background: #ffe6e6;
}

.downtime-repair-dialog__time-fields label {
	display: flex;
	flex-direction: column;
	font-size: 12px;
	font-weight: 600;
}

.downtime-repair-dialog__time-fields input,
.downtime-repair-dialog__time-fields select {
	width: 70px;
	padding: 6px;
	border: 1px solid #b0b0b0;
	border-radius: 4px;
	margin-top: 4px;
}

.downtime-repair-dialog__error {
	color: #cc0000;
	font-size: 12px;
	margin-top: 6px;
}

.downtime-repair-dialog__row {
	display: flex;
	gap: 12px;
	flex-wrap: wrap;
	margin-bottom: 12px;
}

.downtime-repair-dialog__field {
	display: flex;
	flex-direction: column;
	font-size: 12px;
	font-weight: 600;
	flex: 1 1 200px;
}

.downtime-repair-dialog__field--narrow {
	flex: 0 1 160px;
}

.downtime-repair-dialog__field--wide {
	flex: 1 1 100%;
	margin-bottom: 12px;
}

.downtime-repair-dialog__field input,
.downtime-repair-dialog__field select,
.downtime-repair-dialog__field textarea {
	margin-top: 4px;
	padding: 6px 8px;
	border: 1px solid #b0b0b0;
	border-radius: 4px;
	font-family: inherit;
	font-size: 13px;
}

.downtime-repair-dialog__field .has-error {
	border-color: #cc0000;
	background: #ffe6e6;
}

.downtime-repair-dialog__parts-row {
	display: flex;
	gap: 10px;
	align-items: flex-end;
	margin-bottom: 10px;
}

.downtime-repair-dialog__delete-part {
	background: none;
	border: none;
	cursor: pointer;
	font-size: 16px;
	padding: 6px;
}

.downtime-repair-dialog__parts-add {
	text-align: right;
}

.downtime-repair-dialog__empty-list {
	color: #cc0000;
	padding-left: 18px;
}

.pp-button {
	height: 40px;
	padding: 0 16px;
	border: none;
	border-radius: 4px;
	font-weight: 700;
	font-size: 12px;
	cursor: pointer;
	background: #e0e0e0;
	color: #2d2d2d;
}

.pp-button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

.pp-button--active {
	background: #2d2d2d;
	color: #ffffff;
}

.pp-button--secondary {
	background: #718896;
	color: #ffffff;
}

.pp-button--primary {
	background: #2d2d2d;
	color: #ffffff;
}
</style>
