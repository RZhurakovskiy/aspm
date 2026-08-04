<template>
	<div class="split-auto-downtime-dialog-root">
		<BaseDialog
			:value="value"
			@input="onDialogInput"
			:width="1400"
			:max-width="1400"
		>
			<template #header>
				<div class="text-subtitle-1">Разделить автоматический простой</div>
			</template>

			<template #default>
				<div class="split-downtime">
					<v-card outlined class="split-downtime-summary" elevation="0">
						<div
							class="split-downtime-summary__label text-caption text--secondary"
						>
							Доступно для распределения
						</div>
						<div
							class="split-downtime-summary__value split-downtime-summary__value--static"
							:class="{
								'split-downtime-summary__value--error':
									splitDowntimeDurationMs < 0,
							}"
						>
							{{
								splitDowntimeDurationMinutes != null
									? splitDowntimeDurationMinutes + " мин."
									: splitDowntimeDurationText
							}}
						</div>
						<div
							v-if="splitIntervals.length > 0"
							class="split-downtime-summary__distributed mt-3 pt-3"
							style="border-top: 1px solid rgba(0, 0, 0, 0.08)"
						>
							<div class="text-caption text--secondary">
								Распределено по интервалам
							</div>
							<div
								v-if="hasAnyIntervalEndBeforeStart"
								class="split-downtime-summary__warning mt-1"
							>
								<v-icon small color="warning" class="mr-1"
									>mdi-alert-outline</v-icon
								>
								<span class="text-caption">
									Время окончания не может быть раньше времени начала
								</span>
							</div>
							<div
								v-else
								class="split-downtime-summary__value mt-1"
								:class="{
									'split-downtime-summary__value--error':
										splitIntervalsTotalMinutes >
										(splitDowntimeDurationMinutes || 0),
								}"
							>
								{{ splitIntervalsTotalMinutes }} мин.
							</div>
						</div>
					</v-card>

					<div class="split-downtime-row split-downtime-row--readonly mt-3">
						<div class="split-downtime-field">
							<span class="text-caption text--secondary d-block mb-1">
								Время начала простоя
							</span>
							<v-text-field
								:value="formatDowntimeDateTime(sourceDowntime?.time_start)"
								disabled
								outlined
								dense
								hide-details
								readonly
							></v-text-field>
						</div>
						<div class="split-downtime-field">
							<span class="text-caption text--secondary d-block mb-1">
								Время окончания
							</span>
							<v-text-field
								:value="formatDowntimeDateTime(sourceDowntime?.time_end)"
								disabled
								outlined
								dense
								hide-details
								readonly
							></v-text-field>
						</div>
					</div>

					<div class="split-downtime-edit-fields mt-4">
						<div class="text-caption text--secondary mb-3">
							Начало — формат ДД.ММ.ГГГГ, ЧЧ:мм:сс. Окончание — дата по клику
							(Сегодня/Завтра), время в формате ЧЧ:мм.
						</div>

						<div
							v-for="(interval, index) in splitIntervals"
							:key="interval.id"
							class="split-downtime-interval-card"
						>
							<div class="split-downtime-interval-card__header">
								<div class="split-downtime-interval-card__header-left">
									<span class="split-downtime-interval-card__number">
										{{ index + 1 }}
									</span>
									<span class="split-downtime-interval-card__title">
										Часть простоя {{ index + 1 }}
									</span>
								</div>
								<div class="split-downtime-interval-card__duration">
									<v-icon
										x-small
										class="split-downtime-interval-card__duration-icon"
										>mdi-clock-outline</v-icon
									>
									<span class="split-downtime-interval-card__duration-text">
										{{ getIntervalDurationText(interval) }}
									</span>
								</div>
							</div>
							<div class="split-downtime-row split-downtime-interval-row">
								<div class="split-downtime-field">
									<span class="text-caption text--secondary d-block mb-1">
										Начало (дата и время)
									</span>
									<v-text-field
										:value="interval.start"
										disabled
										readonly
										outlined
										dense
										hide-details
										placeholder="ДД.ММ.ГГГГ, ЧЧ:мм:сс"
									></v-text-field>
								</div>
								<div class="split-downtime-interval-separator">
									<div class="split-downtime-interval-separator__line"></div>
									<v-icon small class="split-downtime-interval-separator__icon">
										mdi-arrow-right
									</v-icon>
									<div class="split-downtime-interval-separator__line"></div>
								</div>
								<div class="split-downtime-field split-downtime-field-end">
									<span class="text-caption text--secondary d-block mb-1">
										Окончание (дата и время)
									</span>
									<div
										v-if="isIntervalEndBeforeStart(interval)"
										class="split-downtime-field-warning mb-1"
									>
										<v-icon x-small color="error" class="mr-1"
											>mdi-alert-circle-outline</v-icon
										>
										<span class="text-caption error--text">
											Время окончания не может быть раньше времени начала
										</span>
									</div>
									<div ref="endDatePickerWrap" class="split-downtime-end-row">
										<div
											class="split-downtime-end-date-wrap"
											:class="{
												'split-downtime-end-date-wrap--disabled':
													index === splitIntervals.length - 1,
											}"
										>
											<div
												v-if="index !== splitIntervals.length - 1"
												class="split-downtime-end-date-trigger"
												@click="openEndDatePicker(index)"
											>
												{{ getEndDateString(interval) }}
												<v-icon small class="ml-1">mdi-calendar</v-icon>
											</div>
											<div
												v-else
												class="split-downtime-end-date-trigger split-downtime-end-date-trigger--readonly"
											>
												{{ getEndDateString(interval) }}
											</div>
											<transition name="fade">
												<v-card
													v-if="endDatePickerOpenIndex === index"
													class="split-downtime-date-card"
													elevation="4"
													@click.stop
												>
													<div class="split-downtime-date-card__title">
														Выберите дату
													</div>
													<div class="split-downtime-date-card__options">
														<v-btn
															block
															outlined
															class="split-downtime-date-card__btn"
															:class="{
																'split-downtime-date-card__btn--active':
																	interval.endDateChoice === 'start',
															}"
															@click="selectEndDate(interval, 'start')"
														>
															{{ getFirstStartDateString() }}
														</v-btn>
														<v-btn
															block
															outlined
															class="split-downtime-date-card__btn"
															:class="{
																'split-downtime-date-card__btn--active':
																	interval.endDateChoice === 'tomorrow',
															}"
															@click="selectEndDate(interval, 'tomorrow')"
														>
															{{ getFirstStartDatePlusOneString() }}
														</v-btn>
													</div>
												</v-card>
											</transition>
										</div>
										<v-text-field
											:value="interval.endTime"
											:disabled="index === splitIntervals.length - 1"
											:error="isIntervalEndBeforeStart(interval)"
											hide-details
											outlined
											dense
											placeholder="ЧЧ:мм"
											maxlength="5"
											class="split-downtime-end-time-field"
											@input="onEndTimeInput($event, interval, index)"
											@keydown="onEndTimeKeydown($event, interval, index)"
										></v-text-field>
									</div>
								</div>
								<div class="split-downtime-field">
									<span class="text-caption text--secondary d-block mb-1">
										Вид простоя
									</span>
									<v-autocomplete
										v-model="interval.typeDownTime"
										:items="downtimeTypes"
										item-text="title"
										item-value="value"
										outlined
										dense
										hide-details
										clearable
										placeholder="Выберите вид простоя"
									></v-autocomplete>
								</div>
							</div>
							<div class="split-downtime-interval-card__actions">
								<v-btn
									text
									small
									color="error"
									class="split-downtime-btn-delete"
									@click="removeSplitInterval(index)"
								>
									<v-icon small left>mdi-delete-outline</v-icon>
									Удалить интервал
								</v-btn>
								<v-btn
									v-if="index === splitIntervals.length - 1"
									text
									small
									color="#2d2d2d"
									class="split-downtime-btn-split"
									@click="addSplitInterval"
								>
									<v-icon small left>mdi-call-split</v-icon>
									Добавить интервал
								</v-btn>
							</div>
						</div>
					</div>
				</div>
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						class="white--text"
						style="background-color: #718896"
						@click="trySaveAndCloseSplit"
					>
						Сохранить и закрыть
					</v-btn>
				</div>
			</template>
		</BaseDialog>

		<BaseDialog
			:value="showSplitValidationDialog"
			@input="showSplitValidationDialog = $event"
			:width="480"
			:max-width="480"
			class="split-validation-dialog"
		>
			<template #header>
				<div class="d-flex align-center">
					<v-icon color="warning" class="mr-2">mdi-alert-circle-outline</v-icon>
					<span class="text-subtitle-1">Проверьте данные</span>
				</div>
			</template>
			<template #default>
				<p class="split-validation-dialog__intro text-body-2 mb-3">
					Не все доступные поля заполнены. Заполните указанные пункты перед
					сохранением.
				</p>
				<ul class="split-validation-dialog__list">
					<li
						v-for="(err, idx) in splitValidationErrors"
						:key="idx"
						class="split-validation-dialog__item"
					>
						<v-icon x-small color="error" class="mr-2">mdi-circle-small</v-icon>
						{{ err }}
					</li>
				</ul>
			</template>
			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						class="white--text"
						style="background-color: #2d2d2d"
						@click="showSplitValidationDialog = false"
					>
						Понятно
					</v-btn>
				</div>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import {
	applyDateTimeMask,
	applyTimeMask,
	formatDateTimeToMask,
	formatDateTimeToMaskNoSeconds,
	parseDateTimeMask,
} from "@/utils/dateTimeMask"

export default {
	name: "SplitAutoDowntimeDialog",
	components: { BaseDialog },
	props: {
		value: { type: Boolean, default: false },
		sourceDowntime: { type: Object, default: null },
		downtimeTypes: { type: Array, default: () => [] },
	},
	data() {
		return {
			splitIntervals: [],
			showSplitValidationDialog: false,
			splitValidationErrors: [],
			endDatePickerOpenIndex: null,
		}
	},
	computed: {
		splitDowntimeDurationMs() {
			const start = this.sourceDowntime?.time_start
			const end = this.sourceDowntime?.time_end
			if (start == null || end == null || start === "" || end === "")
				return null
			const startDate = new Date(start)
			const endDate = new Date(end)
			const startMs = startDate.getTime()
			const endMs = endDate.getTime()
			if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null
			return endMs - startMs
		},
		splitDowntimeDurationMinutes() {
			if (this.splitDowntimeDurationMs == null) return null
			if (this.splitDowntimeDurationMs < 0) return null
			return Math.round(this.splitDowntimeDurationMs / 60000)
		},
		splitDowntimeDurationText() {
			return this.formatDurationMs(this.splitDowntimeDurationMs)
		},
		splitIntervalsTotalMinutes() {
			if (!this.splitIntervals || this.splitIntervals.length === 0) return 0
			return this.splitIntervals.reduce((sum, interval) => {
				const startDate = parseDateTimeMask(interval.start)
				const endDate = parseDateTimeMask(this.getIntervalEndFull(interval))
				if (!startDate || !endDate) return sum
				if (endDate.getTime() <= startDate.getTime()) return sum
				return (
					sum + Math.round((endDate.getTime() - startDate.getTime()) / 60000)
				)
			}, 0)
		},
		hasAnyIntervalEndBeforeStart() {
			if (!this.splitIntervals || this.splitIntervals.length === 0) return false
			return this.splitIntervals.some(interval =>
				this.isIntervalEndBeforeStart(interval),
			)
		},
		todayDateString() {
			const d = new Date()
			return `${String(d.getDate()).padStart(2, "0")}.${String(
				d.getMonth() + 1,
			).padStart(2, "0")}.${d.getFullYear()}`
		},
		tomorrowDateString() {
			const d = new Date()
			d.setDate(d.getDate() + 1)
			return `${String(d.getDate()).padStart(2, "0")}.${String(
				d.getMonth() + 1,
			).padStart(2, "0")}.${d.getFullYear()}`
		},
	},
	watch: {
		value(open) {
			if (open && this.sourceDowntime) this.initSplitIntervals()
			if (!open) this.closeEndDatePicker()
		},
		sourceDowntime: {
			handler(val) {
				if (this.value && val) this.initSplitIntervals()
			},
			deep: true,
		},
		endDatePickerOpenIndex(open) {
			if (open !== null) {
				this.$nextTick(() => {
					document.addEventListener("click", this.handleClickOutsideEndDate)
				})
			} else {
				document.removeEventListener("click", this.handleClickOutsideEndDate)
			}
		},
	},
	beforeDestroy() {
		document.removeEventListener("click", this.handleClickOutsideEndDate)
	},
	methods: {
		onDialogInput(val) {
			this.$emit("input", val)
			if (!val) {
				this.splitIntervals = []
				this.showSplitValidationDialog = false
			}
		},
		initSplitIntervals() {
			const source = this.sourceDowntime
			if (!source) return
			const firstInterval = this.createSplitInterval()
			const timeStartFormatted = formatDateTimeToMask(source.time_start)
			if (timeStartFormatted) firstInterval.start = timeStartFormatted
			const lastInterval = this.createSplitInterval()
			const endDate = source.time_end ? new Date(source.time_end) : null
			if (endDate && Number.isFinite(endDate.getTime())) {
				lastInterval.endDateChoice = this.isSourceEndSameDayAsStart(source)
					? "start"
					: "tomorrow"
				lastInterval.endTime = this.getTimeFromDate(endDate)
			}
			this.splitIntervals = [firstInterval, lastInterval]
		},
		createSplitInterval() {
			return {
				id: Date.now() + Math.random(),
				start: "",
				end: "",
				endDateChoice: "start",
				endTime: "",
				typeDownTime: null,
			}
		},
		getFirstStartDateString() {
			const first = this.splitIntervals && this.splitIntervals[0]
			if (!first || !first.start) return this.todayDateString
			const startDate = parseDateTimeMask(first.start)
			if (!startDate || !Number.isFinite(startDate.getTime()))
				return this.todayDateString
			return `${String(startDate.getDate()).padStart(2, "0")}.${String(
				startDate.getMonth() + 1,
			).padStart(2, "0")}.${startDate.getFullYear()}`
		},
		getFirstStartDatePlusOneString() {
			const first = this.splitIntervals && this.splitIntervals[0]
			if (!first || !first.start) return this.tomorrowDateString
			const startDate = parseDateTimeMask(first.start)
			if (!startDate || !Number.isFinite(startDate.getTime()))
				return this.tomorrowDateString
			const next = new Date(startDate)
			next.setDate(next.getDate() + 1)
			return `${String(next.getDate()).padStart(2, "0")}.${String(
				next.getMonth() + 1,
			).padStart(2, "0")}.${next.getFullYear()}`
		},
		getEndDateString(interval) {
			if (!interval) return this.todayDateString
			const choice = interval.endDateChoice || "start"
			if (choice === "tomorrow") return this.getFirstStartDatePlusOneString()
			return this.getFirstStartDateString()
		},
		getIntervalEndFull(interval) {
			if (!interval) return ""
			const dateStr = this.getEndDateString(interval)
			const timeStr = (interval.endTime || "").trim()
			return timeStr ? `${dateStr}, ${timeStr}` : ""
		},
		getTimeFromDate(date) {
			if (!date || !Number.isFinite(new Date(date).getTime())) return ""
			const d = new Date(date)
			return `${String(d.getHours()).padStart(2, "0")}:${String(
				d.getMinutes(),
			).padStart(2, "0")}`
		},
		isSourceEndSameDayAsStart(source) {
			if (!source?.time_start || !source?.time_end) return true
			const start = new Date(source.time_start)
			const end = new Date(source.time_end)
			if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()))
				return true
			return (
				start.getDate() === end.getDate() &&
				start.getMonth() === end.getMonth() &&
				start.getFullYear() === end.getFullYear()
			)
		},
		openEndDatePicker(index) {
			this.endDatePickerOpenIndex =
				this.endDatePickerOpenIndex === index ? null : index
		},
		closeEndDatePicker() {
			this.endDatePickerOpenIndex = null
		},
		selectEndDate(interval, choice) {
			this.$set(interval, "endDateChoice", choice)
			this.closeEndDatePicker()
		},
		handleClickOutsideEndDate(event) {
			const refs = this.$refs.endDatePickerWrap
			const wraps = Array.isArray(refs) ? refs : refs ? [refs] : []
			if (wraps.some(w => w && w.contains(event.target))) return
			this.closeEndDatePicker()
		},
		addSplitInterval() {
			const source = this.sourceDowntime
			const timeEndFormatted = source?.time_end
				? formatDateTimeToMaskNoSeconds(new Date(source.time_end))
				: ""
			this.$set(
				this.splitIntervals[this.splitIntervals.length - 1],
				"endTime",
				"",
			)
			this.$set(
				this.splitIntervals[this.splitIntervals.length - 1],
				"endDateChoice",
				"start",
			)
			this.splitIntervals.push(this.createSplitInterval())
			if (timeEndFormatted) {
				const last = this.splitIntervals[this.splitIntervals.length - 1]
				const endDate = source.time_end ? new Date(source.time_end) : null
				if (endDate && Number.isFinite(endDate.getTime())) {
					last.endDateChoice = this.isSourceEndSameDayAsStart(source)
						? "start"
						: "tomorrow"
					last.endTime = this.getTimeFromDate(endDate)
				}
			}
		},
		removeSplitInterval(index) {
			this.splitIntervals.splice(index, 1)
			this.closeEndDatePicker()
			if (this.splitIntervals.length === 0) {
				this.splitIntervals = [
					this.createSplitInterval(),
					this.createSplitInterval(),
				]
				const source = this.sourceDowntime
				const timeStartFormatted = formatDateTimeToMask(source?.time_start)
				if (timeStartFormatted)
					this.splitIntervals[0].start = timeStartFormatted
				const endDate = source?.time_end ? new Date(source.time_end) : null
				if (endDate && Number.isFinite(endDate.getTime())) {
					this.splitIntervals[1].endDateChoice =
						this.isSourceEndSameDayAsStart(source) ? "start" : "tomorrow"
					this.splitIntervals[1].endTime = this.getTimeFromDate(endDate)
				}
			} else {
				const source = this.sourceDowntime
				const endDate = source?.time_end ? new Date(source.time_end) : null
				const last = this.splitIntervals[this.splitIntervals.length - 1]
				if (endDate && Number.isFinite(endDate.getTime())) {
					last.endDateChoice = this.isSourceEndSameDayAsStart(source)
						? "start"
						: "tomorrow"
					last.endTime = this.getTimeFromDate(endDate)
				}
			}
		},
		validateSplitIntervals() {
			const errors = []
			if (!this.splitIntervals || this.splitIntervals.length === 0) {
				return { valid: true, errors: [] }
			}
			const lastIndex = this.splitIntervals.length - 1
			this.splitIntervals.forEach((interval, index) => {
				const partNum = index + 1
				const partLabel = `Часть простоя ${partNum}`

				if (index > 0) {
					const startStr = (interval.start || "").trim()
					if (!startStr) {
						errors.push(`${partLabel}: не указано начало (дата и время)`)
					} else if (!parseDateTimeMask(startStr)) {
						errors.push(
							`${partLabel}: начало указано неверно (формат ДД.ММ.ГГГГ, ЧЧ:мм:сс)`,
						)
					}
				}

				if (index < lastIndex) {
					const endStr = this.getIntervalEndFull(interval).trim()
					if (!endStr || !(interval.endTime || "").trim()) {
						errors.push(`${partLabel}: не указано окончание (дата и время)`)
					} else if (!parseDateTimeMask(endStr)) {
						errors.push(
							`${partLabel}: окончание указано неверно (формат ДД.ММ.ГГГГ, ЧЧ:мм)`,
						)
					}
				}

				if (
					interval.typeDownTime === null ||
					interval.typeDownTime === undefined ||
					String(interval.typeDownTime).trim() === ""
				) {
					errors.push(`${partLabel}: не выбран вид простоя`)
				}

				if (this.isIntervalEndBeforeStart(interval)) {
					errors.push(
						`${partLabel}: время окончания не может быть раньше времени начала`,
					)
				}
			})
			return {
				valid: errors.length === 0,
				errors,
			}
		},
		trySaveAndCloseSplit() {
			const { valid, errors } = this.validateSplitIntervals()
			if (!valid) {
				this.splitValidationErrors = errors
				this.showSplitValidationDialog = true
				return
			}
			const intervals = this.splitIntervals.map(interval => {
				const startDate = parseDateTimeMask(interval.start)
				const endDate = parseDateTimeMask(this.getIntervalEndFull(interval))
				const time_start =
					startDate && Number.isFinite(startDate.getTime())
						? startDate.toISOString()
						: null
				const time_end =
					endDate && Number.isFinite(endDate.getTime())
						? endDate.toISOString()
						: null
				return {
					time_start,
					time_end,
					typeDownTime: interval.typeDownTime ?? null,
				}
			})
			this.$emit("save", intervals)
			this.$emit("input", false)
			this.splitIntervals = []
		},
		formatDowntimeDateTime(value) {
			if (value == null || value === "") return "—"
			const date = new Date(value)
			if (Number.isNaN(date.getTime())) return "—"
			return date.toLocaleString("ru-RU", {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
			})
		},
		formatDurationMs(ms) {
			if (ms == null) return "—"
			if (!Number.isFinite(ms)) return "—"
			if (ms < 0) return "Некорректный диапазон"

			const totalSeconds = Math.floor(ms / 1000)
			const seconds = totalSeconds % 60
			const totalMinutes = Math.floor(totalSeconds / 60)
			const minutes = totalMinutes % 60
			const hours = Math.floor(totalMinutes / 60)

			if (hours > 0) return `${hours} ч ${String(minutes).padStart(2, "0")} мин`
			if (minutes > 0)
				return `${minutes} мин ${String(seconds).padStart(2, "0")} с`
			return `${seconds} с`
		},
		getIntervalDurationText(interval) {
			if (!interval || !interval.start) return "—"
			const endFull = this.getIntervalEndFull(interval)
			if (!endFull || !interval.endTime) return "—"
			const startDate = parseDateTimeMask(interval.start)
			const endDate = parseDateTimeMask(endFull)
			if (!startDate || !endDate) return "—"
			if (endDate.getTime() <= startDate.getTime()) return "—"
			const minutes = Math.round(
				(endDate.getTime() - startDate.getTime()) / 60000,
			)
			if (minutes < 60) return `${minutes} мин`
			const hours = Math.floor(minutes / 60)
			const mins = minutes % 60
			return mins > 0 ? `${hours} ч ${mins} мин` : `${hours} ч`
		},
		isIntervalEndBeforeStart(interval) {
			if (!interval || !interval.start) return false
			const endFull = this.getIntervalEndFull(interval)
			if (!endFull || !interval.endTime) return false
			const startDate = parseDateTimeMask(interval.start)
			const endDate = parseDateTimeMask(endFull)
			if (!startDate || !endDate) return false
			return endDate.getTime() < startDate.getTime()
		},
		onIntervalDateTimeInput(value, interval, field, intervalIndex) {
			const raw =
				typeof value === "string"
					? value
					: (value && value.target && value.target.value) || ""
			const masked = applyDateTimeMask(raw)
			this.$set(interval, field, masked)
			if (
				field === "end" &&
				intervalIndex != null &&
				intervalIndex >= 0 &&
				intervalIndex < this.splitIntervals.length - 1
			) {
				this.$set(this.splitIntervals[intervalIndex + 1], "start", masked)
			}
		},
		onIntervalDateTimeKeydown(event, interval, field, intervalIndex) {
			const current = interval[field] || ""
			const digits = current.replace(/\D/g, "")
			if (digits.length !== 13) return
			const key = event.key
			if (!/^\d$/.test(key)) return
			event.preventDefault()
			const masked = applyDateTimeMask(current + key)
			this.$set(interval, field, masked)
			if (
				field === "end" &&
				intervalIndex != null &&
				intervalIndex >= 0 &&
				intervalIndex < this.splitIntervals.length - 1
			) {
				this.$set(this.splitIntervals[intervalIndex + 1], "start", masked)
			}
		},
		onEndTimeInput(value, interval, intervalIndex) {
			const raw =
				typeof value === "string"
					? value
					: (value && value.target && value.target.value) || ""
			const masked = applyTimeMask(raw)
			this.$set(interval, "endTime", masked)
			if (
				intervalIndex != null &&
				intervalIndex >= 0 &&
				intervalIndex < this.splitIntervals.length - 1
			) {
				const nextStart = this.getIntervalEndFull(interval)
				if (nextStart) {
					this.$set(this.splitIntervals[intervalIndex + 1], "start", nextStart)
				}
			}
		},
		onEndTimeKeydown(event, interval, intervalIndex) {
			const current = interval.endTime || ""
			const digits = current.replace(/\D/g, "")
			if (digits.length !== 4) return
			const key = event.key
			if (!/^\d$/.test(key)) return
			event.preventDefault()
			const masked = applyTimeMask(current + key)
			this.$set(interval, "endTime", masked)
			if (
				intervalIndex != null &&
				intervalIndex >= 0 &&
				intervalIndex < this.splitIntervals.length - 1
			) {
				const nextStart = this.getIntervalEndFull(interval)
				if (nextStart) {
					this.$set(this.splitIntervals[intervalIndex + 1], "start", nextStart)
				}
			}
		},
	},
}
</script>

<style scoped>
.split-auto-downtime-dialog-root >>> .base-dialog {
	z-index: 9998;
}

.split-downtime {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.split-downtime-summary {
	padding: 14px 16px;
	border-radius: 10px;
	border: 1px solid rgba(0, 0, 0, 0.12);
	background: linear-gradient(
		180deg,
		rgba(45, 45, 45, 0.04),
		rgba(45, 45, 45, 0.02)
	);
}

.split-downtime-summary__label {
	letter-spacing: 0.02em;
}

.split-downtime-summary__value {
	margin-top: 4px;
	font-size: 28px;
	line-height: 34px;
	font-weight: 700;
	color: #2d2d2d;
}

.split-downtime-summary__value--error {
	color: #b00020;
}

.split-downtime-summary__warning {
	display: flex;
	align-items: center;
	justify-content: center;
	color: #ed6c02;
}

.split-downtime-field-warning {
	display: flex;
	align-items: center;
}

.split-downtime-field-warning .text-caption {
	line-height: 1.2;
}

.split-downtime-row {
	display: flex;
	align-items: flex-end;
	gap: 16px;
	width: 100%;
}

.split-downtime-field {
	flex: 1;
	min-width: 0;
}

.split-downtime-interval-card {
	border: 1px solid rgba(0, 0, 0, 0.12);
	border-radius: 8px;
	background: #fafafa;
	padding: 0;
	margin-bottom: 12px;
	overflow: visible;
}

.split-downtime-interval-card:last-child {
	margin-bottom: 0;
}

.split-downtime-interval-card__header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 10px 16px;
	margin-bottom: 0;
	background: linear-gradient(
		135deg,
		rgba(45, 45, 45, 0.06) 0%,
		rgba(45, 45, 45, 0.02) 100%
	);
	border-bottom: 1px solid rgba(0, 0, 0, 0.08);
	border-left: 3px solid #2d2d2d;
}

.split-downtime-interval-card__header-left {
	display: flex;
	align-items: center;
	gap: 10px;
	min-width: 0;
}

.split-downtime-interval-card__duration {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	flex-shrink: 0;
	padding: 4px 10px;
	background: rgba(45, 45, 45, 0.08);
	border-radius: 6px;
	font-size: 0.8125rem;
	font-weight: 600;
	color: #2d2d2d;
	letter-spacing: 0.02em;
}

.split-downtime-interval-card__duration-icon {
	color: rgba(45, 45, 45, 0.6) !important;
}

.split-downtime-interval-card__duration-text {
	line-height: 1.2;
}

.split-downtime-interval-card__number {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 24px;
	height: 24px;
	padding: 0 6px;
	font-size: 0.75rem;
	font-weight: 700;
	color: #fff;
	background: #2d2d2d;
	border-radius: 6px;
	line-height: 1;
}

.split-downtime-interval-card__title {
	font-size: 0.8125rem;
	font-weight: 600;
	color: #2d2d2d;
	letter-spacing: 0.02em;
}

.split-downtime-interval-row {
	padding: 14px 16px;
	margin-bottom: 0;
}

.split-downtime-interval-card__actions {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 12px;
	margin-top: 0;
	padding: 12px 16px;
	border-top: 1px solid rgba(0, 0, 0, 0.08);
	background: rgba(0, 0, 0, 0.02);
}

.split-downtime-btn-split,
.split-downtime-btn-delete {
	text-transform: none;
	letter-spacing: 0.02em;
}

.split-downtime-edit-fields {
	padding-top: 4px;
	border-top: 1px solid rgba(0, 0, 0, 0.08);
}

.split-downtime-interval-separator {
	display: flex;
	align-items: center;
	align-self: flex-end;
	gap: 8px;
	padding-bottom: 8px;
	flex-shrink: 0;
}

.split-downtime-interval-separator__line {
	width: 24px;
	height: 1px;
	background: linear-gradient(
		90deg,
		transparent,
		rgba(45, 45, 45, 0.25) 20%,
		rgba(45, 45, 45, 0.35) 50%,
		rgba(45, 45, 45, 0.25) 80%,
		transparent
	);
	border-radius: 1px;
}

.split-downtime-interval-separator__icon {
	color: rgba(45, 45, 45, 0.5) !important;
	flex-shrink: 0;
}

.split-downtime-field-end {
	position: relative;
}

.split-downtime-end-row {
	display: flex;
	align-items: stretch;
	gap: 12px;
}

.split-downtime-end-date-wrap {
	position: relative;
	flex: 0 0 auto;
	min-width: 140px;
	overflow: visible;
}

.split-downtime-end-date-trigger {
	display: flex;
	align-items: center;
	justify-content: space-between;
	min-height: 40px;
	padding: 0 16px;
	border: 1px solid rgba(0, 0, 0, 0.38);
	border-radius: 4px;
	background: #fff;
	font-size: 0.875rem;
	cursor: pointer;
	transition: border-color 0.2s, box-shadow 0.2s;
}

.split-downtime-end-date-trigger:hover:not(
		.split-downtime-end-date-trigger--readonly
	) {
	border-color: rgba(0, 0, 0, 0.87);
}

.split-downtime-end-date-trigger--readonly {
	cursor: default;
	background: #f5f5f5;
	color: rgba(0, 0, 0, 0.38);
}

.split-downtime-end-time-field {
	flex: 1;
	min-width: 0;
}

.split-downtime-date-card {
	position: absolute;
	top: 100%;
	left: 0;
	z-index: 1000;
	margin-top: 4px;
	padding: 12px 16px;
	min-width: 220px;
	border-radius: 12px;
	box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.split-downtime-date-card__title {
	font-size: 0.75rem;
	font-weight: 600;
	color: rgba(0, 0, 0, 0.6);
	text-transform: uppercase;
	letter-spacing: 0.05em;
	margin-bottom: 10px;
}

.split-downtime-date-card__options {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.split-downtime-date-card__btn {
	justify-content: flex-start;
	text-transform: none;
	letter-spacing: 0.02em;
}

.split-downtime-date-card__btn--active {
	background: rgba(45, 45, 45, 0.08) !important;
	border-color: #2d2d2d !important;
	color: #2d2d2d !important;
}

.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.2s;
}
.fade-enter,
.fade-leave-to {
	opacity: 0;
}

.split-validation-dialog__intro {
	color: rgba(0, 0, 0, 0.7);
	line-height: 1.5;
}

.split-validation-dialog__list {
	margin: 0;
	padding-left: 20px;
	list-style: none;
}

.split-validation-dialog__item {
	display: flex;
	align-items: flex-start;
	padding: 6px 0;
	font-size: 0.875rem;
	line-height: 1.4;
	color: #2d2d2d;
}

.split-validation-dialog__item .v-icon {
	flex-shrink: 0;
	margin-top: 2px;
}
</style>
