<template>
	<div class="custom-calendar" ref="calendarRoot" :style="containerStyle">
		<button
			ref="calendarInput"
			class="calendar-input"
			type="button"
			@click="toggleCalendar"
		>
			<span class="calendar-input__icon" aria-hidden="true">
				<v-icon color="#718896">mdi-calendar-month</v-icon>
			</span>
			<span class="calendar-input__text">
				<span v-if="showLabel" class="calendar-input__label">{{
					inputLabel
				}}</span>
				<span class="calendar-input__value">{{ displayValue }}</span>
			</span>
			<span
				v-if="selectedDate"
				class="calendar-input__clear"
				aria-hidden="true"
				@click.stop="clearDate"
			>
				×
			</span>
			<span class="calendar-input__chevron" aria-hidden="true">
				<v-icon small>mdi-chevron-down</v-icon>
			</span>
		</button>

		<transition name="calendar-fade">
			<div
				v-if="isCalendarOpen"
				ref="calendarPanel"
				class="calendar-panel"
				:style="panelStyle"
			>
				<div class="calendar-header">
					<button class="nav-btn" type="button" @click="goToPrevMonth">
						&#8249;
					</button>
					<div class="current-month">{{ monthTitle }}</div>
					<button class="nav-btn" type="button" @click="goToNextMonth">
						&#8250;
					</button>
				</div>
				<div class="weekday-row">
					<div v-for="weekday in weekdayNames" :key="weekday" class="weekday">
						{{ weekday }}
					</div>
				</div>
				<div class="days-grid">
					<button
						v-for="day in calendarDays"
						:key="day.key"
						type="button"
						class="day-cell"
						:class="{
							'is-other-month': !day.inCurrentMonth,
							'is-today': day.isToday,
							'is-selected': day.isSelected,
						}"
						@click="selectDate(day.date)"
					>
						{{ day.label }}
					</button>
				</div>
			</div>
		</transition>
	</div>
</template>

<script>
const formatDateValue = date => {
	if (!date) return null
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, "0")
	const day = String(date.getDate()).padStart(2, "0")
	return `${year}-${month}-${day}`
}

const createDateOrNull = value => {
	if (!value) return null
	const parsed = new Date(value)
	return Number.isNaN(parsed.getTime()) ? null : parsed
}

export default {
	name: "CustomCalendar",
	model: {
		prop: "value",
		event: "input",
	},
	props: {
		value: {
			type: String,
			default: null,
		},
		locale: {
			type: String,
			default: "ru-RU",
		},
		inputLabel: {
			type: String,
			default: "Дата",
		},
		showLabel: {
			type: Boolean,
			default: false,
		},
		width: {
			type: [String, Number],
			default: 220,
		},
	},
	data() {
		const today = new Date()
		const initialSelected = createDateOrNull(this.value)
		return {
			today,
			viewDate: initialSelected ? new Date(initialSelected) : today,
			selectedDate: initialSelected,
			weekdayNames: ["ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "ВС"],
			isCalendarOpen: false,
			panelPosition: {
				left: 0,
				top: 0,
				width: null,
			},
		}
	},
	computed: {
		containerStyle() {
			return {
				width:
					typeof this.width === "number"
						? `${this.width}px`
						: this.width || "auto",
			}
		},
		panelStyle() {
			const styles = {
				left: `${this.panelPosition.left}px`,
				top: `${this.panelPosition.top}px`,
			}
			if (this.panelPosition.width) {
				styles.width = `${this.panelPosition.width}px`
			}
			return styles
		},
		displayValue() {
			if (!this.selectedDate) {
				return "Не выбрана"
			}
			return this.selectedDate.toLocaleDateString(this.locale, {
				day: "2-digit",
				month: "long",
				year: "numeric",
			})
		},
		monthTitle() {
			return this.viewDate.toLocaleDateString(this.locale, {
				month: "long",
				year: "numeric",
			})
		},
		calendarDays() {
			const firstOfMonth = new Date(
				this.viewDate.getFullYear(),
				this.viewDate.getMonth(),
				1
			)
			const startWeekday = (firstOfMonth.getDay() + 6) % 7
			const days = []

			for (let i = startWeekday; i > 0; i -= 1) {
				const date = new Date(firstOfMonth)
				date.setDate(date.getDate() - i)
				days.push(this.buildDay(date, false))
			}

			const daysInMonth = new Date(
				this.viewDate.getFullYear(),
				this.viewDate.getMonth() + 1,
				0
			).getDate()

			for (let i = 1; i <= daysInMonth; i += 1) {
				const date = new Date(
					this.viewDate.getFullYear(),
					this.viewDate.getMonth(),
					i
				)
				days.push(this.buildDay(date, true))
			}

			while (days.length < 42) {
				const date = new Date(days[days.length - 1].date)
				date.setDate(date.getDate() + 1)
				days.push(this.buildDay(date, false))
			}

			return days
		},
	},
	watch: {
		value(newVal) {
			const parsed = createDateOrNull(newVal)
			this.selectedDate = parsed
			if (parsed) {
				this.viewDate = new Date(parsed)
			}
		},
	},
	mounted() {
		document.addEventListener("click", this.handleClickOutside)
		window.addEventListener("resize", this.updatePanelPosition)
		window.addEventListener("scroll", this.updatePanelPosition, true)
	},
	beforeDestroy() {
		document.removeEventListener("click", this.handleClickOutside)
		window.removeEventListener("resize", this.updatePanelPosition)
		window.removeEventListener("scroll", this.updatePanelPosition, true)
	},
	methods: {
		clearDate() {
			this.selectedDate = null
			this.$emit("input", null)

			this.viewDate = new Date(this.today)
		},
		buildDay(date, inCurrentMonth) {
			const label = date.getDate()
			const key = `${date.getFullYear()}-${date.getMonth()}-${label}`
			const isToday = date.toDateString() === this.today.toDateString()
			const isSelected =
				this.selectedDate &&
				date.toDateString() === this.selectedDate.toDateString()
			return {
				key,
				label,
				date,
				inCurrentMonth,
				isToday,
				isSelected,
			}
		},
		goToPrevMonth() {
			this.viewDate = new Date(
				this.viewDate.getFullYear(),
				this.viewDate.getMonth() - 1,
				1
			)
		},
		goToNextMonth() {
			this.viewDate = new Date(
				this.viewDate.getFullYear(),
				this.viewDate.getMonth() + 1,
				1
			)
		},
		selectDate(date) {
			this.selectedDate = new Date(date)
			const formatted = formatDateValue(this.selectedDate)
			this.$emit("input", formatted)
			this.isCalendarOpen = false
		},
		toggleCalendar() {
			this.isCalendarOpen = !this.isCalendarOpen
			if (this.isCalendarOpen) {
				this.$nextTick(this.updatePanelPosition)
			}
		},
		handleClickOutside(event) {
			const root = this.$refs.calendarRoot
			if (!root || root.contains(event.target)) {
				return
			}
			this.isCalendarOpen = false
		},
		updatePanelPosition() {
			if (!this.isCalendarOpen) return
			const inputEl = this.$refs.calendarInput
			const panelEl = this.$refs.calendarPanel
			if (!inputEl) return
			const rect = inputEl.getBoundingClientRect()
			const panelHeight = panelEl ? panelEl.offsetHeight : 0
			const viewportHeight = window.innerHeight
			const viewportWidth = window.innerWidth

			let top = rect.bottom + 8
			if (panelHeight && top + panelHeight > viewportHeight - 8) {
				top = rect.top - panelHeight - 8
				if (top < 8) {
					top = 8
				}
			}

			let left = rect.left
			let width = rect.width
			if (left + width > viewportWidth - 8) {
				left = viewportWidth - width - 8
			}
			if (left < 8) {
				left = 8
			}
			this.panelPosition = {
				left,
				top,
				width,
			}
		},
		clearDate() {
			this.selectedDate = null
			this.$emit("input", null)

			this.viewDate = new Date(this.today)
		},
	},
}
</script>

<style scoped>
.custom-calendar {
	font-family: "Roboto", sans-serif;
	position: relative;
	display: flex;
	align-items: center;
}
.calendar-input {
	width: 100%;
	display: flex;
	align-items: center;
	justify-content: space-between;
	border: 1px solid #2d2d2d80;
	border-radius: 5px;
	padding: 7px 8px;
	background-color: transparent;
	cursor: pointer;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
	transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.calendar-input:hover,
.calendar-input:focus-visible {
	border-color: #718896;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}
.calendar-input__icon svg,
.calendar-input__chevron svg {
	width: 18px;
	height: 18px;
	fill: #718896;
}
.calendar-input__text {
	text-align: left;

	margin: 0 12px;
}
.calendar-input__label {
	font-size: 11px;
	text-transform: uppercase;
	color: #818181;
	letter-spacing: 0.08em;
}
.calendar-input__value {
	font-size: 14px;
	font-weight: 600;
	color: #2d2d2d;
}
.calendar-panel {
	background: #fff;
	border: 1px solid #d9d9d9;
	border-radius: 8px;
	padding: 16px;
	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.16);
	position: fixed;
	z-index: 9999;
	height: 270px;
	display: flex;
	flex-direction: column;
}
.calendar-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 12px;
	text-transform: uppercase;
	font-weight: 600;
	color: #2d2d2d;
}
.nav-btn {
	background: none;
	border: none;
	font-size: 18px;
	width: 32px;
	height: 32px;
	border-radius: 50%;
	cursor: pointer;
	transition: background-color 0.2s ease;
}
.nav-btn:hover {
	background-color: rgba(0, 0, 0, 0.06);
}
.weekday-row {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	margin-bottom: 8px;
	color: #8b8b8b;
	font-size: 12px;
	text-transform: uppercase;
}
.weekday {
	text-align: center;
	font-weight: 600;
}
.days-grid {
	flex: 0.7;
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	grid-template-rows: repeat(6, 1fr);
	gap: 4px;
}
.day-cell {
	height: 100%;
	border: none;
	border-radius: 6px;
	background: none;
	font-size: 14px;
	cursor: pointer;
	transition: background-color 0.15s ease, color 0.15s ease;
}
.day-cell:hover {
	background-color: rgba(113, 136, 150, 0.15);
}
.is-other-month {
	color: #c1c1c1;
}
.is-today {
	border: 1px solid #718896;
}
.is-selected {
	border: 1px solid #2d2d2d;
	background-color: #718896;
	color: #fff;
}
.calendar-fade-enter-active,
.calendar-fade-leave-active {
	transition: opacity 0.15s ease, transform 0.15s ease;
}
.calendar-fade-enter,
.calendar-fade-leave-to {
	opacity: 0;
	transform: translateY(-4px);
}

.calendar-input__clear {
	color: #8b8b8b;
	font-size: 17px;
	line-height: 1;
	cursor: pointer;
	opacity: 0.8;
	transition: opacity 0.2s ease;
}
.calendar-input__clear:hover {
	opacity: 1;
	color: #2d2d2d;
}
</style>
