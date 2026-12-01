<template>
	<div>
		<v-progress-linear
			v-if="getLoadingData"
			indeterminate
			color="#718896"
			height="4"
		></v-progress-linear>

		<div
			v-if="getLoadingData"
			class="mt-16"
			style="position: absolute; left: 0; right: 0; text-align: center"
		>
			<span>Загрузка данных... Ожидайте...</span>
		</div>

		<div class="text-caption table-wrapper" v-else>
			<div
				class="horizontal-scrollbar top-scrollbar"
				ref="topScrollbar"
				@scroll="syncScroll"
			>
				<div class="scrollbar-content" ref="topScrollbarContent"></div>
			</div>

			<div
				class="data-table-container"
				@scroll="syncScroll"
				ref="tableContainer"
			>
				<table
					class="data-table"
					:class="{ 'mg-table': $andonMgc }"
					v-if="displayedModelInfoArray.length !== 0"
					ref="dataTable"
				>
					<tbody>
						<tr
							v-for="(header, rowIndex) in batchInfoTable"
							:key="'row-' + rowIndex"
							:style="
								rowIndex === 0 || rowIndex >= batchInfoTable.length - 2
									? 'background-color: #2D2D2D; color: #fff'
									: (rowIndex - 1) % 2 === 0
									? ''
									: 'background-color: #f0f0f0;'
							"
						>
							<td
								class="sticky-column"
								:style="
									rowIndex === 0 || rowIndex >= batchInfoTable.length - 2
										? 'background-color: #2D2D2D; color: #fff'
										: (rowIndex - 1) % 2 === 0
										? 'background-color: #fff; color: inherit;'
										: 'background-color: #f0f0f0; color: inherit'
								"
							>
								{{ header.title }}
							</td>

							<td
								v-for="(dataItem, colIndex) in displayedModelInfoArray"
								:key="rowIndex + '-' + colIndex"
								:style="{
									color: resolveShiftTableCellColor(
										dataItem,
										rowIndex,
										batchInfoTable.length
									),
								}"
							>
								<div v-if="dataItem">
									{{ dataItem[header.apiTitle] }}
								</div>
								<div v-if="dataItem && header.title === 'Продукция'">
									<div class="mt-2">
										<v-btn
											v-if="canEditShiftData && dataItem.flag_avalible_edit"
											small
											text
											@click="isOpenDialogEditModel(dataItem, colIndex)"
										>
											<v-img
												src="../../../../public/icon-project/square-edit-outline-custom-white.png"
											></v-img>
										</v-btn>
										<v-btn
											v-if="canEditShiftData && dataItem.flag_avalible_del"
											text
											small
											@click="
												isShowDialogConfrimModel(
													dataItem.id,
													dataItem.model,
													dataItem.article
												)
											"
										>
											<v-img
												class="cursor-pointer"
												src="../../../../public/icon-project/delete-outline-custom-white.png"
											></v-img>
										</v-btn>

										<v-btn
											text
											small
											v-if="dataItem.flag_avalible_tech_list"
											@click="showTechnicalList(dataItem.article)"
										>
											<v-img
												class="cursor-pointer"
												src="../../../../public/icon-project/file-document-outline-custom-white.png"
											></v-img>
										</v-btn>
									</div>
									<div>{{ dataItem.Series_Development }}</div>
									<div>
										<div
											v-if="
												modelInfoLabelObject?.flag_two_way === true ||
												modelInfoLabelObject?.flag_18_way === true
											"
										>
											<h3
												v-if="dataItem.related_model_id_point !== null"
												class="green--text font-weight-bold"
											>
												({{ dataItem.related_model_id_point }})
											</h3>
											<span v-else>Привязка к модели отсутствует</span>
										</div>
									</div>
								</div>
							</td>

							<td
								v-for="(typeInfo, typeIndex) in totalTypes"
								:key="`${header.title}-${typeInfo.type}`"
								:style="{
									color: isNegative(header, totalSumModelInfo[typeIndex])
										? '#fff'
										: typeInfo.textColor,
									fontWeight: header.title === 'Продукция' ? 'bold' : 'normal',
								}"
								:class="{
									'negative-downtime-cell': isNegative(
										header,
										totalSumModelInfo[typeIndex]
									),
								}"
							>
								<div v-if="header.title === 'Продукция'">
									<span>Итого: <br />{{ typeInfo.type }}</span>
								</div>
								{{ totalSumModelInfo?.[typeIndex]?.[header.apiTitle] ?? "-" }}
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				class="horizontal-scrollbar bottom-scrollbar"
				ref="bottomScrollbar"
				@scroll="syncScroll"
			>
				<div class="scrollbar-content" ref="bottomScrollbarContent"></div>
			</div>
		</div>

		<div
			v-if="displayedModelInfoArray.length === 0 && !getLoadingData"
			class="text-center mt-8"
		>
			<v-icon x-large>mdi-alert-circle-outline</v-icon>
			<div class="mt-2">
				<span>Модели отсутствуют</span>
			</div>
		</div>
	</div>
</template>

<script>
import { DOWNTIME_TO_API_MAP, DOWNTIME_TYPES } from "@/constants/downTimeTypes"
import { resolveShiftTableCellColor } from "@/general-functions/shiftTableCellColor.js"
import shiftLegacyStoreMixin from "../shiftLegacyStoreMixin.js"
import { BASE_LOCATION } from "@/config/appEnv"
/**
 * @typedef {Object} ModelInfoItem
 * @property {number} id - ID модели
 * @property {string} model - Название модели
 * @property {string} article - Артикул модели
 * @property {string} Series_Development - Тип серии
 * @property {string} Series_Development_color - Цвет серии
 * @property {boolean} flag_avalible_edit - Флаг доступности редактирования
 * @property {boolean} flag_avalible_del - Флаг доступности удаления
 * @property {boolean} flag_avalible_tech_list - Флаг доступности технического листа
 * @property {number|null} related_model_id_point - ID связанной модели
 * @property {any} [yield_budget] - Бюджет Yield
 * @property {any} [ku_budget] - Бюджет KU
 * @property {any} [speed_budget] - Бюджет Speed
 * @property {any} [np_budget] - Бюджет NetPack
 * @property {any} [work_time] - Время работы в потоке
 */

/**
 * @typedef {Object} TableHeader
 * @property {string} title - Заголовок столбца
 * @property {string} apiTitle - Название поля в API
 * @property {string} padding - Паддинг ячейки
 */

/**
 * @typedef {Object} TotalTypeInfo
 * @property {string} type - Тип итога (Серия/Развитие/Вжигание)
 * @property {string} textColor - Цвет текста
 */

/**
 * @typedef {Object} BatchInfoTableItem
 * @property {string} title - Заголовок строки
 * @property {string} apiTitle - Название поля в API данных
 */

/**
 * Компонент таблицы информации о моделях смены
 * @component BatchInfoTable
 * @description Отображает таблицу с данными моделей для выбранной смены
 */
export default {
	name: "ShiftInformationTableLegacy",
	mixins: [shiftLegacyStoreMixin],
	props: {
		currentShiftId: {
			type: [String, Number],
			default: null,
		},
	},
	data() {
		return {
			/** @type {number} Ширина компонента */
			width: 600,

			/** @type {string} Заголовок линии */
			lineTitle: "",
		}
	},

	computed: {
		modelInfoArray() {
			return this.shiftLegacyStoreState.modelInfoArray || []
		},
		modelInfoLabelObject() {
			return this.shiftLegacyStoreState.modelInfoLabelObject || {}
		},
		totalSumModelInfo() {
			return this.shiftLegacyStoreState.totalSumModelInfo || []
		},
		flagManyArticleDowntime() {
			return this.shiftLegacyStoreState.flagManyArticleDowntime || false
		},
		isLoading() {
			return this.shiftLegacyStoreState.isLoading || false
		},
		role() {
			return this.$store.state.auth?.role || ""
		},
		canEditShiftData() {
			return this.role !== "сотрудник"
		},
		getLoadingData() {
			return this.shiftLegacyGetter("getLoadingData") || false
		},

		displayedModelInfoArray() {
			const isLocation = BASE_LOCATION === "Bor"
			if (isLocation) {
				return this.modelInfoArray
			}

			return this.modelInfoArray.map(item => {
				if (item.Series_Development === "Развитие") {
					return {
						...item,
						Series_Development: "Новый проект",
					}
				}
				return item
			})
		},
		totalTypes() {
			const isLocation = BASE_LOCATION === "Bor"
			let baseTypes
			if (isLocation) {
				baseTypes = [
					{ type: "Серия", textColor: "#7C98D9" },
					{ type: "Развитие", textColor: "#A668E8" },

					{ type: "Вжигание", textColor: "#F09B1C" },
				]
				if (this.shiftLegacyGetter("getFlagSbs") === true) {
					baseTypes.push({ type: "SBS", textColor: "#F55AD0" })
				}
			} else {
				baseTypes = [
					{ type: "Серия", textColor: "#7C98D9" },
					{ type: "Новый проект", textColor: "#A668E8" },
				]
			}

			return baseTypes
		},

		/**
		 * Конфигурация таблицы информации о партии
		 * @returns {Array<BatchInfoTableItem>} Массив строк таблицы
		 */
		batchInfoTable() {
			const isLocation = BASE_LOCATION === "Bor"
			let baseTable

			if (isLocation) {
				baseTable = [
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
				]
			} else {
				baseTable = [
					{ title: "Продукция", apiTitle: "model", padding: "pt-5 pb-5" },
					{ title: "Парт номер", apiTitle: "article", padding: "pa-2" },
					{
						title: "Брак %",
						apiTitle: "yield_budget",
						padding: "pa-2",
					},

					{
						title: "Норма выработки шт/ч",
						apiTitle: "ku_budget",
						padding: "pa-2",
					},

					{
						title: "Рабочее время мин.",
						apiTitle: "work_time",
						padding: "pa-2",
					},
				]
			}

			const downtimeRows = DOWNTIME_TYPES.map(item => {
				if (item.isGroupLabel) {
					return { title: item.title, apiTitle: null, isGroupLabel: true }
				}
				const mapping = DOWNTIME_TO_API_MAP[item.value]
				if (!mapping) {
					return null
				}

				return {
					title: item.title + (mapping.titleSuffix || ""),
					apiTitle: mapping.apiTitle,
					padding: "pa-2",
				}
			}).filter(Boolean)

			let footerTable
			if (isLocation) {
				footerTable = [
					{
						title: "Время итого, мин",
						apiTitle: "final_time",
						padding: "pa-2",
					},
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
			} else {
				footerTable = [
					{
						title: "Время итого, мин",
						apiTitle: "final_time",
						padding: "pa-2",
					},
					{
						title: "Общее количество произведенного, шт",
						apiTitle: "in_series",
						padding: "pa-2",
					},
					{
						title: "Общее количество годного, шт",
						apiTitle: "out_series",
						padding: "pa-2",
					},
					{
						title: "\u0420\u0435\u043c\u043e\u043d\u0442",
						apiTitle: "another_status",
						padding: "pa-2",
					},

					{
						title: "Фактический брак, %",
						apiTitle: "Yield_series",
						padding: "pa-2",
					},

					{
						title: "Фактическая норма выработки, шт/ч",
						apiTitle: "speed",
						padding: "pa-2",
					},

					{
						title: "Количество допустимого брака",
						apiTitle: "budget_scrap",
						padding: "pa-2",
					},
					{ title: "Количество брака", apiTitle: "scrap", padding: "pa-2" },
				]
			}

			let fullTable = [...baseTable, ...downtimeRows, ...footerTable]

			if (this.flagManyArticleDowntime) {
				const anotherIndex = fullTable.findIndex(
					row => row.apiTitle === "another"
				)
				if (anotherIndex !== -1) {
					fullTable[anotherIndex] = {
						title: "Пропускные формы - прочее, мин",
						apiTitle: "another",
						padding: "pa-2",
					}

					fullTable.splice(
						anotherIndex + 1,
						0,
						{
							title: "Пропускные формы - переходы, мин",
							apiTitle: "another_setup",
							padding: "pa-2",
						},
						{
							title: "Пропускные формы - настройка, мин",
							apiTitle: "another_setting",
							padding: "pa-2",
						}
					)
				}
			}

			return fullTable
		},
	},

	methods: {
		resolveShiftTableCellColor,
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
		isShowDialogConfrimModel(modelID, modeltitle, modelArticle) {
			if (!this.canEditShiftData) {
				return
			}

			if (modelID && modeltitle && modelArticle) {
				this.$emit(
					"isShowDialogConfrimModel",
					modelID,
					modeltitle,
					modelArticle
				)
			}
		},

		/**
		 * Открывает детали простоев
		 * @param {string} apiTitle - Название поля API
		 * @param {number} modelNum - Номер модели в массиве
		 */
		isShowDetailDownTime(apiTitle, modelNum) {
			const modelItem = this.modelInfoArray?.[modelNum]
			if (modelItem) {
				const modelId = modelItem.id
				if (modelId !== undefined) {
					this.$emit("isShowDetailDownTime", apiTitle, modelId)
				}
			}
		},

		/**
		 * Открывает диалог редактирования модели
		 * @param {ModelInfoItem} item - Объект модели
		 * @param {number} idx - Индекс модели в массиве
		 */
		isOpenDialogEditModel(item, idx) {
			if (!this.canEditShiftData) {
				return
			}

			const modelItem = this.modelInfoArray?.[idx]
			if (modelItem && item) {
				const modelId = modelItem.id
				const related_model_id = modelItem.related_model_id
				this.$emit(
					"isOpenDialogEditModel",
					item,
					modelId,
					related_model_id,
					idx
				)
			}
		},

		/**
		 * Синхронизирует скролл между разными элементами
		 * @param {Event} event - Событие скролла
		 */
		syncScroll(event) {
			const target = event.target

			this.$nextTick(() => {
				this.updateScrollbarSizes()
			})

			if (
				target === this.$refs.topScrollbar ||
				target === this.$refs.bottomScrollbar
			) {
				if (this.$refs.tableContainer) {
					this.$refs.tableContainer.scrollLeft = target.scrollLeft
				}

				if (this.$refs.dataTable) {
					this.$refs.dataTable.scrollLeft = target.scrollLeft
				}
			} else if (target === this.$refs.tableContainer) {
				if (this.$refs.topScrollbar) {
					this.$refs.topScrollbar.scrollLeft = target.scrollLeft
				}
				if (this.$refs.bottomScrollbar) {
					this.$refs.bottomScrollbar.scrollLeft = target.scrollLeft
				}

				if (this.$refs.dataTable) {
					this.$refs.dataTable.scrollLeft = target.scrollLeft
				}
			} else if (target === this.$refs.dataTable) {
				if (this.$refs.topScrollbar) {
					this.$refs.topScrollbar.scrollLeft = target.scrollLeft
				}
				if (this.$refs.bottomScrollbar) {
					this.$refs.bottomScrollbar.scrollLeft = target.scrollLeft
				}

				if (this.$refs.tableContainer) {
					this.$refs.tableContainer.scrollLeft = target.scrollLeft
				}
			}
		},

		updateScrollbarSizes() {
			this.$nextTick(() => {
				if (
					this.$refs.dataTable &&
					this.$refs.topScrollbar &&
					this.$refs.bottomScrollbar
				) {
					const tableWidth = this.$refs.dataTable.scrollWidth
					const clientWidth = this.$refs.dataTable.clientWidth

					if (this.$refs.topScrollbarContent) {
						this.$refs.topScrollbarContent.style.width = tableWidth + "px"
					}

					if (this.$refs.bottomScrollbarContent) {
						this.$refs.bottomScrollbarContent.style.width = tableWidth + "px"
					}
					if (this.$refs.bottomScrollbar) {
						this.$refs.bottomScrollbar.style.width = "100%"
					}
				}
			})
		},

		refreshScrollbars() {
			this.$nextTick(() => {
				this.updateScrollbarSizes()

				if (
					this.$refs.dataTable &&
					this.$refs.topScrollbar &&
					this.$refs.bottomScrollbar
				) {
					const scrollLeft = this.$refs.dataTable.scrollLeft
					this.$refs.topScrollbar.scrollLeft = scrollLeft
					this.$refs.bottomScrollbar.scrollLeft = scrollLeft
				}
			})
		},
	},

	watch: {
		modelInfoArray: {
			handler() {
				this.$nextTick(() => {
					this.refreshScrollbars()
				})
			},
			deep: true,
		},
	},

	mounted() {
		this.$nextTick(() => {
			this.refreshScrollbars()
		})
	},

	updated() {
		this.$nextTick(() => {
			this.refreshScrollbars()
		})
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

	border-right: 1px solid #ccc;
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

.horizontal-scrollbar {
	height: 16px;
	background-color: #f5f5f5;
	border: 1px solid #ddd;
	overflow-x: auto;
	overflow-y: hidden;
}

.horizontal-scrollbar::-webkit-scrollbar {
	height: 10px;
}

.horizontal-scrollbar::-webkit-scrollbar-track {
	background: #f5f5f5;
	border-radius: 0;
}

.horizontal-scrollbar::-webkit-scrollbar-thumb {
	background: #7c919e;
	border-radius: 50px;
}

.scrollbar-content {
	height: 1px;
}

.data-table {
	-ms-overflow-style: none;
	scrollbar-width: none;
}

.data-table::-webkit-scrollbar {
	display: none;
}
.data-table-container {
	overflow-x: auto;
	-ms-overflow-style: none;
	scrollbar-width: none;
}

.data-table-container::-webkit-scrollbar {
	display: none;
}
</style>
