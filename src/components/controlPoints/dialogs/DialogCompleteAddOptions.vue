<template>
	<v-dialog width="400" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5"
			>
				<v-row>
					<v-col>Добавить настройку:</v-col>
				</v-row>
			</v-card-title>
			<v-card-text>
				<v-row>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Название настройки</span>
						<v-text-field
							v-model="localNameOptions"
							outlined
							dense
							class="mt-2"
						></v-text-field>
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
					@click="completeAddOptions()"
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
	// пропсы из родительского компонента
	props: {
		dialogCompleteAddOptions: {
			type: Boolean,
			required: true,
		},
		name_options: {
			type: String,
			required: false,
		},
	},
	data() {
		return {
			// локальные переменные компонента для отслеживания мутации
			isLocalDialogVisible: this.dialogCompleteAddOptions,
			localNameOptions: this.name_options,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		dialogCompleteAddOptions(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogCompleteAddOptions', newVal)
		},

		// обновление состояния v-model переменной наименования опции в родительском компоненте передаваемой из props
		name_options(newVal) {
			this.localNameOptions = newVal
		},
		localNameOptions(newVal) {
			this.$emit('update:name_options', newVal)
		},
	},
	methods: {
		// emit фнкции сохранения новой точтки простоя в родительский компонент
		completeAddOptions() {
			this.$emit('completeAddOptions', this.localNameOptions)
			this.localNameOptions = ''
		},
	},
	computed: {
		isFormValid() {
			return this.localNameOptions !== ''
		},
	},
}
</script>
