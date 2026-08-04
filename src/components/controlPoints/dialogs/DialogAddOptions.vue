<template>
	<div>
		<v-dialog
			width="600"
			v-model="isLocalDialogVisible"
			@click:outside="closeDialogAddOptions()"
		>
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-3"
				>
					<v-row>
						<v-col> Список настроек: </v-col>
					</v-row>
				</v-card-title>

				<v-card-text>
					<v-row dense>
						<v-col class="d-flex align-center">
							<v-checkbox
								label="вызов дежурного"
								color="#2d2d2d"
								@change="editProblemStatusMaitanence"
								v-model="localCheckboxActions"
							></v-checkbox>
						</v-col>
					</v-row>
					<div>
						<span v-if="maitanenceSipExternalName" class="font-weight-bold"
							>Выбранный дежурный: {{ maitanenceSipExternalName }}</span
						>
						<span v-else>Дежурный не выбран</span>
					</div>
					<v-row dense class="text-right">
						<v-col>
							<v-btn
								:style="{ backgroundColor: accentBackground }"
								width="160px"
								class="text-subtitle-2 white--text"
								@click="addOptions()"
								small
								>Добавить</v-btn
							>
						</v-col>
					</v-row>

					<v-row>
						<v-col cols="12">
							<v-data-table
								:headers="headers_options"
								:items="options_list"
								class="elevation-1 text-subtitle-2 ma-5 align-start"
								hide-default-footer
							></v-data-table>
						</v-col>
					</v-row>
					<v-row dense class="ml-4 mr-4">
						<v-col>
							<span class="text-caption font-weight-bold"
								>Классификация простоя:</span
							>
							<v-autocomplete
								@change="changeClassification"
								class="mt-1"
								outlined
								solo
								dense
								:items="typesDownTime"
								item-text="title"
								item-value="value"
								v-model="localTypeDowntime"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense class="ml-4 mr-4">
						<v-col cols="10">
							<span class="text-caption font-weight-bold"
								>Задайте интервал проигрывания звука:</span
							>
							<v-text-field
								v-model="localIntervalTime"
								type="number"
								solo
								dense
							></v-text-field>
						</v-col>
						<v-col cols="2" class="mt-6">
							<v-btn text small @click="setIntervalTime()"
								><v-icon>mdi-content-save</v-icon></v-btn
							>
						</v-col>
					</v-row>
				</v-card-text>
				<v-divider></v-divider>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn
						class="white--text"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="closeDialogAddOptions()"
					>
						закрыть
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-dialog v-model="showAssignResponsibleDialog" max-width="500px">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-3"
					>Выберите дежурного</v-card-title
				>
				<v-card-text>
					<v-autocomplete
						v-model="selectedResponsibleId"
						:items="skipExternal"
						item-text="comment"
						item-value="id"
						label="Дежурный"
						dense
						solo
					></v-autocomplete>
				</v-card-text>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn
						@click="saveResponsibleId()"
						class="white--text"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						>Сохранить</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<DialogCompleteAddOptions
			:dialogCompleteAddOptions.sync="dialogCompleteAddOptions"
			:name_options="name_options"
			@completeAddOptions="completeAddOptions"
		/>
	</div>
</template>

<script>
import DialogCompleteAddOptions from "@/components/controlPoints/dialogs/DialogCompleteAddOptions.vue"
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from "@/constans/colors.js"

export default {
	name: "DialogAddOptions",
	components: {
		DialogCompleteAddOptions,
	},
	props: {
		dialogAddOptions: {
			type: Boolean,
			required: true,
		},
		checkbox_actions: {
			type: Boolean,
			required: false,
		},
		headers_options: {
			type: Array,
			default: () => [],
		},
		options_list: {
			type: Array,
			default: () => [],
		},
		typesDownTime: Array,
		typeDownTime: String,
		saveIntervalTime: Number,
		skipExternal: Array,
		maitanenceSipExternalName: String,
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogAddOptions,
			localCheckboxActions: this.checkbox_actions,
			localHeadersOptins: this.headers_options,
			localIntervalTime: this.saveIntervalTime || 0,

			name_options: "",
			dialogCompleteAddOptions: false,

			showAssignResponsibleDialog: false, // <-- новая переменная
			responsiblePersons: [
				{ id: 1, name: "Иванов А.А." },
				{ id: 2, name: "Петров С.П." },
				{ id: 3, name: "Сидорова М.Л." },
			],
			selectedResponsibleId: null,

			localTypeDowntime: this.typeDownTime,

			// цвета
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		dialogAddOptions(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:dialogAddOptions", newVal)
		},

		checkbox_actions(newVal) {
			this.localCheckboxActions = newVal
		},
		localCheckboxActions(newVal) {
			this.$emit("update:checkbox_actions", newVal)
		},

		headers_options(newVal) {
			this.localLineId = newVal
		},
		localLineId(newVal) {
			this.$emit("update:headers_options", newVal)
		},

		typeDownTime(newVal) {
			this.localTypeDowntime = newVal
		},
		localTypeDowntime(newVal) {
			this.$emit("update:typeDownTime", newVal)
		},

		saveIntervalTime(newVal) {
			this.localIntervalTime = newVal
		},
		localIntervalTime(newVal) {
			this.$emit("update:saveIntervalTime", newVal)
		},
	},
	methods: {
		closeDialogAddOptions() {
			this.$emit("closeDialogAddOptions")
		},
		addOptions() {
			this.dialogCompleteAddOptions = true
		},
		changeClassification(classificationDownTime) {
			this.$emit("changeClassification", classificationDownTime)
		},
		editProblemStatusMaitanence() {
			this.$emit("editProblemStatusMaitanence", this.localCheckboxActions)

			if (this.localCheckboxActions) {
				this.showAssignResponsibleDialog = true
			}
		},
		completeAddOptions(nameOptions) {
			this.$emit("completeAddOptions", nameOptions)
			this.dialogCompleteAddOptions = false
		},
		setIntervalTime() {
			this.$emit("setIntervalTime", this.localIntervalTime)
		},
		saveResponsibleId() {
			this.$emit("saveResponsibleId", this.selectedResponsibleId)
			this.showAssignResponsibleDialog = false
		},
	},
}
</script>

<style scoped>
/* Добавь стили при необходимости */
</style>
