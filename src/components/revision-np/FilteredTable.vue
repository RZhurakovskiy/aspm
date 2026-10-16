<template>
	<!-- Верстка повторяется в компоненте ReportsFilter на странице ProgressReport.vue. Можно вынести в general-ui -->
	<div class="d-flex align-center">
		<span class="text-caption mr-3">Выбор участка</span>
		<v-autocomplete
			class="custom-autocomplete mr-2"
			outlined
			solo
			dense
			:items="areasList"
			item-text="area_title"
			item-value="id"
			hide-details
			v-model="localAreaId"
		>
		</v-autocomplete>
		<span class="text-caption mr-3">Выберите период дат:</span>
		<v-menu
			v-model="rangeMenu"
			:close-on-content-click="false"
			transition="scale-transition"
			offset-y
			min-width="auto"
		>
			<template v-slot:activator="{ on }">
				<v-text-field
					v-model="rangeText"
					readonly
					solo
					dense
					hide-details
					class="range-input"
					background-color="grey lighten-5"
					prepend-icon="mdi-calendar"
					v-on="on"
				></v-text-field>
			</template>
			<v-date-picker
				v-model="range"
				range
				locale="ru-RU"
				:first-day-of-week="1"
			>
				<v-spacer></v-spacer>
				<v-btn text color="#2d2d2d" @click="rangeMenu = false">OK</v-btn>
			</v-date-picker>
		</v-menu>
	</div>
</template>

<script>
export default {
	props: {
		dateStart: String,
		dateEnd: String,
		areaId: [String, Number],
		areasList: Array,
	},
	data() {
		return {
			// Временные данные. Будут приниматься в props
			localLayoutsList: [
				{
					id: 1,
					title: 'Экструзия',
				},
				{
					id: 2,
					title: 'Финал',
				},
			],
			localDateStart: this.dateStart,
			localDateEnd: this.dateEnd,
			localAreaId: this.areaId,
			rangeMenu: false,
			range: this.dateStart && this.dateEnd ? [this.dateStart, this.dateEnd] : [],
		}
	},
	computed: {
		rangeText() {
			if (this.localDateStart && this.localDateEnd) {
				return `${this.localDateStart} — ${this.localDateEnd}`
			}
			return ''
		},
	},
	watch: {
		// отслеживание мутации пропса date_start
		dateStart(newVal) {
			this.localDateStart = newVal
			this.range =
				newVal && this.localDateEnd ? [newVal, this.localDateEnd] : []
		},
		localDateStart(newVal) {
			this.$emit('update:dateStart', newVal)
		},
		// отслеживание мутации пропса date_end
		dateEnd(newVal) {
			this.localDateEnd = newVal
			this.range =
				this.localDateStart && newVal ? [this.localDateStart, newVal] : []
		},
		localDateEnd(newVal) {
			this.$emit('update:dateEnd', newVal)
		},
		areaId(newVal) {
			this.localAreaId = newVal
		},
		localAreaId(newVal) {
			this.$emit('update:areaId', newVal)
		},
		range(newVal) {
			if (Array.isArray(newVal) && newVal.length === 2) {
				this.localDateStart = newVal[0]
				this.localDateEnd = newVal[1]
			} else if (!newVal || newVal.length === 0) {
				this.localDateStart = null
				this.localDateEnd = null
			}
		},
	},
	methods: {},
}
</script>

<style scoped>
.range-input {
	min-width: 280px;
}
</style>
