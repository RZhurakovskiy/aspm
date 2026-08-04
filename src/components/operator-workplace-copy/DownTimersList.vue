<template>
	<v-row dense>
		<v-col cols="4" v-for="(problem, index) in getDownTimers" :key="index">
			<v-card
				:color="(colors && colors[index] && colors[index].bgColor) || '#D1D1D1'"
				:style="{
					color:
						(colors && colors[index] && colors[index].textColor) || '#000000',
				}"
				class="text-center pt-4 pb-4 text-uppercase font-weight-bold"
				@click="changeStatusButton(index, problem)"
			>
				{{ problem.title }}
			</v-card>
		</v-col>
	</v-row>
</template>

<script>
export default {
	props: {
		colors: Array,
		getDownTimers: Array,
		statusWorkBatch: Boolean,
	},
	data() {
		return {}
	},
	methods: {
		changeStatusButton(index, problem) {
			this.$emit("changeStatusButton", index, problem)
		},
	},
}
</script>
