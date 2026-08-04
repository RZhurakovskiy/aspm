<template>
	<v-dialog width="800" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				class="text-subtitle-2 text-center white--text"
				style="background-color: #2d2d2d"
			>
				Выберите необходимую модель для отображения технического листа:
			</v-card-title>
			<v-card-text class="pt-5">
				<v-row>
					<v-col v-for="model in modelListDialog" :key="model">
						<v-btn
							@click="handleModelSelected(model)"
							class="mb-5 white--text"
							style="background-color: #718896"
						>
							{{ model }}</v-btn
						>
					</v-col>
				</v-row>
			</v-card-text>
			<v-card-actions class="d-flex justify-center">
				<v-btn
					class="white--text pt-3 pb-3"
					style="background-color: #2d2d2d"
					width="160px"
					@click="closeDialog()"
				>
					закрыть
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
export default {
	props: {
		isShowDialogModelSelection: {
			type: Boolean,
			required: true,
		},
		modelListDialog: {
			type: Array,
			default: () => [],
		},

		accentBackground: {
			type: String,
		},
		buttonCanselBackground: {
			type: String,
		},
		accentBackgroundColor: {
			type: String,
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.isShowDialogModelSelection,
		}
	},
	watch: {
		isShowDialogModelSelection(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:isShowDialogModelSelection', newVal)
		},
	},
	methods: {
		handleModelSelected(model) {
			this.$emit('handleModelSelected', model)
		},
		closeDialog() {
			this.isLocalDialogVisible = false
		},
	},
}
</script>
