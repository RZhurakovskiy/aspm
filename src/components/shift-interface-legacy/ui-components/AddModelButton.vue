<template>
	<v-btn text @click="isShowDialogAddModel()">
		Добавить модель
		<div
			style="
				background-color: #ececec;
				padding: 5px;
				border-radius: 50%;
				margin-left: 5px;
			"
		>
			<v-icon>mdi-plus</v-icon>
		</div>
	</v-btn>
</template>

<script>
export default {
	data() {
		return {}
	},
	methods: {
		isShowDialogAddModel() {
			this.$emit('isShowDialogAddModel')
		},
	},
}
</script>
