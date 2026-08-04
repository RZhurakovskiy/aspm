<template>
	<v-dialog v-model="isLocalDialogVisible" width="600px">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5"
			>
				<v-row>
					<v-col>Добавление нового сотрудника:</v-col>
				</v-row>
			</v-card-title>

			<v-card-text class="text-subtitle-2 text-left">
				<v-row dense>
					<v-col cols="5">
						<v-row>
							<v-col>
								<span class="font-weight-bold">Фамилия:</span>
								<v-text-field
									v-model="localSurname"
									outlined
									dense
									class="mt-2"
								></v-text-field>
							</v-col>
						</v-row>
						<v-row class="mt-16 mb-5">
							<v-col></v-col>
						</v-row>
						<v-row dense>
							<v-col>
								<span class="font-weight-bold">Должность:</span>
								<v-text-field
									v-model="localPosition"
									outlined
									dense
									class="mt-2"
								></v-text-field>
							</v-col>
						</v-row>
					</v-col>
					<v-spacer></v-spacer>
					<v-col cols="5">
						<v-row dense>
							<v-col>
								<span class="font-weight-bold">Имя:</span>
								<v-text-field
									v-model="localName"
									outlined
									dense
									class="mt-2"
								></v-text-field>
							</v-col>
						</v-row>
						<v-row dense>
							<v-col>
								<span class="font-weight-bold">Отчество:</span>
								<v-text-field
									v-model="localLastname"
									outlined
									dense
									class="mt-2"
								></v-text-field>
							</v-col>
						</v-row>
						<v-row dense>
							<v-col>
								<span class="font-weight-bold">Департамент:</span>
								<v-autocomplete
									outlined
									dense
									filled
									:items="layouts_list"
									item-text="title"
									item-value="id"
									v-model="localDepartmentId"
									class="mt-2"
								></v-autocomplete>
							</v-col>
						</v-row>
					</v-col>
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
					@click="completeEditWorkers()"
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
		dialogEditPersonal: {
			type: Boolean,
			required: true,
		},
		surname: {
			type: String,
			required: false,
		},
		position: {
			type: String,
			required: false,
		},
		name: {
			type: String,
			required: false,
		},
		lastname: {
			type: String,
			required: false,
		},
		department_id: {
			type: Number,
			required: false,
		},
		layouts_list: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogEditPersonal,
			localSurname: this.surname,
			localPosition: this.position,
			localName: this.name,
			localLastname: this.lastname,
			localDepartmentId: this.department_id,

			// переменные цветов
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},

	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		dialogEditPersonal(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogEditPersonal', newVal)
		},

		// обновление состояния v-model переменных полей добавления нового пользователя передаваемых из props
		surname(newVal) {
			this.localSurname = newVal
		},
		localSurname(newVal) {
			this.$emit('update:surname', newVal)
		},

		position(newVal) {
			this.localPosition = newVal
		},
		localPosition(newVal) {
			this.$emit('update:position', newVal)
		},

		name(newVal) {
			this.localName = newVal
		},
		localName(newVal) {
			this.$emit('update:name', newVal)
		},

		lastname(newVal) {
			this.localLastname = newVal
		},
		localLastname(newVal) {
			this.$emit('update:lastname', newVal)
		},

		department_id(newVal) {
			this.localDepartmentId = newVal
		},
		localDepartmentId(newVal) {
			this.$emit('update:department_id', newVal)
		},
	},
	methods: {
		// emit фнкции сохранения нового пользователя в родительский компонент
		completeEditWorkers() {
			this.$emit(
				'completeEditWorkers',
				this.localSurname,
				this.localPosition,
				this.localName,
				this.localLastname,
				this.localDepartmentId
			)
		},
	},
	computed: {
		isFormValid() {
			return (
				this.localSurname &&
				this.localPosition &&
				this.localName &&
				this.localDepartmentId !== null
			)
		},
	},
}
</script>
