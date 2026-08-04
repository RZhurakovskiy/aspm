<template>
	<v-btn
		@click="handleClick"
		text
		class="d-flex align-content-space-around ml-auto mb-5"
	>
		<span>Добавить сотрудника</span>
		<v-img
			src="../../../../public/icon-project/add-downtime-icon.svg"
			width="25"
			class="ml-5"
		></v-img>
	</v-btn>
</template>

<script>
export default {
	methods: {
		handleClick() {
			this.$emit('click')
		},
	},
}
</script>
