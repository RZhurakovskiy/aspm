<template>
	<v-btn color="#2d2d2d" class="white--text" @click="windowAddDefect()"
		>Добавить дефект первого уровня</v-btn
	>
</template>

<script>
export default {
	name: 'AddDefectButton',
	methods: {
		windowAddDefect() {
			this.$store.dispatch('stateModalWindow/toggleModalAdd')
		},
	},
}
</script>
