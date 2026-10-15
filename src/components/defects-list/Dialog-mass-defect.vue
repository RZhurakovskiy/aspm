<template>
	<v-dialog
		v-model="localIsShowMassDefectDialog"
		@click:outside="closeAddMassDefectDialog()"
	>
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-10 d-flex justify-center"
			>
				Массовый дефект
			</v-card-title>
			<v-card-text>
				<div v-if="arrayModelListToWork.length > 1">
					<span> Выбор модели и артикля для массового брака: </span>
					<v-row class="flex-wrap mt-2" dense>
						<v-col
							v-for="(item, index) in arrayModelListToWork"
							:key="index"
							cols="12"
							sm="6"
							md="4"
							lg="3"
						>
							<v-card
								class="pa-2 font-weight-bold text-caption d-flex flex-column justify-space-between"
								:color="isSelectedModel(item) ? selectedColor : '#D1D1D1'"
								@click="selectCardModel(item)"
								height="60"
							>
								<p class="ma-0" style="line-height: 1.2">
									Модель: {{ item.data_model?.model || item.model }}
								</p>
								<p class="ma-0" style="line-height: 1.8">
									Артикль: {{ item.data_model?.article || item.article }}
								</p>
							</v-card>
						</v-col>
					</v-row>
				</div>
				<div v-else-if="arrayModelListToWork.length === 1" class="text-caption">
					<span>Модель и артикль для массового брака:</span>
					<v-card class="pa-2 mt-2" color="#E8F5E8">
						<p class="ma-0" style="line-height: 1.2">
							<strong>Модель:</strong>
							{{
								arrayModelListToWork[0].data_model?.model ||
								arrayModelListToWork[0].model
							}}
						</p>
						<p class="ma-0" style="line-height: 1.8">
							<strong>Артикль:</strong>
							{{
								arrayModelListToWork[0].data_model?.article ||
								arrayModelListToWork[0].article
							}}
						</p>
					</v-card>
				</div>

				<v-row dense class="mt-4">
					<v-col>
						<span>Выберите дефект:</span>
						<v-autocomplete
							:items="getDefectSecondLevel"
							outlined
							dense
							filled
							item-value="id"
							item-text="title"
							v-model="defectId"
							label="Дефект"
						></v-autocomplete>
					</v-col>
					<v-col>
						<span>Выберите тип {{ terms.nrftUpper }}/БРАК:</span>
						<v-autocomplete
							:items="typeDefect"
							item-text="title"
							item-value="title"
							v-model="localDefectTypeModel"
							outlined
							dense
							filled
						></v-autocomplete>
					</v-col>
					<v-col>
						<span>Введите количество:</span>
						<v-text-field
							outlined
							dense
							filled
							label="Количество"
							type="number"
							v-model="localQntDefectModel"
						></v-text-field>
					</v-col>
				</v-row>
			</v-card-text>

			<v-card-actions class="d-flex justify-center pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeAddMassDefectDialog()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					:disabled="!isButtonValid"
					@click="saveMassDefect()"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { mapGetters } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"
import { getTerms } from "@/constants/terminology"

export default {
	name: "DialogMassDefect",
	props: {
		isShowMassDefectDialog: Boolean,
		arrayModelListToWork: Array,
		accentBackgroundColor: String,
		accentBackground: String,
		buttonCanselBackground: String,
		typeDefect: Array,
		defectTypeModel: [String, Number],
		qntDefectModel: [String, Number],
	},
	data() {
		return {
			localIsShowMassDefectDialog: this.isShowMassDefectDialog,
			selectedColor: "#C8E6C9",
			selectedCardModel: null,
			defectId: null,
			localDefectTypeModel: this.defectTypeModel,
			localQntDefectModel: this.qntDefectModel,
		}
	},
	watch: {
		isShowMassDefectDialog(newVal) {
			this.localIsShowMassDefectDialog = newVal
			if (newVal && this.arrayModelListToWork.length === 1) {
				this.selectedCardModel = this.arrayModelListToWork[0]
			}
		},
		localIsShowMassDefectDialog(newVal) {
			this.$emit("update:isShowMassDefectDialog", newVal)
		},
		localDefectTypeModel(newVal) {
			this.$emit("update:defectTypeModel", newVal)
		},
		localQntDefectModel(newVal) {
			this.$emit("update:qntDefectModel", newVal)
		},
	},
	methods: {
		closeAddMassDefectDialog() {
			this.localIsShowMassDefectDialog = false
			this.selectedCardModel = null
			this.localDefectTypeModel = null
			this.localQntDefectModel = null
		},
		saveMassDefect() {
			const selectedModel =
				this.selectedCardModel ||
				(this.arrayModelListToWork.length === 1
					? this.arrayModelListToWork[0]
					: null)

			this.$emit(
				"save-mass-defect",
				selectedModel,
				this.defectId,
				this.localDefectTypeModel,
				this.localQntDefectModel
			)

			this.closeAddMassDefectDialog()
		},
		selectCardModel(item) {
			this.selectedCardModel = this.selectedCardModel === item ? null : item
		},
		isSelectedModel(item) {
			return this.selectedCardModel === item
		},
	},
	computed: {
		terms() {
			return getTerms()
		},
		...mapGetters("getTop16Defects", ["getDefectSecondLevel"]),
		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},

		isButtonValid() {
			const hasModel =
				this.selectedCardModel !== null ||
				this.arrayModelListToWork.length === 1

			return (
				hasModel &&
				this.localDefectTypeModel != null &&
				this.localQntDefectModel != null &&
				this.localQntDefectModel > 0
			)
		},
	},
}
</script>
