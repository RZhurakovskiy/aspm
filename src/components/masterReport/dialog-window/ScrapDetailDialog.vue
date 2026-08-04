<template>
	<v-dialog v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-center white--text mb-10"
			>
				<v-col>
					<h3>{{ dialogTitleDetailsInfo }}</h3>
				</v-col>
			</v-card-title>
			<v-card-text class="mt-10">
				<v-data-table
					:headers="
						dialogTitleDetailsInfo === 'Детальная информация о дефекте'
							? headers_scrap
							: headers_downtime
					"
					:items="
						dialogTitleDetailsInfo === 'Детальная информация о дефекте'
							? contextKey === 'week'
								? getScrapWeekData
								: contextKey === 'day'
								? getScrapDayData
								: contextKey === 'shift'
								? getScrapShiftData
								: []
							: dialogTitleDetailsInfo ===
							  'Детальная информация о времени простоев'
							? contextKey === 'week'
								? getDownTimeWeekData
								: contextKey === 'day'
								? getDownTimeDayData
								: contextKey === 'shift'
								? getDownTimeShiftData
								: []
							: contextKey === 'week'
							? getDownTimePlanWeekData
							: contextKey === 'day'
							? getDownTimePlanDayData
							: contextKey === 'shift'
							? getDownTimePlanShiftData
							: []
					"
					no-data-text="Данные о простоях отсутствуют"
					hide-default-footer
					:items-per-page="-1"
				>
					<template v-slot:item.data="{ item }">
						{{ formatDate(item.data) }}
					</template>
					<template v-slot:item.type_downtime="{ item }">
						{{ downtimeTitle(item.type_downtime) }}
					</template>
				</v-data-table>
			</v-card-text>
			<v-card-actions class="d-flex justify-center">
				<v-btn
					:style="{ backgroundColor: cardBackground }"
					dark
					@click="isLocalDialogVisible = false"
					>закрыть</v-btn
				>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { cardBackground } from "@/constans/colors.js"
import { mapGetters } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"
export default {
	props: {
		showScrapDetailDialog: {
			type: Boolean,
			required: true,
		},
		scrapDetailData: {
			type: Array,
			default: () => [],
		},
		dialogTitleDetailsInfo: {
			type: String,
			required: true,
		},

		contextKey: {
			type: String,
			default: null,
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.showScrapDetailDialog,

			cardBackground,
		}
	},
	watch: {
		showScrapDetailDialog(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:showScrapDetailDialog", newVal)
		},
	},
	methods: {
		/**
		 * @method downtimeTitle
		 * @description отображаемое название типа простоя — как в интерфейсе смены.
		 * API отдаёт `value` из DOWNTIME_TYPES, показывать нужно `title` (с префиксом
		 * «(Внеплановый)» на не-Bor локациях). Для Bor title и value совпадают.
		 */
		downtimeTitle(value) {
			return this.downtimeTitleByValue[value] ?? value
		},
		formatDate(dateString) {
			if (!dateString) return ""
			const date = new Date(dateString)
			return date.toLocaleDateString("ru-RU", {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
			})
		},
	},
	computed: {
		...mapGetters("getDownTimeWeek", ["getDownTimeWeekData"]),
		...mapGetters("getDownTimeDay", ["getDownTimeDayData"]),
		...mapGetters("getDownTimeShift", ["getDownTimeShiftData"]),

		...mapGetters("getDownTimePlanWeek", ["getDownTimePlanWeekData"]),
		...mapGetters("getDownTimePlanDay", ["getDownTimePlanDayData"]),
		...mapGetters("getDownTimePlanShift", ["getDownTimePlanShiftData"]),

		...mapGetters("getScrapWeek", ["getScrapWeekData"]),
		...mapGetters("getScrapDay", ["getScrapDayData"]),
		...mapGetters("getScrapShift", ["getScrapShiftData"]),

		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},

		downtimeTitleByValue() {
			return DOWNTIME_TYPES.reduce((acc, t) => {
				acc[t.value] = t.title
				return acc
			}, {})
		},

		headers_scrap() {
			const baseHeaders = [
				{
					text: "Дата",
					value: "data",
				},
				{
					text: "Дефект 1-го уровня",
					value: "defect_1lvl_title",
				},
				{
					text: "Дефект 2-го уровня",
					value: "defect_2lvl_title",
				},
				{
					text: "Модель",
					value: "model",
				},
				{
					text: this.isLocation ? "Артикль" : "Парт номер",
					value: "article",
				},
				{
					text: "Колличество",
					value: "quant",
				},
				{
					text: "Номер смены",
					value: "shift_n",
				},
			]
			return baseHeaders
		},
		headers_downtime() {
			const baseHeaders = [
				{
					text: "дата простоя",
					value: "data",
				},
				{
					text: "Номер смены",
					value: "shift_n",
				},
				{
					text: "Модель",
					value: "model",
				},
				{
					text: this.isLocation ? "Артикль" : "Парт номер",
					value: "article",
				},
				{
					text: "Сегмент",
					value: "segment",
				},
				{
					text: "Тип простоя",
					value: "type_downtime",
				},
				{
					text: "Время простоя мин.",
					value: "time_downtime",
				},
			]
			return baseHeaders
		},
	},
}
</script>
