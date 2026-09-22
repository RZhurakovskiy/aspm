<template>
	<div class="area-settings">
		<v-card outlined class="area-settings__block">
			<div
				class="area-settings__block-title"
				:style="{ backgroundColor: accentBackground }"
			>
				Количество потоков
			</div>
			<div class="area-settings__block-body">
				<div class="area-settings__way">
					<v-select
						:value="localWay"
						:items="streams"
						item-text="title"
						item-value="value"
						outlined
						dense
						hide-details
						placeholder="Не задано"
						background-color="#FFFFFF"
						class="area-settings__way-select"
						:menu-props="{ offsetY: true }"
						:disabled="savingWay"
						:loading="savingWay"
						data-test="area-settings-way"
						@change="changeWay"
					/>
				</div>
			</div>
		</v-card>

		<v-card outlined class="area-settings__block">
			<div
				class="area-settings__block-title"
				:style="{ backgroundColor: accentBackground }"
			>
				Время смены
			</div>
			<div class="area-settings__block-body">
				<v-text-field
					v-model="localShiftHours"
					type="number"
					min="1"
					suffix="мин"
					outlined
					dense
					clearable
					hide-details
					placeholder="Не задано"
					background-color="#FFFFFF"
					class="area-settings__way-select"
					:disabled="savingShiftHours"
					:loading="savingShiftHours"
					data-test="area-settings-shift-hours"
					@blur="commitShiftHours"
					@keyup.enter="commitShiftHours"
					@click:clear="clearShiftHours"
				/>
			</div>
		</v-card>

		<v-card outlined class="area-settings__block">
			<div
				class="area-settings__block-title"
				:style="{ backgroundColor: accentBackground }"
			>
				Открытие смен заранее
			</div>
			<div class="area-settings__block-body">
				<div v-if="dayOpenError" class="text-caption error--text">
					Не удалось получить настройку открытия смен
					<v-btn x-small text class="ml-2" @click="loadDayOpen">Повторить</v-btn>
				</div>
				<template v-else>
					<v-switch
						color="#A79B64"
						:input-value="dayOpen.enabled"
						label="Открывать смены по графику заранее"
						:disabled="!canEditDayOpen || Boolean(dayOpen.locked) || savingDayOpen"
						:loading="savingDayOpen || loadingDayOpen"
						hide-details
						class="mt-0 pt-0"
						data-test="area-settings-day-open"
						@change="toggleDayOpen"
					/>
					<v-radio-group
						:value="dayOpen.mode"
						hide-details
						class="mt-3"
						:disabled="!canEditDayOpen || savingDayOpen || loadingDayOpen"
						data-test="area-settings-day-open-mode"
						@change="changeMode"
					>
						<v-radio value="day_start" label="Все смены дня - в начале дня" color="#A79B64" />
						<div v-if="dayOpen.mode === 'day_start'" class="area-settings__mode-field">
							<div class="area-settings__label">Время открытия</div>
							<v-text-field
								v-model="localOpenTime"
								type="time"
								outlined
								dense
								hide-details
								background-color="#FFFFFF"
								class="area-settings__time"
								:disabled="!canEditDayOpen || savingDayOpen || loadingDayOpen"
								data-test="area-settings-day-open-time"
								@blur="commitOpenTime"
								@keyup.enter="commitOpenTime"
							/>
						</div>
						<v-radio
							value="before_start"
							label="Каждая смена - за N минут до начала"
							color="#A79B64"
							class="mt-2"
						/>
						<div v-if="dayOpen.mode === 'before_start'" class="area-settings__mode-field">
							<div class="area-settings__label">За сколько минут до начала</div>
							<v-text-field
								v-model="localLeadMinutes"
								type="number"
								min="1"
								suffix="мин"
								outlined
								dense
								hide-details
								background-color="#FFFFFF"
								class="area-settings__time"
								:disabled="!canEditDayOpen || savingDayOpen || loadingDayOpen"
								data-test="area-settings-day-open-lead"
								@blur="commitLeadMinutes"
								@keyup.enter="commitLeadMinutes"
							/>
						</div>
					</v-radio-group>
					<div
						v-if="dayOpenNote"
						class="text-caption grey--text mt-2"
						data-test="area-settings-day-open-note"
					>
						{{ dayOpenNote }}
					</div>
					<v-alert
						v-for="warning in dayOpenWarnings"
						:key="warning"
						dense
						text
						type="warning"
						class="mt-3 mb-0"
						data-test="area-settings-day-open-warning"
					>
						{{ warning }}
					</v-alert>
				</template>
			</div>
		</v-card>

		<v-card outlined class="area-settings__block">
			<div
				class="area-settings__block-title"
				:style="{ backgroundColor: accentBackground }"
			>
				SBS
			</div>
			<div class="area-settings__block-body">
				<v-switch
					color="#A79B64"
					:input-value="localFlagSbs"
					label="SBS доступен на участке"
					:disabled="savingSbs"
					:loading="savingSbs"
					hide-details
					class="mt-0 pt-0"
					data-test="area-settings-sbs"
					@change="toggleSbs"
				/>
			</div>
		</v-card>
	</div>
</template>

<script>
/**
 * Настройки участка (контрольной точки): количество потоков, время смены и наличие SBS. Раньше
 * потоки и SBS были в отдельном окне DialogEditingStructure по кнопке "Настройки", а время смены -
 * отдельной вкладкой; теперь всё в одной вкладке-иконке "Настройки". Сохраняется сразу при
 * изменении, без кнопки: потоки и SBS - по выбору, время смены - по Enter или выходу из поля.
 * Связка с техобслуживанием - во вкладке "Сторонние системы" (MaintenanceLinkBlock).
 *
 * "Открытие смен заранее": смены открываются по графику до своего начала - у смены есть id к
 * тому моменту, когда он нужен Pi.one. Режим: "в начале дня" - все смены дня с указанного
 * местного времени площадки (по умолчанию 00:01), "за N минут до начала" - каждая смена за
 * lead_minutes (по умолчанию 60). Пока настройка выключена, участок нельзя связать с Pi.one;
 * пока участок связан - нельзя выключить (сервер присылает причину в locked). Данные у блока
 * свои (/api/shift-schedule/day-open), менять может только администратор.
 */
import { httpServer } from "@/api/httpClient"
import { accentBackground } from "@/constans/colors.js"
import { fetchDayOpen, saveDayOpen } from "@/api/shift-schedule/shiftScheduleService"
import { mapGetters } from "vuex"

const EDIT_ALLOWED_ROLE = "администратор"
const DEFAULT_OPEN_TIME = "00:01"
const DEFAULT_LEAD_MINUTES = 60

function emptyDayOpen() {
	return {
		enabled: false,
		mode: "day_start",
		open_time: DEFAULT_OPEN_TIME,
		lead_minutes: DEFAULT_LEAD_MINUTES,
		locked: null,
		warnings: [],
	}
}

// значение поля времени смены: строка цифр или пустая строка
function toFieldValue(value) {
	return value == null ? "" : String(value).trim()
}

const STREAMS = [
	{ title: "1 поток", value: "1" },
	{ title: "2 потока", value: "2" },
	{ title: "Многопоточные", value: "18" },
]

export default {
	name: "AreaSettingsPanel",
	props: {
		// id контрольной точки (andon_areas.id)
		areaId: {
			type: [Number, String],
			required: true,
		},
		// текущее количество потоков точки: "1" | "2" | "18"
		way: {
			type: [String, Number],
			default: null,
		},
		flagSbs: {
			type: Boolean,
			default: false,
		},
		// время смены участка по умолчанию, мин (andon_areas.shift_working_hours); пусто - не задано
		shiftWorkingHours: {
			type: [Number, String],
			default: null,
		},
	},
	data() {
		return {
			streams: STREAMS,
			localWay: this.way == null ? null : String(this.way),
			localFlagSbs: this.flagSbs === true,
			localShiftHours: toFieldValue(this.shiftWorkingHours),
			savingShiftHours: false,
			savingWay: false,
			savingSbs: false,
			// открытие смен в начале дня: то, что пришло с сервера, и набранное в поле времени
			dayOpen: emptyDayOpen(),
			localOpenTime: DEFAULT_OPEN_TIME,
			localLeadMinutes: String(DEFAULT_LEAD_MINUTES),
			loadingDayOpen: false,
			savingDayOpen: false,
			dayOpenError: false,
			accentBackground,
		}
	},
	computed: {
		...mapGetters("auth", ["role"]),
		canEditDayOpen() {
			return this.role === EDIT_ALLOWED_ROLE
		},
		// почему переключатель недоступен
		dayOpenNote() {
			if (this.dayOpen.locked) return this.dayOpen.locked
			return this.canEditDayOpen ? "" : "Менять может только администратор"
		},
		// предупреждения важны, только пока настройка включена
		dayOpenWarnings() {
			return this.dayOpen.enabled && Array.isArray(this.dayOpen.warnings)
				? this.dayOpen.warnings
				: []
		},
	},
	watch: {
		areaId: {
			immediate: true,
			handler() {
				this.loadDayOpen()
			},
		},
		// другая точка или родитель перечитал точки после сохранения
		way(value) {
			this.localWay = value == null ? null : String(value)
		},
		flagSbs(value) {
			this.localFlagSbs = value === true
		},
		shiftWorkingHours(value) {
			this.localShiftHours = toFieldValue(value)
		},
	},
	methods: {
		applyDayOpen(data) {
			this.dayOpen = { ...emptyDayOpen(), ...(data || {}) }
			this.localOpenTime = this.dayOpen.open_time
			this.localLeadMinutes = String(this.dayOpen.lead_minutes)
		},
		async loadDayOpen() {
			this.loadingDayOpen = true
			this.dayOpenError = false
			try {
				this.applyDayOpen(await fetchDayOpen(this.areaId))
			} catch (error) {
				this.applyDayOpen(null)
				this.dayOpenError = true
			} finally {
				this.loadingDayOpen = false
			}
		},
		async saveDayOpenChanges(changes, successMessage, previous = this.dayOpen) {
			this.savingDayOpen = true
			try {
				this.applyDayOpen(await saveDayOpen(this.areaId, changes))
				this.$toast.success(successMessage)
			} catch (error) {
				// откат: пересоздаём объект, чтобы переключатель и поле вернулись
				this.applyDayOpen({ ...previous })
				this.$toast.error(
					error?.response?.data?.message || "Ошибка сохранения открытия смен"
				)
			} finally {
				this.savingDayOpen = false
			}
		},
		toggleDayOpen(value) {
			if (!this.canEditDayOpen || this.savingDayOpen || this.dayOpen.locked) return
			const enabled = value === true
			const previous = this.dayOpen
			this.dayOpen = { ...previous, enabled }
			return this.saveDayOpenChanges(
				{ enabled },
				enabled
					? "Смены дня будут открываться заранее"
					: "Открытие смен в начале дня выключено",
				previous
			)
		},
		// выбор режима сохраняется сразу
		changeMode(mode) {
			if (!this.canEditDayOpen || this.savingDayOpen || mode === this.dayOpen.mode) return
			const previous = this.dayOpen
			this.dayOpen = { ...previous, mode }
			return this.saveDayOpenChanges({ mode }, "Режим открытия смен сохранён", previous)
		},
		// интервал сохраняется по Enter или выходу из поля, если изменился; не число - возврат
		commitLeadMinutes() {
			const saved = this.dayOpen.lead_minutes
			const text = String(this.localLeadMinutes ?? "").trim()
			if (!this.canEditDayOpen || this.savingDayOpen) return
			if (!/^\d+$/.test(text) || Number(text) < 1) {
				this.localLeadMinutes = String(saved)
				return
			}
			const next = Number(text)
			if (next === saved) return
			return this.saveDayOpenChanges({ lead_minutes: next }, "Интервал открытия смен сохранён")
		},
		// время сохраняется по Enter или выходу из поля, если изменилось; пустое поле - возврат
		commitOpenTime() {
			const saved = this.dayOpen.open_time
			const next = String(this.localOpenTime || "").slice(0, 5)
			if (!this.canEditDayOpen || this.savingDayOpen) return
			if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(next)) {
				this.localOpenTime = saved
				return
			}
			if (next === saved) return
			return this.saveDayOpenChanges({ open_time: next }, "Время открытия смен сохранено")
		},
		// выбор в списке сразу сохраняется; при ошибке поле возвращается к прежнему значению
		async changeWay(value) {
			const next = value == null ? null : String(value)
			const previous = this.localWay
			if (this.savingWay || next === null || next === previous) return

			this.savingWay = true
			this.localWay = next
			try {
				await httpServer.post("/andon/set_logical_way", {
					id_area: this.areaId,
					way: next,
				})
				this.$toast.success("Количество потоков изменено")
				this.$emit("saved")
			} catch (error) {
				this.localWay = previous
				this.$toast.error("Ошибка изменения количества потоков")
			} finally {
				this.savingWay = false
			}
		},
		// Время смены: сохраняется по Enter или выходу из поля, если значение изменилось.
		// Пустое поле - время не задано (сервер обнуляет shift_working_hours).
		async commitShiftHours() {
			const next = toFieldValue(this.localShiftHours)
			const saved = toFieldValue(this.shiftWorkingHours)
			if (this.savingShiftHours || next === saved) return

			if (next !== "" && (!/^\d+$/.test(next) || Number(next) <= 0)) {
				this.localShiftHours = saved
				this.$toast.error("Время смены - целое число минут больше нуля")
				return
			}

			this.savingShiftHours = true
			try {
				await httpServer.post("/andon/update_shift_working_hours", {
					id_area: this.areaId,
					shift_working_hours: next,
				})
				this.$toast.success(next === "" ? "Время смены удалено" : "Время смены сохранено")
				this.$emit("saved")
			} catch (error) {
				this.localShiftHours = saved
				this.$toast.error("Ошибка сохранения времени смены")
			} finally {
				this.savingShiftHours = false
			}
		},
		// крестик в поле: очищаем и сразу сохраняем
		clearShiftHours() {
			this.localShiftHours = ""
			return this.commitShiftHours()
		},
		async toggleSbs(value) {
			if (this.savingSbs) return
			const next = Boolean(value)
			const previous = this.localFlagSbs

			this.savingSbs = true
			this.localFlagSbs = next
			try {
				await httpServer.post("/andon/set_sbs_flag", {
					id_area: this.areaId,
					flag_sbs: next,
				})
				this.$emit("saved")
			} catch (error) {
				this.localFlagSbs = previous
				this.$toast.error("Не удалось изменить наличие SBS")
			} finally {
				this.savingSbs = false
			}
		},
	},
}
</script>

<style scoped>
.area-settings {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.area-settings__block {
	width: 100%;
	overflow: hidden;
}

.area-settings__block-title {
	padding: 6px 12px;
	color: #fff;
	font-size: 14px;
	font-weight: 700;
}

.area-settings__block-body {
	padding: 12px;
}

.area-settings__way-select {
	max-width: 260px;
}

.area-settings__mode-field {
	margin-left: 32px;
}

.area-settings__label {
	margin: 8px 0 4px;
	font-size: 13px;
	color: rgba(0, 0, 0, 0.6);
}

.area-settings__time {
	max-width: 160px;
}
</style>
