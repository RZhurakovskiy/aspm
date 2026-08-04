<template>
	<div class="text-caption d-flex align-center">
		<span class="mr-5">Показать пересмотренные модели</span>
		<v-switch
			@click="filterChecker()"
			v-model="localCheckerValue"
			color="#2d2d2d"
		></v-switch>
	</div>
</template>

<script>
export default {
	props: {
		checkerValue: Boolean,
	},
	data() {
		return {
			localCheckerValue: this.checkerValue,
		}
	},
	watch: {
		checkerValue(newVal) {
			this.localCheckerValue = newVal
		},
		localCheckerValue(newVal) {
			this.$emit('update:checkerValue', newVal)
		},
	},
	methods: {
		filterChecker() {
			this.$emit('filterChecker', this.localCheckerValue)
		},
	},
}
</script>
