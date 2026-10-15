<template>
	<v-dialog v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-center white--text mb-10"
			>
				<v-col>
					<h3>Детальная информация о {{ terms.nrftGen }}</h3>
				</v-col>
			</v-card-title>
			<v-card-text class="mt-10">
				<v-data-table
					:headers="headers_nrft"
					:items="
						contextKey === 'week'
							? getNrftWeekData
							: contextKey === 'day'
							? getNrftDayData
							: getNrftShiftData
					"
					no-data-text="Данные о отсутствуют"
					hide-default-footer
					:items-per-page="-1"
				>
					<template v-slot:item.data="{ item }">
						{{ formatDate(item.data) }}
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
import { getTerms } from "@/constants/terminology"

export default {
	props: {
		showNrftDetailDialog: Boolean,
		nrftDetailData: Array,
		contextKey: {
			type: String,
			default: null,
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.showNrftDetailDialog,

			cardBackground,
		}
	},
	watch: {
		showNrftDetailDialog(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:showNrftDetailDialog", newVal)
		},
	},
	methods: {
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
		terms() {
			return getTerms()
		},
		...mapGetters("getNrftWeek", ["getNrftWeekData"]),
		...mapGetters("getNrftDay", ["getNrftDayData"]),
		...mapGetters("getNrftShift", ["getNrftShiftData"]),

		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
		headers_nrft() {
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
	},
}
</script>
