<template>
	<BaseDialog
		:value="isLocalDialogVisible"
		@input="val => (isLocalDialogVisible = val)"
	>
		<template #header>
			<div>Добавление нового сотрудника:</div>
		</template>

		<template #default>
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
		</template>

		<template #footer>
			<v-btn
				class="white--text"
				style="background-color: #718896"
				:style="{ backgroundColor: buttonCanselBackground }"
				@click="isLocalDialogVisible = false"
			>
				ОТМЕНА
			</v-btn>
			<v-btn
				class="ml-2 white--text"
				style="background-color: #2d2d2d"
				:disabled="!isFormValid"
				@click="completeAddWorker()"
			>
				сохранить
			</v-btn>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from "@/constans/colors.js"
export default {
	components: {
		BaseDialog,
	},
	props: {
		dialogAddPersonal: {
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
			isLocalDialogVisible: this.dialogAddPersonal,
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
		dialogAddPersonal(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:dialogAddPersonal", newVal)
		},

		// обновление состояния v-model переменных полей добавления нового пользователя передаваемых из props
		surname(newVal) {
			this.localSurname = newVal
		},
		localSurname(newVal) {
			this.$emit("update:surname", newVal)
		},

		position(newVal) {
			this.localPosition = newVal
		},
		localPosition(newVal) {
			this.$emit("update:position", newVal)
		},

		name(newVal) {
			this.localName = newVal
		},
		localName(newVal) {
			this.$emit("update:name", newVal)
		},

		lastname(newVal) {
			this.localLastname = newVal
		},
		localLastname(newVal) {
			this.$emit("update:lastname", newVal)
		},

		department_id(newVal) {
			this.localDepartmentId = newVal
		},
		localDepartmentId(newVal) {
			this.$emit("update:department_id", newVal)
		},
	},
	methods: {
		// emit фнкции сохранения нового пользователя в родительский компонент
		completeAddWorker() {
			this.$emit(
				"completeAddWorker",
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
