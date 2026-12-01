<template>
	<div>
		<div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap">
			<v-btn
				text
				@click="isShowDialogAddModel()"
				:class="{ 'mg-btn andon-control': $andonMgc }"
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
			>
				Добавить модель
			</v-btn>
			<v-btn
				text
				v-if="canEditShiftData && getModelInfoLabelObject.status"
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="closedShift()"
				:class="{ 'mg-btn andon-control': $andonMgc }"
				>закрыть смену</v-btn
			>
			<v-btn
				v-if="canEditShiftData"
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="sendReport()"
				>Отправить отчет</v-btn
			>
			<v-btn
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="openDialogTableSap"
				v-if="canEditShiftData && isLocation"
				>Данные для внесения в SAP</v-btn
			>
			<v-btn
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="isOpenDialogSettings"
				v-if="canEditShiftData && getFlagManyArticleDowntime"
				>Настройки</v-btn
			>
			<v-btn
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				v-if="canEditShiftData && getFlagManyArticleDowntime"
				@click="openModalChangeCircle()"
			>
				Смена круга
			</v-btn>
			<div>
				<div
					text
					style="font-size: 12px; padding: 9px; border-radius: 5px"
					v-if="getModelInfoLabelObject.another2 != 0"
					:class="[
						'font-weight-bold white--text',
						{
							red:
								getModelInfoLabelObject.another2 > 0 ||
								getModelInfoLabelObject.another2 < 0,
							green: getModelInfoLabelObject.another2 == 0,
						},
					]"
					dark
				>
					{{ textLabel }}
				</div>

				<div
					text
					color="green"
					class="white--text shift-unallocated-empty"
					v-if="
						getModelInfoLabelObject.another2 == 0 &&
						getModelInfoLabelObject.status
					"
				>
					Нераспределенное время отсутствует
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import shiftLegacyStoreMixin from "../shiftLegacyStoreMixin.js"
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	name: "ShiftControlPanelLegacy",
	mixins: [shiftLegacyStoreMixin],
	computed: {
		getModelInfoLabelObject() {
			return this.shiftLegacyGetter("getModelInfoLabelObject") || {}
		},
		getLoadingData() {
			return this.shiftLegacyGetter("getLoadingData") || false
		},
		getFlagManyArticleDowntime() {
			return this.shiftLegacyGetter("getFlagManyArticleDowntime") || false
		},
		role() {
			return this.$store.state.auth?.role || ""
		},
		canEditShiftData() {
			return this.role !== "сотрудник"
		},
		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
		textLabel() {
			return this.getModelInfoLabelObject.another2 > 0
				? "У ВАС ЕСТЬ НЕРАСПРЕДЕЛЕННОЕ ВРЕМЯ: " +
						this.getModelInfoLabelObject.another2 +
						" мин."
				: this.getModelInfoLabelObject.another2 < 0
				? "У ВАС ЕСТЬ ПЕРЕИЗБЫТОК ВРЕМЕНИ: " +
				  Math.abs(this.getModelInfoLabelObject.another2) +
				  " мин."
				: ""
		},
	},
	methods: {
		isShowDialogAddModel() {
			this.$emit("isShowDialogAddModel")
		},
		isOpenDialogSettings() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("isOpenDialogSettings")
		},
		openDialogTableSap() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("openDialogTableSap")
		},
		openModalChangeCircle() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("openModalChangeCircle")
		},
		sendReport() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("sendReport")
		},

		closedShift() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("closedShift")
		},
	},
}
</script>
