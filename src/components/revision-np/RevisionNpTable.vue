<template>
	<div class="np-scroll">
		<div class="np-table" :class="{ 'np-table--reviewed': showReviewed }">
			<div class="np-head">
				<span class="np-th">Смена</span>
				<span class="np-th">Мастер/Участок</span>
				<span class="np-th">Модель</span>
				<span class="np-th">Артикль</span>
				<span class="np-th np-th--center">
					Количество
					<small class="np-th__hint">(ВСЕГО/ГОДНОЕ/БРАК)</small>
				</span>
				<span class="np-th">Дефекты</span>
				<span v-if="!showReviewed" class="np-th np-th--center">
					Осталось <br />
					пересмотреть
				</span>
				<span class="np-th np-th--center">Действие</span>
				<span class="np-th np-th--center">Статус</span>
			</div>

			<section v-for="(item, index) in dataModel" :key="index" class="np-day">
				<h3 class="np-day__title">{{ item.date }}</h3>

				<template v-for="(shift, shiftIndex) in item.shift">
					<template v-for="(model, modelIndex) in shift.model">
						<template v-for="(group, groupIndex) in getDefectGroups(model.defects)">
							<div
								v-for="(defect, defectIndex) in group.items"
								:key="`${shiftIndex}-${modelIndex}-${groupIndex}-${defectIndex}`"
								:class="['np-row', defectIndex === 0 ? 'np-row--start' : 'np-row--next']"
							>
								<template v-if="defectIndex === 0">
									<div class="np-cell np-shift">
										<span class="np-shift__title">Смена: {{ shift.shift }}</span>
										<span
											:class="[
												'np-shift__status',
												shift.status ? 'np-shift__status--open' : 'np-shift__status--closed',
											]"
										>
											{{ shift.status ? 'Открыта' : 'Закрыта' }}
										</span>
									</div>
									<div class="np-cell np-people">
										<span class="np-people__master">{{ shift.title_master }}</span>
										<span v-if="shift.operator || shift.id_operator_jss" class="np-muted">
											Оператор: {{ shift.operator || shift.id_operator_jss }}
										</span>
										<span class="np-muted">{{ shift.title_area }}</span>
									</div>
									<div class="np-cell np-model">
										<span :style="{ color: model.series_development_color || '#6f757c' }">
											{{ model.model }}
										</span>
									</div>
									<div class="np-cell np-article">
										<span :style="{ color: model.series_development_color || '#6f757c' }">
											{{ model.article }}
										</span>
									</div>
									<div class="np-cell np-cell--center np-qty">
										<revision-history-button
											v-if="defect.revision_np_id && !showReviewed"
											:revision-np-id="defect.revision_np_id"
											:history-cache="historyByRevisionId"
											:history-loading="historyLoadingByRevisionId"
											:fetch-history="fetchHistory"
										>
											<template v-slot:activator="{ on, attrs, open }">
												<v-btn
													small
													depressed
													color="#D1D1D1"
													class="np-btn np-btn--history"
													v-bind="attrs"
													v-on="on"
													@click="open"
												>
													{{ getTotal(defect) }} / {{ getOk(defect) }} /
													{{ getScrap(defect) }}
												</v-btn>
											</template>
										</revision-history-button>
										<span v-if="showReviewed || !defect.revision_np_id">
											{{ getTotal(defect) }} / {{ getOk(defect) }} /
											{{ getScrap(defect) }}
										</span>
									</div>
								</template>
								<div v-else class="np-gap"></div>

								<div class="np-cell np-defect">
									<span v-if="defect.is_manual" class="manual-badge">
										{{ terms.manual }}
									</span>
									<span v-if="defect.defect_1lvl">{{ defect.defect_1lvl }}</span>
									<span v-if="defect.defect_2lvl">{{ defect.defect_2lvl }}</span>
									<span v-if="!defect.defect_1lvl && !defect.defect_2lvl">
										{{ defect.defect }}
									</span>
								</div>
								<div v-if="!showReviewed" class="np-cell np-cell--center np-remaining">
									{{ defect.quant }}
								</div>
								<div class="np-cell np-cell--center">
									<revision-history-button
										v-if="showReviewed && defect.revision_np_id"
										:revision-np-id="defect.revision_np_id"
										:history-cache="historyByRevisionId"
										:history-loading="historyLoadingByRevisionId"
										:fetch-history="fetchHistory"
									>
										<template v-slot:activator="{ on, attrs, open }">
											<v-btn
												small
												depressed
												color="#D1D1D1"
												class="np-btn"
												v-bind="attrs"
												v-on="on"
												@click="open"
											>
												История
											</v-btn>
										</template>
									</revision-history-button>
									<v-btn
										v-if="!showReviewed"
										small
										depressed
										color="#D1D1D1"
										class="np-btn"
										@click="openRevision(model, shift, defect, item.date)"
									>
										Пересмотр
									</v-btn>
								</div>
								<div class="np-cell np-cell--center">
									<span
										:class="[
											'np-status',
											showReviewed ? 'np-status--reviewed' : 'np-status--pending',
										]"
									>
										{{ showReviewed ? 'ПЕРЕСМОТРЕНО' : 'НЕ ПЕРЕСМОТРЕНО' }}
									</span>
								</div>
							</div>
						</template>
					</template>
				</template>

				<div v-if="!item.shift || !item.shift.length" class="np-empty">
					Данные на {{ item.date }} - отсутствуют
				</div>
			</section>
		</div>
	</div>
</template>

<script>
import { mapActions, mapState } from "vuex"
import RevisionHistoryButton from "@/components/general-ui/RevisionHistoryButton.vue"
import { getTerms } from "@/constants/terminology"

export default {
	components: {
		RevisionHistoryButton,
	},
	props: {
		dataModel: Array,
		showReviewed: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return { terms: getTerms() }
	},
	computed: {
		...mapState("revisionNp", [
			"historyByRevisionId",
			"historyLoadingByRevisionId",
		]),
	},
	methods: {
		...mapActions("revisionNp", ["fetchHistory", "openRevisionDialog"]),
		openRevision(model, shift, defect, date) {
			this.openRevisionDialog({ model, shift, defect, date })
		},
		getHistory(revisionNpId) {
			return this.historyByRevisionId[revisionNpId] || null
		},
		getTotal(defect) {
			const history = this.getHistory(defect.revision_np_id)
			if (history?.history?.qty_total_initial != null) {
				return history.history.qty_total_initial
			}
			return defect.quant || 0
		},
		getOk(defect) {
			const history = this.getHistory(defect.revision_np_id)
			if (history?.history?.qty_ok_total != null) {
				return history.history.qty_ok_total
			}
			return 0
		},
		getScrap(defect) {
			const history = this.getHistory(defect.revision_np_id)
			if (history?.history?.qty_scrap_total != null) {
				return history.history.qty_scrap_total
			}
			return 0
		},
		getDefectGroups(defects = []) {
			const groups = []
			const map = new Map()
			let order = 0

			defects.forEach(defect => {
				const rawRev =
					defect?.revision_np_id ??
					defect?.history_id ??
					defect?.manual_revision_np_id ??
					null
				const revKey =
					rawRev !== null &&
					rawRev !== undefined &&
					String(rawRev) !== ''
						? String(rawRev)
						: null

				if (revKey) {
					const key = `rev-${revKey}`
					if (!map.has(key)) {
						const group = {
							key,
							hasRevision: true,
							revision_np_id: revKey,
							items: [],
							order: order++,
						}
						map.set(key, group)
						groups.push(group)
					}
					map.get(key).items.push(defect)
				} else {
					const key = `def-${defect?.id || Math.random()}`
					const group = {
						key,
						hasRevision: false,
						revision_np_id: null,
						items: [defect],
						order: order++,
					}
					groups.push(group)
				}
			})

			return groups.sort((a, b) => a.order - b.order)
		},
		prefetchHistory() {
			this.dataModel.forEach(dayItem => {
				dayItem.shift?.forEach(shiftItem => {
					shiftItem.model?.forEach(modelItem => {
						modelItem.defects?.forEach(defectItem => {
							if (defectItem?.revision_np_id) {
								this.fetchHistory(defectItem.revision_np_id)
							}
						})
					})
				})
			})
		},
	},
	mounted() {
		this.prefetchHistory()
	},
	watch: {
		dataModel() {
			this.prefetchHistory()
		},
	},
}
</script>

<style scoped>
/* Палитра прежняя: #2d2d2d (шапка, текст), #718896 (акцент), #d1d1d1 (кнопки), #d9c791 и #8bc34a (статусы) */

/* узкий экран: таблица прокручивается по горизонтали, а не ломает вёрстку */
.np-scroll {
	overflow-x: auto;
	border-radius: 12px;
}

.np-table {
	text-align: left;
	/* одна сетка колонок на шапку и все строки, поэтому столбцы всегда совпадают */
	--np-columns: 96px minmax(130px, 1.1fr) minmax(170px, 2fr) minmax(120px, 1fr) 120px
		minmax(140px, 1.3fr) 84px 104px 150px;
	min-width: 1240px;
	background: #fff;
	border: 1px solid #e3e6e9;
	border-radius: 12px;
	overflow: hidden;
	box-shadow: 0 1px 3px rgba(45, 45, 45, 0.06);
	color: #2d2d2d;
	font-size: 13px;
}

.np-table--reviewed {
	--np-columns: 96px minmax(130px, 1.1fr) minmax(170px, 2fr) minmax(120px, 1fr) 120px
		minmax(140px, 1.3fr) 104px 150px;
}

.np-head,
.np-row {
	display: grid;
	grid-template-columns: var(--np-columns);
	column-gap: 12px;
	align-items: center;
	padding-left: 20px;
	padding-right: 20px;
}

/* шапка */
.np-head {
	min-height: 56px;
	background: #2d2d2d;
	color: #fff;
	font-size: 11px;
	font-weight: 600;
	letter-spacing: 0.5px;
	text-transform: uppercase;
}

.np-th {
	line-height: 1.35;
}

.np-th--center {
	text-align: center;
}

.np-th__hint {
	display: block;
	font-size: 10px;
	font-weight: 500;
	letter-spacing: 0.2px;
	opacity: 0.75;
}

/* день */
.np-day + .np-day {
	border-top: 1px solid #e3e6e9;
}

.np-day__title {
	margin: 0;
	padding: 10px 20px 10px 17px;
	background: #f0f2f4;
	border-left: 3px solid #718896;
	border-bottom: 1px solid #e3e6e9;
	color: #2d2d2d;
	font-size: 13px;
	font-weight: 700;
	letter-spacing: 0.3px;
}

/* строки */
.np-row {
	min-height: 60px;
	padding-top: 10px;
	padding-bottom: 10px;
	transition: background-color 0.15s ease;
}

.np-row:hover {
	background: #f7f8f9;
}

.np-row--start {
	border-top: 1px solid #eceef0;
}

.np-day__title + .np-row--start {
	border-top: 0;
}

/* продолжение группы пересмотра: пустые ячейки слева, тонкая отбивка */
.np-row--next {
	min-height: 40px;
	padding-top: 2px;
}

.np-gap {
	grid-column: span 5;
}

.np-cell {
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: flex-start;
	gap: 2px;
	min-width: 0;
	line-height: 1.35;
	overflow-wrap: anywhere;
}

.np-cell--center {
	align-items: center;
	text-align: center;
}

.np-muted {
	color: #6f757c;
	font-size: 12px;
}

/* смена */
.np-shift__title {
	font-weight: 600;
}

.np-shift__status {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	font-size: 11px;
	font-weight: 600;
}

.np-shift__status::before {
	content: "";
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: currentColor;
}

.np-shift__status--open {
	color: #2e7d32;
}

.np-shift__status--closed {
	color: #c62828;
}

/* мастер, участок */
.np-people__master {
	font-weight: 600;
}

/* модель и артикль: цвет серии задаётся данными */
.np-model,
.np-article {
	font-weight: 500;
}

.np-qty {
	font-variant-numeric: tabular-nums;
}

.np-remaining {
	font-weight: 600;
	font-variant-numeric: tabular-nums;
}

/* дефекты */
.np-defect {
	align-items: flex-start;
	text-transform: uppercase;
	font-size: 12px;
	letter-spacing: 0.2px;
}

.manual-badge {
	display: inline-block;
	margin-bottom: 4px;
	padding: 2px 8px;
	border-radius: 6px;
	background: #5b6168;
	color: #fff;
	font-size: 10px;
	font-weight: 600;
	letter-spacing: 0.2px;
	line-height: 1.3;
	text-transform: none;
}

/* кнопки без тени, одинаковой ширины в столбце */
.np-btn {
	min-width: 96px !important;
	border-radius: 6px;
	font-size: 11px;
	font-weight: 600;
	letter-spacing: 0.5px;
}

.np-btn--history {
	min-width: 0 !important;
	text-transform: none;
	font-variant-numeric: tabular-nums;
	letter-spacing: 0.2px;
}

/* статус */
.np-status {
	display: inline-block;
	padding: 5px 12px;
	border-radius: 999px;
	font-size: 11px;
	font-weight: 700;
	letter-spacing: 0.3px;
	white-space: nowrap;
}

.np-status--pending {
	background: #d9c791;
	color: #2d2d2d;
}

.np-status--reviewed {
	background: #8bc34a;
	color: #2d2d2d;
}

/* день без данных */
.np-empty {
	padding: 16px 20px;
	color: #6f757c;
	font-size: 12px;
	text-align: center;
}
</style>
