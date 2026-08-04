<template>
	<BaseDialog
		:value="localIsShowDialogTableSap"
		@input="val => (localIsShowDialogTableSap = val)"
		class="text-caption"
	>
		<template #header>
			<div>Данные для внесения в SAP:</div>
		</template>

		<template #default>
			<table class="data-table">
				<tbody>
					<tr
						v-for="(header, rowIndex) in batchInfoTable"
						:key="'row-' + rowIndex"
						:style="
							header.isGroupLabel
								? 'background-color: #4a4a4a; color: #fff; font-weight: bold;'
								: rowIndex === 0 || rowIndex >= batchInfoTable.length - 2
								? 'background-color: #2D2D2D; color: #fff'
								: (rowIndex - 1) % 2 === 0
								? 'background-color'
								: 'background-color: #f0f0f0;'
						"
					>
						<td class="sticky-column">{{ header.title }}</td>

						<td
							v-for="(dataItem, colIndex) in getModelInfoArraySAP"
							:key="rowIndex + '-' + colIndex"
							:style="{ color: header.isGroupLabel ? '#fff' : dataItem.Series_Development_color }"
						>
							<div>
								{{ header.isGroupLabel ? '' : dataItem[header.apiTitle] }}
							</div>
						</td>

						<td
							v-for="(typeInfo, typeIndex) in totalTypes"
							:key="`${header.title}-${typeInfo.type}`"
							:style="{
								color: header.isGroupLabel ? '#fff' : isNegative(header, getTotalSumModelInfoSAP[typeIndex])
									? '#fff'
									: typeInfo.textColor,
								fontWeight: header.title === 'Продукция' ? 'bold' : 'normal',
							}"
							:class="{
								'negative-downtime-cell': !header.isGroupLabel && isNegative(
									header,
									getTotalSumModelInfoSAP[typeIndex]
								),
							}"
						>
							<div v-if="header.title === 'Продукция'">
								<span
									>Итого: <br />
									{{ typeInfo.type }}</span
								>
							</div>
							{{
								header.isGroupLabel ? '' : (getTotalSumModelInfoSAP?.[typeIndex]?.[header.apiTitle] ?? "-")
							}}
						</td>
					</tr>
				</tbody>
			</table>
		</template>

		<template #footer>
			<v-btn
				class="white--text pt-3 pb-3"
				width="160px"
				style="background-color: #2d2d2d"
				@click="closeDialog()"
			>
				закрыть
			</v-btn>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import FilterCog from "@/components/svg-sprites/Filter-cog.vue"
import { mapGetters, mapState } from "vuex"
import shiftLegacyStoreMixin from "../shiftLegacyStoreMixin.js"
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	name: "DialogTableSap",
	mixins: [shiftLegacyStoreMixin],
	props: {
		isShowDialogTableSap: Boolean,
	},
	components: {
		FilterCog,
		BaseDialog,
	},
	data() {
		return {
			localIsShowDialogTableSap: this.isShowDialogTableSap,
		}
	},
	watch: {
		isShowDialogTableSap(newVal) {
			this.localIsShowDialogTableSap = newVal
		},
		localIsShowDialogTableSap(newVal) {
			this.$emit("update:isShowDialogTableSap", newVal)
		},
	},

	methods: {
		closeDialog() {
			this.localIsShowDialogTableSap = false
		},

		/**
		 * Проверяет, является ли значение отрицательным
		 * @param {BatchInfoTableItem} header - Заголовок строки
		 * @param {Object} sum - Объект с итоговыми данными
		 * @returns {boolean} true если значение отрицательное
		 */
		isNegative(header, sum) {
			return ["Не распределенное время, мин"].includes(header.title) &&
				sum?.[header.apiTitle] != "-"
				? true
				: false
		},

		/**
		 * Открывает технический лист для модели
		 * @param {string} modelArticle - Артикул модели
		 */
		showTechnicalList(modelArticle) {
			this.$emit("showTechnicalList", modelArticle)
		},

		/**
		 * Удаляет модель
		 * @param {number} modelID - ID модели
		 * @param {string} modeltitle - Название модели
		 * @param {string} modelArticle - Артикул модели
		 */
		deleteModel(modelID, modeltitle, modelArticle) {
			if (modelID && modeltitle && modelArticle) {
				this.$emit("deleteModel", modelID, modeltitle, modelArticle)
			}
		},

		/**
		 * Открывает диалог редактирования модели
		 * @param {ModelInfoItem} item - Объект модели
		 * @param {number} idx - Индекс модели в массиве
		 */
		isShowDialogEditModel(item, idx) {
			this.$emit("isShowDialogEditModel", item, idx)
		},
	},

	computed: {
		/**
		 * @computed totalTypes
		 * @description Типы итогов; SBS отображается только для участка "Текинт"
		 * @returns {Array<{type: string, textColor: string}>}
		 */
		totalTypes() {
			const baseTypes = [
				{ type: "Серия", textColor: "#7C98D9" },
				{ type: "Развитие", textColor: "#A668E8" },
				{ type: "Вжигание", textColor: "#F09B1C" },
			]

			if (this.shiftLegacyGetter("getFlagSbs") === true) {
				baseTypes.push({ type: "SBS", textColor: "#F55AD0" })
			}

			return baseTypes
		},
		batchInfoTable() {
			const isLocation = BASE_LOCATION === "Bor"

			let downtimeCols
			if (isLocation) {
				downtimeCols = [
					{ title: "Переход (Модель)", apiTitle: "jc_model", padding: "pa-2" },
					{ title: "Переход (версия)", apiTitle: "jc_version", padding: "pa-2" },
					{ title: "Настройка оборудования", apiTitle: "setup", padding: "pa-2" },
					{ title: "Авариный простой, мин.", apiTitle: "maitanence_dt", padding: "pa-2" },
					{ title: "Ремонт оснастки, мин", apiTitle: "tooling_repair", padding: "pa-2" },
					{ title: "Прочее, мин", apiTitle: "another", padding: "pa-2" },
					{ title: "Плановый, мин", apiTitle: "plan_dt", padding: "pa-2" },
					{ title: "Ппр, мин", apiTitle: "ppr", padding: "pa-2" },
					{ title: "Развитие, мин", apiTitle: "delvelopment_dt", padding: "pa-2" },
					{ title: "SCW, мин", apiTitle: "scw", padding: "pa-2" },
				]
			} else {
				downtimeCols = [
					{ title: "(Плановый) Регламентные Перерывы", apiTitle: "reglament_break", padding: "pa-2" },
					{ title: "(Плановый) ППР", apiTitle: "ppr", padding: "pa-2" },
					{ title: "(Плановый) Плановые проверки качества", apiTitle: "quality_check_dt", padding: "pa-2" },
					{ title: "(Плановый) Развитие", apiTitle: "development_plan_dt", padding: "pa-2" },
					{ title: "(Внеплановый) Смена модели/оснастки, мин.", apiTitle: "jc_model", padding: "pa-2" },
					{ title: "(Внеплановый) Технический простой мин.", apiTitle: "maitanence_dt", padding: "pa-2" },
					{ title: "(Внеплановый) Простой по качеству мин.", apiTitle: "tooling_repair", padding: "pa-2" },
					{ title: "(Внеплановый) Простой по логистике мин.", apiTitle: "delvelopment_dt", padding: "pa-2" },
					{ title: "(Внеплановый) Простои по производственным причинам", apiTitle: "production_dt", padding: "pa-2" },
					{ title: "(Внеплановый) Прочее, мин", apiTitle: "another", padding: "pa-2" },
				]
			}

			const baseTable = [
				{ title: "Продукция", apiTitle: "model", padding: "pt-5 pb-5" },
				{ title: "Артикль", apiTitle: "article", padding: "pa-2" },
				{ title: "Бюджет Yield", apiTitle: "yield_budget", padding: "pa-2" },
				{ title: "Бюджет KU", apiTitle: "ku_budget", padding: "pa-2" },
				{ title: "Бюджет Speed", apiTitle: "speed_budget", padding: "pa-2" },
				{ title: "Бюджет NetPack", apiTitle: "np_budget", padding: "pa-2" },
				{
					title: "Время работы в потоке",
					apiTitle: "work_time",
					padding: "pa-2",
				},
				...downtimeCols,
				{ title: "Время итого, мин", apiTitle: "final_time", padding: "pa-2" },
				{ title: "Вход, шт", apiTitle: "in_series", padding: "pa-2" },
				{ title: "Выход, шт", apiTitle: "out_series", padding: "pa-2" },
				{
					title: "Отправлено в другие статусы",
					apiTitle: "another_status",
					padding: "pa-2",
				},
				{
					title: "Процент выполнения перехода",
					apiTitle: "jc_percent",
					padding: "pa-2",
				},
				{ title: "Факт(Yield)", apiTitle: "Yield_series", padding: "pa-2" },
				{ title: "Факт KU", apiTitle: "ku", padding: "pa-2" },
				{ title: "Факт Speed", apiTitle: "speed", padding: "pa-2" },
				{ title: "Факт NP", apiTitle: "np", padding: "pa-2" },
				{
					title: "Количество допустимого брака",
					apiTitle: "budget_scrap",
					padding: "pa-2",
				},
				{ title: "Количество брака", apiTitle: "scrap", padding: "pa-2" },
			]

			if (this.flagManyArticleDowntime) {
				baseTable.splice(12, 1, {
					title: "Пропускные формы - прочее, мин",
					apiTitle: "another",
					padding: "pa-2",
				})
				baseTable.splice(13, 0, {
					title: "Пропускные формы - настройка, мин",
					apiTitle: "another_setting",
					padding: "pa-2",
				})
				baseTable.splice(13, 0, {
					title: "Пропускные формы - переходы, мин",
					apiTitle: "another_setup",
					padding: "pa-2",
				})
			}

			return baseTable
		},

		...mapGetters("getModelToShiftSAP", [
			"getModelInfoArraySAP",
			"getModelInfoLabelObjectSAP",
			"getTotalSumModelInfoSAP",
		]),

		...mapState("getModelToShiftSAP", ["flagManyArticleDowntime"]), // статус возможно поменялся на бэке
	},
}
</script>

<style scoped>
.table-wrapper {
	width: 100%;
	overflow-x: auto;
}
.sticky-column {
	position: -webkit-sticky;
	position: sticky;
	left: 0;
	z-index: 2;
}

.data-table {
	width: 100%;
	border-collapse: collapse;
}

.data-table th,
.data-table td {
	border: 1px solid #ccc;
	padding: 8px;
	text-align: center;
}
.data-table th,
.data-table th {
	background-color: #f5f5f5;
}

.negative-downtime-cell {
	color: #fff !important;
	background-color: #f44336 !important;
}
</style>
