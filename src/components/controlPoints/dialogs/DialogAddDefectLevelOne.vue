<template>
	<v-dialog width="600" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-10 d-flex justify-center"
			>
				Дефект 1 уровня:
			</v-card-title>

			<v-card-text>
				<v-row>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<v-autocomplete
							class="mt-2"
							:items="defectsListOneLevel"
							item-text="lvl1_title"
							item-value="lvl1_id"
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
					@click="isLocalDialogVisible = false"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					:disabled="!isFormValid"
					@click="saveDefectOneLevel()"
				>
					СОХРАНИТЬ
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
		dialogAddDefectLevelOne: Boolean,
		defectValue: Number,
		defectsListOneLevel: Array,
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogAddDefectLevelOne,
			localDefectValue: this.defectValue,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		dialogAddDefectLevelOne(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogAddDefectLevelOne', newVal)
		},
		defectValue(newVal) {
			this.localDefectValue = newVal
		},
		localDefectValue(newVal) {
			this.$emit('update:defectValue', newVal)
		},
	},
	methods: {
		saveDefectOneLevel() {
			this.$emit('save-defect-one-level', this.localDefectValue)

			this.isLocalDialogVisible = false

			this.localDefectValue = null
		},
	},
	computed: {
		isFormValid() {
			return !!this.localDefectValue
		},
	},
}
</script>
