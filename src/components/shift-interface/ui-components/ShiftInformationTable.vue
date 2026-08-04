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
									<div class="mt-2 snapshot-model-action-buttons">
										<v-btn
											v-if="
												canEditShiftData &&
												(useExitSnapshotModelColumns ||
													dataItem.flag_avalible_edit)
											"
											small
											text
											@click="isOpenDialogEditModel(dataItem, colIndex)"
										>
											<v-icon
												v-if="useExitSnapshotModelColumns"
												small
												color="white"
												>mdi-square-edit-outline</v-icon>
											<v-img
												v-else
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
								<template v-else>
									{{
										snapshotTotalTableCell(
											header,
											typeInfo,
											typeIndex
										)
									}}
								</template>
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
				class="shift-empty-state text-center mt-8"
		>
					<div class="mt-3 shift-empty-state__title">
						<span>Данные по смене отсутствуют</span>
					</div>
					<div class="mt-1 shift-empty-state__subtitle">
						<span>Для этой смены еще не добавлены модели или данные не были заполнены.</span>
					</div>
		</div>
	</div>
</template>

<script>
import { DOWNTIME_TO_API_MAP, DOWNTIME_TYPES } from "@/constants/downTimeTypes"
import { effectiveCircleMinutesForAllocation } from "@/general-functions/effectiveCircleMinutesForAllocation"
import { resolveShiftTableCellColor } from "@/general-functions/shiftTableCellColor.js"
import { mapGetters, mapState } from "vuex"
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
/** Артикул-заглушка для колонок из snapshot (ShiftInterfaceCopy) */
const SNAPSHOT_EXIT_ARTICLE = "0000000"

export default {
	name: "ShiftInformationTable",
	props: {
		/**
		 * Колонки таблицы — уникальные model из snapshot (model_exit_value), артикул SNAPSHOT_EXIT_ARTICLE
		 * @see ShiftInterfaceCopy + flag_18_way
		 */
		useExitSnapshotModelColumns: {
			type: Boolean,
			default: false,
		},
			storeNamespace: {
			type: String,
			default: "getModelToShift",
		},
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
		...mapState("getModelToShift", [
			"modelInfoArray",
			"modelInfoLabelObject",

			"totalSumModelInfo",
			"flagManyArticleDowntime",
			"isLoading",
		]),
		shiftStoreState() {
			return this.$store.state[this.storeNamespace] || {}
		},
		modelInfoArray() {
			return this.shiftStoreState.modelInfoArray || []
		},
		modelInfoLabelObject() {
			return this.shiftStoreState.modelInfoLabelObject || {}
		},
		totalSumModelInfo() {
			return this.shiftStoreState.totalSumModelInfo || []
		},
		flagManyArticleDowntime() {
			return this.shiftStoreState.flagManyArticleDowntime || false
		},
		isLoading() {
			return this.shiftStoreState.isLoading || false
		},
		getLoadingData() {
			return this.$store.getters[`${this.storeNamespace}/getLoadingData`] || false
		},
		getFlagSbs() {
			return this.$store.getters[`${this.storeNamespace}/getFlagSbs`] || false
		},
		canEditShiftData() {
			return this.role !== "сотрудник"
		},

		...mapState("auth", ["role"]),
		...mapState("getModelToShiftSAP", ["modelInfoArraySAP"]),
		...mapState("shiftInterfaceCopyDefects", [
			"totalsBySnapshotColumnKey",
		]),

		...mapGetters("shiftTimeDistribution", [
			"sumByApiTitle",
			"totalForFinal",
		]),
		...mapGetters("getCircleIteration", [
			"getCircleMainData",
			"getSnapshotTableMetrics",
		]),

		/**
		 * Время работы в потоке по модели (мин): по каждому кругу (min(time_iter, 13.5) / число форм) ×
		 * число форм «со стеклом» (режим, без type) с данной моделью; сумма по кругам.
		 */
		snapshotWorkTimeByModel() {
			if (!this.useExitSnapshotModelColumns) {
				return {}
			}
			const data = this.getCircleMainData
			const metrics = this.getSnapshotTableMetrics
			if (
				!data ||
				typeof data !== "object" ||
				Array.isArray(data) ||
				!metrics ||
				typeof metrics !== "object"
			) {
				return {}
			}
			const sums = {}
			for (const stageKey of Object.keys(data)) {
				const forms = data[stageKey]?.form
				if (!Array.isArray(forms) || forms.length === 0) {
					continue
				}
				const T = metrics[stageKey]?.time_iter
				if (T == null || Number(T) <= 0) {
					continue
				}
				const Tcap = effectiveCircleMinutesForAllocation(T)
				const perForm = Tcap / forms.length
				for (const cell of forms) {
					const v = cell?.value
					if (!v || typeof v !== "object") {
						continue
					}
					if (v.type) {
						continue
					}
					const m = v.model
					if (m == null || String(m).trim() === "") {
						continue
					}
					const key = String(m).trim()
					sums[key] = (sums[key] || 0) + perForm
				}
			}
			const rounded = {}
			for (const k of Object.keys(sums)) {
				rounded[k] = Math.round(sums[k] * 100) / 100
			}
			return rounded
		},

		/**
		 * «Вход, шт» (in_series): число плашек «со стеклом» (режим, без type пропуска)
		 * с данной моделью по всем кругам — просто сумма таких форм.
		 */
		snapshotGlassFormsCountByModel() {
			if (!this.useExitSnapshotModelColumns) {
				return {}
			}
			const data = this.getCircleMainData
			if (
				!data ||
				typeof data !== "object" ||
				Array.isArray(data)
			) {
				return {}
			}
			const sums = {}
			for (const stageKey of Object.keys(data)) {
				const forms = data[stageKey]?.form
				if (!Array.isArray(forms) || forms.length === 0) {
					continue
				}
				for (const cell of forms) {
					const v = cell?.value
					if (!v || typeof v !== "object") {
						continue
					}
					if (v.type) {
						continue
					}
					const m = v.model
					if (m == null || String(m).trim() === "") {
						continue
					}
					const key = String(m).trim()
					sums[key] = (sums[key] || 0) + 1
				}
			}
			return sums
		},

		/**
		 * «Пропускные формы - настройка, мин» (another_setting): по кругам
		 * (min(time_iter, 13.5) / число форм) × число пропусков с type «настройка» и данной моделью.
		 */
		snapshotSkipSettingMinutesByModel() {
			if (!this.useExitSnapshotModelColumns) {
				return {}
			}
			const data = this.getCircleMainData
			const metrics = this.getSnapshotTableMetrics
			if (
				!data ||
				typeof data !== "object" ||
				Array.isArray(data) ||
				!metrics ||
				typeof metrics !== "object"
			) {
				return {}
			}
			const sums = {}
			for (const stageKey of Object.keys(data)) {
				const forms = data[stageKey]?.form
				if (!Array.isArray(forms) || forms.length === 0) {
					continue
				}
				const T = metrics[stageKey]?.time_iter
				if (T == null || Number(T) <= 0) {
					continue
				}
				const Tcap = effectiveCircleMinutesForAllocation(T)
				const perForm = Tcap / forms.length
				for (const cell of forms) {
					const v = cell?.value
					if (!v || typeof v !== "object") {
						continue
					}
					if (this.normalizedSkipFormType(v) !== "настройка") {
						continue
					}
					const key = this.snapshotSkipFormModelKey(v)
					if (!key) {
						continue
					}
					sums[key] = (sums[key] || 0) + perForm
				}
			}
			const rounded = {}
			for (const k of Object.keys(sums)) {
				rounded[k] = Math.round(sums[k] * 100) / 100
			}
			return rounded
		},

		/**
		 * Строки model_work для сопоставления с именами из snapshot: основная смена + SAP
		 * (без дублирования по id; приоритет у записи из getModel2Shift).
		 */
		snapshotModelLookupRows() {
			const main = Array.isArray(this.modelInfoArray)
				? this.modelInfoArray
				: []
			const sap = Array.isArray(this.modelInfoArraySAP)
				? this.modelInfoArraySAP
				: []
			const byId = new Map()
			for (const item of main) {
				if (!item || item.id == null || item.id === "") {
					continue
				}
				byId.set(String(item.id), item)
			}
			for (const item of sap) {
				if (!item || item.id == null || item.id === "") {
					continue
				}
				const k = String(item.id)
				if (!byId.has(k)) {
					byId.set(k, item)
				}
			}
			return Array.from(byId.values())
		},

		/** Строка модели из данных смены по имени (для snapshot-колонок) */
		snapshotModelInfoByName() {
			const arr = this.snapshotModelLookupRows
			if (!Array.isArray(arr)) {
				return {}
			}
			const map = {}
			for (const item of arr) {
				if (!item || item.model == null) {
					continue
				}
				const key = String(item.model).trim()
				if (!key) {
					continue
				}
				map[key] = item
			}
			return map
		},

		/**
		 * Поле setup по имени модели из данных смены (не расчёт по snapshot-кругам).
		 */
		snapshotSetupByModelNameFromShift() {
			const byName = this.snapshotModelInfoByName
			const map = {}
			for (const key of Object.keys(byName)) {
				const v = byName[key]?.setup
				map[key] =
					v != null && Number.isFinite(Number(v)) ? Number(v) : 0
			}
			return map
		},

		/**
		 * Поля простоев из смены, подставляемые в snapshot-колонку (кроме work_time,
		 * setup, another_setting, another_setup — они задаются отдельно).
		 */
		snapshotDowntimeFieldsFromShiftKeys() {
			const isBor = BASE_LOCATION === "Bor"
			if (isBor) {
				return [
					"maitanence_dt",
					"another",
					"plan_dt",
					"ppr",
					"delvelopment_dt",
					"jc_model",
					"jc_version",
					"tooling_repair",
					"scw",
				]
			}
			return [
				"maitanence_dt",
				"another",
				"plan_dt",
				"ppr",
				"delvelopment_dt",
				"jc_model",
				"tooling_repair",
			]
		},

		/** Ключи полей, сумма которых даёт «Время итого, мин» (как в service_model) */
		snapshotFinalTimeComponentKeys() {
			const isBor = BASE_LOCATION === "Bor"
			if (isBor) {
				return [
					"work_time",
					"setup",
					"maitanence_dt",
					"another",
					"plan_dt",
					"ppr",
					"delvelopment_dt",
					"jc_model",
					"jc_version",
					"tooling_repair",
					"scw",
					"another_setup",
					"another_setting",
				]
			}
			return [
				"work_time",
				"plan_dt",
				"jc_model",
				"maitanence_dt",
				"tooling_repair",
				"delvelopment_dt",
				"ppr",
				"another",
			]
		},

		/**
		 * «Пропускные формы - переходы, мин» (another_setup): по кругам
		 * (min(time_iter, 13.5) / число форм) × число пропусков с type «переход» и данной моделью.
		 */
		snapshotTransitionMinutesByModel() {
			if (!this.useExitSnapshotModelColumns) {
				return {}
			}
			const data = this.getCircleMainData
			const metrics = this.getSnapshotTableMetrics
			if (
				!data ||
				typeof data !== "object" ||
				Array.isArray(data) ||
				!metrics ||
				typeof metrics !== "object"
			) {
				return {}
			}
			const sums = {}
			for (const stageKey of Object.keys(data)) {
				const forms = data[stageKey]?.form
				if (!Array.isArray(forms) || forms.length === 0) {
					continue
				}
				const T = metrics[stageKey]?.time_iter
				if (T == null || Number(T) <= 0) {
					continue
				}
				const Tcap = effectiveCircleMinutesForAllocation(T)
				const perForm = Tcap / forms.length
				for (const cell of forms) {
					const v = cell?.value
					if (!v || typeof v !== "object") {
						continue
					}
					if (this.normalizedSkipFormType(v) !== "переход") {
						continue
					}
					const key = this.snapshotSkipFormModelKey(v)
					if (!key) {
						continue
					}
					sums[key] = (sums[key] || 0) + perForm
				}
			}
			const rounded = {}
			for (const k of Object.keys(sums)) {
				rounded[k] = Math.round(sums[k] * 100) / 100
			}
			return rounded
		},

		/** Уникальные названия моделей (порядок первого появления в кругах snapshot) */
		snapshotExitModelColumns() {
			if (!this.useExitSnapshotModelColumns) {
				return []
			}
			const data = this.getCircleMainData
			if (
				!data ||
				typeof data !== "object" ||
				Array.isArray(data)
			) {
				return []
			}
			const seen = new Set()
			const ordered = []
			for (const stageKey of Object.keys(data)) {
				const forms = data[stageKey]?.form
				if (!Array.isArray(forms)) {
					continue
				}
				for (const cell of forms) {
					const val = cell?.value
					if (!val || typeof val !== "object") {
						continue
					}
					const m = val.model
					if (m == null || String(m).trim() === "") {
						continue
					}
					const key = String(m).trim()
					if (seen.has(key)) {
						continue
					}
					seen.add(key)
					ordered.push(key)
				}
			}
			const workByModel = this.snapshotWorkTimeByModel
			const glassFormsByModel = this.snapshotGlassFormsCountByModel
			const skipSettingByModel = this.snapshotSkipSettingMinutesByModel
			const transitionByModel = this.snapshotTransitionMinutesByModel
			const setupFromShift = this.snapshotSetupByModelNameFromShift
			const shiftDowntimeKeys = this.snapshotDowntimeFieldsFromShiftKeys
			const result = ordered.map((name, idx) => {
				const base = this.buildSnapshotModelColumn(name, idx)
				/** До перезаписи `merged.id` строкой model_work — ключ дефектов Copy */
				const snapshotColumnKey = String(base.id)
				const shiftRow = this.resolveSnapshotShiftModelRow(name)
				const fromShift = {}
				for (const k of shiftDowntimeKeys) {
					const v = shiftRow?.[k]
					fromShift[k] =
						v != null && Number.isFinite(Number(v)) ? Number(v) : 0
				}
				const wt = workByModel[name]
				const sk = skipSettingByModel[name]
				const tr = transitionByModel[name]
				const setupVal =
					shiftRow != null &&
					shiftRow.setup != null &&
					Number.isFinite(Number(shiftRow.setup))
						? Number(shiftRow.setup)
						: setupFromShift[name] != null
						? setupFromShift[name]
						: 0
				const skipSettingVal = sk != null ? sk : 0
				const transitionVal = tr != null ? tr : 0
				const inSeriesCount = glassFormsByModel[name]
				const merged = {
					...base,
					...fromShift,
					work_time: wt != null ? wt : 0,
					setup: setupVal,
					another_setting: skipSettingVal,
					another_setup: transitionVal,
					in_series:
						inSeriesCount != null ? inSeriesCount : 0,
				}
				if (shiftRow) {
					if (shiftRow.id != null && shiftRow.id !== "") {
						merged.id = shiftRow.id
					}
					merged.related_model_id =
						shiftRow.related_model_id != null
							? shiftRow.related_model_id
							: null
					merged.flag_avalible_del = !!shiftRow.flag_avalible_del
					merged.flag_avalible_tech_list =
						!!shiftRow.flag_avalible_tech_list
					if (
						shiftRow.Series_Development != null &&
						shiftRow.Series_Development !== ""
					) {
						merged.Series_Development = shiftRow.Series_Development
					}
					if (shiftRow.Series_Development_color != null) {
						merged.Series_Development_color =
							shiftRow.Series_Development_color
					}
					if (shiftRow.related_model_id_point != null) {
						merged.related_model_id_point =
							shiftRow.related_model_id_point
					}
				}
				merged.final_time = this.computeSnapshotFinalTimeForRow(merged)
				merged.flag_avalible_edit = true
				const inNum = Number(merged.in_series)
				const inSafe = Number.isFinite(inNum) ? inNum : 0
				let defectSum = 0
				if (shiftRow && Array.isArray(shiftRow.array_defects)) {
					defectSum = shiftRow.array_defects.reduce(
						(s, d) => s + (Number(d && d.quant) || 0),
						0
					)
				}
				const copyMap = this.totalsBySnapshotColumnKey || {}
				defectSum +=
					Number(copyMap[snapshotColumnKey] ?? 0) || 0
				merged.out_series = Math.max(0, inSafe - defectSum)
				merged.scrap = defectSum
				return merged
			})
			return result
		},

		/** Сумма «Время работы в потоке» по колонкам snapshot — для ячейки Итого: Серия */
		snapshotTotalWorkTimeSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const w = Number(col?.work_time)
				if (Number.isFinite(w)) {
					s += w
				}
			}
			return Math.round(s * 100) / 100
		},

		/** Сумма «Пропускные формы - настройка, мин» (another_setting) — Итого: Серия */
		snapshotTotalAnotherSettingSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const v = Number(col?.another_setting)
				if (Number.isFinite(v)) {
					s += v
				}
			}
			return Math.round(s * 100) / 100
		},

		/** Сумма «Пропускные формы - переходы, мин» (another_setup) — Итого: Серия */
		snapshotTotalTransitionSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const v = Number(col?.another_setup)
				if (Number.isFinite(v)) {
					s += v
				}
			}
			return Math.round(s * 100) / 100
		},

		/** Сумма «Время итого, мин» (final_time) по колонкам — Итого: Серия */
		snapshotTotalFinalTimeSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const v = Number(col?.final_time)
				if (Number.isFinite(v)) {
					s += v
				}
			}
			const t = this.totalForFinal
			return Math.round((s + (t || 0)) * 100) / 100
		},

		/**
		 * Сумма «Время итого, мин» по первой колонке итогов (Серия) — для плашки «нерспределённое время» в ShiftInterfaceCopy.
		 * Пока идёт загрузка смены — null (родитель оставит another2 из API).
		 */
		seriyaFinalTimeTotalForUnallocated() {
			if (this.getLoadingData) {
				return null
			}
			if (this.useExitSnapshotModelColumns) {
				const s = this.snapshotTotalFinalTimeSeriyaSum
				if (s == null || Number.isNaN(s)) {
					return null
				}
				return Number(s)
			}
			const raw = this.totalSumModelInfo?.[0]?.final_time
			if (raw === "-" || raw == null || raw === "") {
				return Math.round((this.totalForFinal || 0) * 100) / 100
			}
			const n = Number(raw)
			const t = this.totalForFinal
			if (!Number.isFinite(n)) {
				return Math.round((t || 0) * 100) / 100
			}
			return Math.round((n + (t || 0)) * 100) / 100
		},

		/** Сумма «Вход, шт» (in_series) по колонкам — Итого: Серия */
		snapshotTotalInSeriesSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const v = Number(col?.in_series)
				if (Number.isFinite(v)) {
					s += v
				}
			}
			return Math.round(s * 100) / 100
		},

		/** Сумма «Выход, шт» (out_series) по колонкам — Итого: Серия */
		snapshotTotalOutSeriesSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const v = Number(col?.out_series)
				if (Number.isFinite(v)) {
					s += v
				}
			}
			return Math.round(s * 100) / 100
		},

		/** Сумма «Количество брака» (scrap) по колонкам — Итого: Серия; сумма количеств дефектов (модель + Copy) */
		snapshotTotalScrapSeriyaSum() {
			if (!this.useExitSnapshotModelColumns) {
				return null
			}
			const arr = this.displayedModelInfoArray
			if (!Array.isArray(arr) || arr.length === 0) {
				return 0
			}
			let s = 0
			for (const col of arr) {
				const v = Number(col?.scrap)
				if (Number.isFinite(v)) {
					s += v
				}
			}
			return Math.round(s * 100) / 100
		},

		displayedModelInfoArray() {
			if (this.useExitSnapshotModelColumns) {
				return this.snapshotExitModelColumns
			}

			const filteredModelInfoArray = Array.isArray(this.modelInfoArray)
				? this.modelInfoArray.filter(item => Boolean(item))
				: []

			const isLocation = BASE_LOCATION === "Bor"
			if (isLocation) {
				return filteredModelInfoArray
			}

			return filteredModelInfoArray.map(item => {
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
				if (this.getFlagSbs === true) {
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
				const mapping = DOWNTIME_TO_API_MAP[item.value]
				console.log("Mapping for", item.value, "->", mapping)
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
		/** Тип пропуска в нижнем регистре (согласован с v-select и API после нормализации). */
		normalizedSkipFormType(v) {
			if (!v || typeof v !== "object" || v.type == null || v.type === "") {
				return ""
			}
			return String(v.type).trim().toLowerCase()
		},
		/**
		 * Имя модели для сумм «Пропускные формы»: value.model или справочник по value.id
		 * (снимок BRL4 с id без имени).
		 */
		snapshotSkipFormModelKey(v) {
			if (!v || typeof v !== "object") {
				return null
			}
			const raw = v.model
			if (raw != null && String(raw).trim() !== "") {
				return String(raw).trim()
			}
			const id = v.id
			if (id == null || id === "") {
				return null
			}
			const rows = this.snapshotModelLookupRows
			if (!Array.isArray(rows)) {
				return null
			}
			const found = rows.find(r => r && String(r.id) === String(id))
			if (!found || found.model == null || String(found.model).trim() === "") {
				return null
			}
			return String(found.model).trim()
		},
		/** Нормализация строки модели для сопоставления snapshot ↔ modelInfoArray */
		normalizeSnapshotModelLookupKey(str) {
			if (str == null) {
				return ""
			}
			return String(str).trim().replace(/\s+/g, " ")
		},

		/**
		 * Строка модели смены по имени из snapshot: точное совпадение, без учёта регистра,
		 * нормализация пробелов, совпадение с related_model_title / артикулами.
		 * @param {string} snapshotModelName
		 * @returns {Object|null}
		 */
		resolveSnapshotShiftModelRow(snapshotModelName) {
			const wantNorm = this.normalizeSnapshotModelLookupKey(
				snapshotModelName
			)
			if (!wantNorm) {
				return null
			}
			const arr = this.snapshotModelLookupRows
			if (!Array.isArray(arr)) {
				return null
			}
			const exactMap = this.snapshotModelInfoByName
			const rawTrim = String(snapshotModelName).trim()
			if (exactMap[rawTrim]) {
				return exactMap[rawTrim]
			}
			if (exactMap[wantNorm]) {
				return exactMap[wantNorm]
			}
			const wantLower = wantNorm.toLowerCase()
			for (const item of arr) {
				if (!item) {
					continue
				}
				const candidates = [
					item.model,
					item.related_model_title,
					item.model_article_point,
					item.article,
				]
				for (const c of candidates) {
					if (c == null || c === "") {
						continue
					}
					if (
						this.normalizeSnapshotModelLookupKey(c).toLowerCase() ===
						wantLower
					) {
						return item
					}
				}
			}
			const wantSlug = this.slugForSnapshotModelMatch(snapshotModelName)
			if (wantSlug) {
				for (const item of arr) {
					if (!item) {
						continue
					}
					const candidates = [
						item.model,
						item.related_model_title,
						item.model_article_point,
						item.article,
					]
					for (const c of candidates) {
						if (c == null || c === "") {
							continue
						}
						if (this.slugForSnapshotModelMatch(c) === wantSlug) {
							return item
						}
					}
				}
			}
			const wantAlnum = this.compactModelNameKey(snapshotModelName)
			if (wantAlnum.length >= 3) {
				for (const item of arr) {
					if (!item) {
						continue
					}
					const candidates = [
						item.model,
						item.related_model_title,
						item.model_article_point,
						item.article,
					]
					for (const c of candidates) {
						if (c == null || c === "") {
							continue
						}
						if (this.compactModelNameKey(c) === wantAlnum) {
							return item
						}
					}
				}
			}
			return null
		},

		/** Буквы+цифры без разделителей (латиница и кириллица) */
		compactModelNameKey(str) {
			if (str == null) {
				return ""
			}
			return String(str)
				.replace(/[^a-zA-Z0-9\u0400-\u04FF]/g, "")
				.toLowerCase()
		},

		/** Совпадение имён с учётом _ / пробелов (snapshot BRL4 ↔ Andon) */
		slugForSnapshotModelMatch(str) {
			const n = this.normalizeSnapshotModelLookupKey(str)
			if (!n) {
				return ""
			}
			return n.replace(/_/g, " ").replace(/\s+/g, " ").toLowerCase()
		},

		/**
		 * База из total result + минуты из «Распределение времени» (shift_time_distribution) по тому же apiTitle, что строка простоя.
		 */
		parseItogoBase(val) {
			if (val == null || val === "" || val === "-") {
				return 0
			}
			const n = Number(val)
			return Number.isFinite(n) ? n : 0
		},

		/**
		 * Итог «Итого: Серия» с добавкой распределения времени (не snapshot-спецстрока).
		 * @param {string|number} raw
		 * @param {{ apiTitle: string }} header
		 */
		seriyaItogoCellWithDist(raw, header) {
			const ex = this.sumByApiTitle(header.apiTitle) || 0
			if (ex === 0) {
				return raw
			}
			const b = this.parseItogoBase(raw)
			return Math.round((b + ex) * 100) / 100
		},

		/**
		 * Snapshot-серия: числовая ячейка + минуты распределения с тем же apiTitle, что и строка таблицы.
		 */
		addSeriyaDistToSnapshotRow(sum, header) {
			const ex = this.sumByApiTitle(header.apiTitle) || 0
			if (sum == null || Number.isNaN(sum)) {
				if (ex === 0) {
					return "-"
				}
				return Math.round(ex * 100) / 100
			}
			if (ex === 0) {
				return sum
			}
			return Math.round((Number(sum) + ex) * 100) / 100
		},

		/**
		 * Значение ячейки в блоке «Итого» (для Copy snapshot — Серия / work_time = сумма по моделям)
		 */
		snapshotTotalTableCell(header, typeInfo, typeIndex) {
			if (
				this.useExitSnapshotModelColumns &&
				typeInfo.type === "Серия"
			) {
				if (header.apiTitle === "work_time") {
					return this.addSeriyaDistToSnapshotRow(
						this.snapshotTotalWorkTimeSeriyaSum,
						header
					)
				}
				if (header.apiTitle === "another_setting") {
					return this.addSeriyaDistToSnapshotRow(
						this.snapshotTotalAnotherSettingSeriyaSum,
						header
					)
				}
				if (header.apiTitle === "another_setup") {
					return this.addSeriyaDistToSnapshotRow(
						this.snapshotTotalTransitionSeriyaSum,
						header
					)
				}
				if (header.apiTitle === "final_time") {
					const sum = this.snapshotTotalFinalTimeSeriyaSum
					if (sum == null || Number.isNaN(sum)) {
						return "-"
					}
					return sum
				}
				if (header.apiTitle === "in_series") {
					return this.addSeriyaDistToSnapshotRow(
						this.snapshotTotalInSeriesSeriyaSum,
						header
					)
				}
				if (header.apiTitle === "out_series") {
					return this.addSeriyaDistToSnapshotRow(
						this.snapshotTotalOutSeriesSeriyaSum,
						header
					)
				}
				if (header.apiTitle === "scrap") {
					return this.addSeriyaDistToSnapshotRow(
						this.snapshotTotalScrapSeriyaSum,
						header
					)
				}
			}
			const raw = this.totalSumModelInfo?.[typeIndex]?.[header.apiTitle] ?? "-"
			if (typeInfo.type === "Серия") {
				return this.seriyaItogoCellWithDist(raw, header)
			}
			return raw
		},

		/**
		 * «Время итого, мин» для строки snapshot: сумма компонентов времени по модели.
		 * @param {Object} row
		 * @returns {number}
		 */
		computeSnapshotFinalTimeForRow(row) {
			if (!row || typeof row !== "object") {
				return 0
			}
			let s = 0
			for (const k of this.snapshotFinalTimeComponentKeys) {
				const v = Number(row[k])
				if (Number.isFinite(v)) {
					s += v
				}
			}
			return Math.round(s * 100) / 100
		},

		/**
		 * Заглушка колонки модели для отображения только имени из snapshot и артикула 0000000
		 * @param {string} modelName
		 * @param {number} index
		 * @returns {Object}
		 */
		buildSnapshotModelColumn(modelName, index) {
			const dash = "-"
			return {
				id: `snapshot-exit-${index}`,
				model: modelName,
				article: SNAPSHOT_EXIT_ARTICLE,
				model_article_point: SNAPSHOT_EXIT_ARTICLE,
				Series_Development: "",
				Series_Development_color: undefined,
				related_model_id_point: null,
				related_model_id: null,
				related_model_article: null,
				related_model_title: null,
				flag_avalible_edit: false,
				flag_avalible_del: false,
				flag_avalible_tech_list: false,
				status_related_development_and_procesed: false,
				status_in_work: false,
				area_work_batch: [],
				area_in_out: [],
				array_defects: [],
				down_timers: [],
				id_shift: "",
				NetPack: dash,
				work_time: 0,
				jc_version: 0,
				jc_model: 0,
				another: 0,
				another_setting: 0,
				another_setup: 0,
				delvelopment_dt: 0,
				plan_dt: 0,
				ppr: 0,
				scw: 0,
				setup: 0,
				maitanence_dt: 0,
				tooling_repair: 0,
				final_time: 0,
				jc_percent: 0,
				time_model_version_setup_maint: 0,
				yield_budget: dash,
				ku_budget: dash,
				speed_budget: dash,
				np_budget: dash,
				in_series: dash,
				out_series: dash,
				another_status: dash,
				scrap: dash,
				Yield_series: dash,
				speed: dash,
				ku: dash,
				np: dash,
				budget_scrap: dash,
			}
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
			const modelItem = this.displayedModelInfoArray?.[modelNum]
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

			const modelItem = this.displayedModelInfoArray?.[idx]
			if (!modelItem || !item) {
				return
			}
			const modelId = modelItem.id
			const related_model_id = modelItem.related_model_id
			const isSnapshotPlaceholderId =
				this.useExitSnapshotModelColumns &&
				typeof modelId === "string" &&
				String(modelId).startsWith("snapshot-exit-")

			// Режим Copy + колонки snapshot: открываем диалог с именем модели из шапки и артикулом-заглушкой (родитель сам не дергает API по id).
			if (isSnapshotPlaceholderId) {
				this.$emit(
					"isOpenDialogEditModel",
					item,
					modelId,
					related_model_id,
					idx
				)
				return
			}

			if (modelId == null || modelId === "") {
				return
			}

			this.$emit(
				"isOpenDialogEditModel",
				item,
				modelId,
				related_model_id,
				idx
			)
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
		seriyaFinalTimeTotalForUnallocated: {
			immediate: true,
			handler(val) {
				this.$emit("seriya-final-time-total", val)
			},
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
.shift-empty-state {
	padding: 24px 16px 32px;
	color: #4a5568;
}

.shift-empty-state__title {
	font-size: 16px;
	font-weight: 600;
}

.shift-empty-state__subtitle {
	font-size: 13px;
	color: #718096;
}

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

