<template>
	<v-dialog v-model="localIsShowDialog" width="800">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5 pb-5 pt-5"
			>
				<span>{{ isEditMode ? 'Редактировать дефект' : 'Новый дефект' }}</span>
			</v-card-title>
			<v-card-text>
				<v-container>
					<v-row>
						<v-col cols="12">
							<v-text-field
								solo
								dense
								v-model="localDefectName"
								label="Название дефекта"
							></v-text-field>
						</v-col>
					</v-row>
				</v-container>
			</v-card-text>

			<v-card-actions class="pt-4 pb-4">
				<v-spacer></v-spacer>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					small
					@click="closeDialog"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					small
					:style="{ backgroundColor: accentBackground }"
					@click="saveDefect"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
export default {
	name: 'DialogAddDefect',
	props: {
		isShowDialog: Boolean,
		isEditMode: Boolean,
		defectName: String,
		defectDescription: String,
		defectCategory: String,
		categories: Array,
		accentBackgroundColor: String,
		accentBackground: String,
		buttonCanselBackground: String,
	},
	data() {
		return {
			localIsShowDialog: this.isShowDialog,
			localIsEditMode: this.isEditMode,
			localDefectName: this.defectName,
			localDefectDescription: this.defectDescription,
			localDefectCategory: this.defectCategory,
		}
	},
	watch: {
		isShowDialog(newVal) {
			this.localIsShowDialog = newVal
		},
		localIsShowDialog(newVal) {
			this.$emit('update:isShowDialog', newVal)
		},

		defectName(newVal) {
			this.localDefectName = newVal
		},
		localDefectName(newVal) {
			this.$emit('update:defectName', newVal)
		},
	},
	mounted() {},

	methods: {
		closeDialog() {
			this.$emit('close-dialog')
		},
		saveDefect() {
			this.$emit('save-defect', this.localDefectName)
		},
	},
}
</script>
