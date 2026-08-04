<template>
	<div>
		<v-menu
			ref="menu"
			v-model="menu"
			:close-on-content-click="false"
			transition="scale-transition"
			offset-y
			min-width="auto"
		>
			<template v-slot:activator="{ on }">
				<v-text-field
					v-model="internalDate"
					solo
					dense
					background-color="grey lighten-5"
					:label="dateLabel"
					prepend-icon="mdi-calendar"
					readonly
					v-on="on"
				></v-text-field>
			</template>
			<v-date-picker
				v-model="internalDate"
				locale="ru-RU"
				:first-day-of-week="1"
			></v-date-picker>
		</v-menu>
	</div>
</template>

<script>
export default {
	model: {
		prop: "date",
		event: "input",
	},
	props: {
		date: {
			type: [String, null],
			default: null,
		},
		dateLabel: {
			type: String,
			default: "",
		},
	},
	data() {
		return {
			menu: false,
			internalDate: this.date,
		}
	},
	watch: {
		date(newVal) {
			this.internalDate = newVal
		},
		internalDate(newVal) {
			this.$emit("input", newVal)
		},
	},
	methods: {
		resetDate() {
			this.internalDate = null
			this.$emit("input", null)
		},
	},
}
</script>
