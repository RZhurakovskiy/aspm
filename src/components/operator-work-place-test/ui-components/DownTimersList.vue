<template>
	<div class="downtime-grid" id="tour-downtime-card">
		<v-card
			v-for="(problem, index) in problems_area"
			:key="index"
			:disabled="statusWorkBatch || problem.auto_dt_not_click"
			class="downtime-card"
			:style="{
				backgroundColor: colors[index]?.bgColor || '#d2d2d2',
				color: colors[index]?.textColor || '#000000',
			}"
			@click="onCardClick(index, problem)"
		>
			<div class="downtime-card__title">{{ problem.title }}</div>
			<div v-if="hasActiveTimer(problem)" class="downtime-card__timer">
				<div>{{ formatElapsedTime(problem) }}</div>
			</div>
			<v-chip
				v-if="problem.auto_dt_not_click"
				small
				class="downtime-card__chip"
				color="#718896"
				text-color="white"
			>
				Автоматический простой
			</v-chip>
		</v-card>
	</div>
</template>

<script>
export default {
	props: {
		colors: Array,
		problems_area: Array,
		statusWorkBatch: Boolean,
		currentTime: {
			type: [Date, Number, String],
			default: () => new Date(),
		},
	},
	data() {
		return {}
	},
	methods: {
		getTimerStartDate(problem) {
			const timeStart = problem?.timer_last?.time_start
			if (!timeStart) return null

			const startDate = new Date(timeStart)
			return Number.isNaN(startDate.getTime()) ? null : startDate
		},
		hasActiveTimer(problem) {
			return (
				problem?.point_active === "включен" &&
				this.getTimerStartDate(problem) !== null
			)
		},
		getElapsedSeconds(problem) {
			const startDate = this.getTimerStartDate(problem)
			const currentDate = new Date(this.currentTime)
			if (!startDate || Number.isNaN(currentDate.getTime())) return 0

			return Math.max(
				0,
				Math.floor((currentDate.getTime() - startDate.getTime()) / 1000),
			)
		},
		formatElapsedTime(problem) {
			const elapsedSeconds = this.getElapsedSeconds(problem)
			const hours = Math.floor(elapsedSeconds / 3600)
			const minutes = Math.floor((elapsedSeconds % 3600) / 60)
			const seconds = elapsedSeconds % 60

			if (hours > 0) {
				return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
					2,
					"0",
				)}:${String(seconds).padStart(2, "0")}`
			}

			return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
				2,
				"0",
			)}`
		},
		onCardClick(index, problem) {
			if (this.statusWorkBatch || problem.auto_dt_not_click) return
			this.changeStatusButton(index, problem)
		},
		changeStatusButton(index, problem) {
			this.$emit("changeStatusButton", index, problem)
		},
	},
}
</script>

<style scoped>
.downtime-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
	gap: 5px;
}

.downtime-card {
	padding: 10px;
	background-color: #d2d2d2;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	gap: 6px;
	min-height: 104px;
	min-width: 250px;
	text-align: center;
	border-radius: 5px;
	cursor: pointer;
	transition: background-color 0.2s;
	font-weight: bold;
}

.downtime-card__title {
	line-height: 1.2;
}

.downtime-card__timer {
	font-size: 32px;
	font-weight: 700;
	line-height: 1.25;
}

.downtime-card__chip {
	font-weight: 600;
	letter-spacing: 0.2px;
}

.downtime-card:hover {
	background-color: #bbbbbb;
}
</style>
