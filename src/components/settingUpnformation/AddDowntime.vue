<template>
	<div>
		<v-dialog v-model="localDialogVisible" width="600">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-10 d-flex justify-center"
				>
					Редактирование простоев:
				</v-card-title>
				<v-card-text class="mt-10">
					<v-row dense>
						<v-col class="mt-3">Простои</v-col>
						<v-col>
							<v-autocomplete
								v-model="localSelectedItems"
								:items="downtime_list"
								item-text="title"
								item-value="id"
								outlined
								dense
								label="Простои"
								multiple
								chips
								deletable-chips
							></v-autocomplete>
						</v-col>
					</v-row>
				</v-card-text>

				<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="closeDialog()"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="saveProblem()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
export default {
	components: {},
	props: {
		// Булевые переменные принимаемые в компонент через props
		dialogVisible: {
			type: Boolean,
			required: true,
		},

		// v-model переменные принимаемые в компонент через props
		layout_id: {
			type: Number,
			required: false,
		},
		// массивы принимаемые в компонент через props
		downtime_list: {
			type: Array,
			default: () => [],
		},
		selectedItems: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			localDialogVisible: this.dialogVisible,
			localSelectedItems: this.selectedItems,

			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		// обновление состояния переменной в родительском компоненте передаваемой из props для дилогового окна
		dialogVisible(newVal) {
			this.localDialogVisible = newVal
		},
		localDialogVisible(newVal) {
			this.$emit('update:dialogVisible', newVal)
		},

		selectedItems(newVal) {
			this.localSelectedItems = newVal
		},
		localSelectedItems(newVal) {
			this.$emit('update:selectedItems', newVal)
		},
	},
	methods: {
		closeDialog() {
			this.localDialogVisible = false
		},
		saveProblem() {
			this.$emit('saveProblem')
		},
	},
}
</script>
