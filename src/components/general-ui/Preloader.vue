<template>
	<v-overlay :value="isShowPreloader" color="#fff" opacity="1">
		<v-progress-circular indeterminate color="#2D2D2D" size="32" />
		<p class="black--text mt-2">Загрузка данных</p>
	</v-overlay>
</template>

<script>
export default {
	props: {
		isShowPreloader: Boolean,
	},
	data() {
		return {
			loading: true,
		}
	},
}
</script>
