<template>
	<v-dialog width="600" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-10 d-flex justify-center"
			>
				Дефект 2 уровня:
			</v-card-title>

			<v-card-text>
				<v-row>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Укажите название дефекта:</span>
						<v-text-field
							class="mt-2"
							v-model="localDefectsName"
							outlined
							dense
							label="Название дефекта"
						></v-text-field>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
				<v-row>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<v-autocomplete
							class="mt-2"
							:items="defectsListOneLevelReplace"
							item-text="title"
							item-value="id"
							v-model="localDefectValue"
							outlined
							dense
							label="Дефекты первого уровня"
						></v-autocomplete>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
			</v-card-text>
			<v-divider></v-divider>

			<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeDialogAddDefect()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					@click="saveDefectTwoLevel()"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

export default {
	props: {
		dialogAddDefectLevelTwo: {
			type: Boolean,
			required: true,
		},
		defects_name: {
			type: String,
			required: true,
		},
		defectValue: Number,
		defectsListOneLevelReplace: Array,
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogAddDefectLevelTwo,
			localDefectsName: this.defects_name,
			localDefectValue: this.defectValue,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		dialogAddDefectLevelTwo(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogAddDefectLevelTwo', newVal)
		},
		defects_name(newVal) {
			this.localDefectsName = newVal
		},
		localDefectsName(newVal) {
			this.$emit('update:defects_name', newVal)
		},
		defectValue(newVal) {
			this.localDefectValue = newVal
		},
		localDefectValue(newVal) {
			this.$emit('update:defectValue', newVal)
		},
	},
	methods: {
		saveDefectTwoLevel() {
			// Сохранение данных
			this.$emit(
				'save-defect-two-level',
				this.localDefectsName,
				this.localDefectValue
			)

			this.isLocalDialogVisible = false

			this.localDefectsName = ''
			this.localDefectValue = null
		},
		closeDialogAddDefect() {
			this.isLocalDialogVisible = false
			this.localDefectsName = ''
			this.localDefectValue = null
		},
	},
	computed: {
		isButtonValid() {
			if (this.localDefectsName.length === 0) {
				return (this.isButtonDisabled = true)
			}
		},
	},
}
</script>
