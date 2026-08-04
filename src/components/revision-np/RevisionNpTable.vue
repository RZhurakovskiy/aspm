﻿<template>
	<v-card>
		<v-card-title style="background-color: #2d2d2d" class="mb-2">
			<v-row class="text-caption" dense>
				<v-col cols="1"> <span class="white--text">Дата</span></v-col>
				<v-col cols="1"> <span class="white--text">Смена</span></v-col>
				<v-col cols="1"> <span class="white--text">Мастер/Участок</span></v-col>
				<v-col cols="2"> <span class="white--text">Модель</span></v-col>
				<v-col cols="1"> <span class="white--text">Артикль</span></v-col>
				<v-col cols="1">
					<span class="white--text">
						Количество <br />
						(ВСЕГО/ГОДНОЕ/БРАК)
					</span>
				</v-col>
				<v-col cols="1"> <span class="white--text">Дефекты</span></v-col>
				<v-col v-if="!showReviewed" cols="1">
					<span class="white--text">
						Осталось <br />
						пересмотреть
					</span>
				</v-col>

				<v-col cols="1"> <span class="white--text">Действие</span></v-col>
				<v-col cols="2"> <span class="white--text">Статус</span></v-col>
			</v-row>
		</v-card-title>

		<v-card-text
			v-for="(item, index) in dataModel"
			class="text-caption pa-0"
			:key="index"
		>
			<v-row class="mb-3 day-row" :key="item.date + index" dense>
				<v-col cols="1">
					<span class="text-left font-weight-bold">{{ item.date }}</span>
				</v-col>
			</v-row>

			<template v-for="(shift, shiftIndex) in item.shift">
				<template v-for="(model, modelIndex) in shift.model">
					<template v-for="(group, groupIndex) in getDefectGroups(model.defects)">
						<template v-for="(defect, defectIndex) in group.items">
						<v-row
							:key="`${shiftIndex}-${modelIndex}-${groupIndex}-${defectIndex}`"
							:class="[
								'align-center',
								defectIndex === 0 ? 'revision-group-start' : ''
							]"
						>
							<v-col cols="1"></v-col>
							<template v-if="defectIndex === 0">
								<v-col cols="1" class="group-cell">
									<div class="shift-cell">
										<span>Смена: {{ shift.shift }}</span>
										<span
											:class="shift.status ? 'shift-status-open' : 'shift-status-closed'"
										>
											{{ shift.status ? 'Открыта' : 'Закрыта' }}
										</span>
									</div>
								</v-col>
								<v-col cols="1" class="group-cell">
									<div>
										<div>{{ shift.title_master }}</div>
										<div v-if="shift.operator || shift.id_operator_jss">
											Оператор: {{ shift.operator || shift.id_operator_jss }}
										</div>
										<div>{{ shift.title_area }}</div>
									</div>
								</v-col>
								<v-col cols="2" class="group-cell">
									<span
										:style="{ color: model.series_development_color || '#6f757c' }"
									>
										{{ model.model }}
									</span>
								</v-col>
								<v-col cols="1" class="group-cell">
									<span
										:style="{ color: model.series_development_color || '#6f757c' }"
									>
										{{ model.article }}
									</span>
								</v-col>
								<v-col cols="1" class="group-cell d-flex justify-space-between">
									<revision-history-button
										v-if="defect.revision_np_id && !showReviewed"
										:revision-np-id="defect.revision_np_id"
										:history-cache="historyCache"
										:history-loading="historyLoading"
										:fetch-history="fetchHistory"
									>
										<template v-slot:activator="{ on, attrs, open }">
											<v-btn
												small
												color="#D1D1D1"
												class="history-btn"
												v-bind="attrs"
												v-on="on"
												@click="open"
											>
												{{ getTotal(defect) }} / {{ getOk(defect) }} /
												{{ getScrap(defect) }}
											</v-btn>
										</template>
									</revision-history-button>
									<span
										v-if="showReviewed || !defect.revision_np_id"
										class="mr-2"
									>
										{{ getTotal(defect) }} / {{ getOk(defect) }} /
										{{ getScrap(defect) }}
									</span>
								</v-col>
							</template>
							<template v-else>
								<v-col cols="1"></v-col>
								<v-col cols="1"></v-col>
								<v-col cols="2"></v-col>
								<v-col cols="1"></v-col>
								<v-col cols="1"></v-col>
							</template>
							<v-col cols="1">
								<div class="defect-cell">
									<span v-if="defect.is_manual" class="manual-badge">
										Ручной НП
									</span>
									<div v-if="defect.defect_1lvl">{{ defect.defect_1lvl }}</div>
									<div v-if="defect.defect_2lvl">{{ defect.defect_2lvl }}</div>
									<div v-if="!defect.defect_1lvl && !defect.defect_2lvl">
										{{ defect.defect }}
									</div>
								</div>
							</v-col>
							<v-col v-if="!showReviewed" cols="1">
								<span>{{ defect.quant }}</span>
							</v-col>
							<v-col cols="1" class="action-col">
								<div class="action-wrap">
									<revision-history-button
										v-if="showReviewed && defect.revision_np_id"
										:revision-np-id="defect.revision_np_id"
										:history-cache="historyCache"
										:history-loading="historyLoading"
										:fetch-history="fetchHistory"
									>
										<template v-slot:activator="{ on, attrs, open }">
											<v-btn
												small
												color="#D1D1D1"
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
										color="#D1D1D1"
										@click="isShowDialogRevisionNp(model, shift, defect, item.date)"
									>
										Пересмотр
									</v-btn>
								</div>
							</v-col>
							<v-col cols="2">
								<v-sheet
									class="elevation-2 ml-5 mr-5 mt-1"
									:color="showReviewed ? '#8BC34A' : '#D9C791'"
									rounded="xs"
								>
									{{ showReviewed ? 'ПЕРЕСМОТРЕНО' : 'НЕ ПЕРЕСМОТРЕНО' }}
								</v-sheet>
							</v-col>
						</v-row>
						</template>
					</template>
				</template>
			</template>

			<div v-if="!item.shift || !item.shift.length">
				<span class="red--text">Данные на {{ item.date }} - отсутствуют</span>
			</div>
			<v-divider class="mt-5 mb-5"></v-divider>
		</v-card-text>
	</v-card>
</template>

<script>
import RevisionHistoryButton from "@/components/general-ui/RevisionHistoryButton.vue"

export default {
	components: {
		RevisionHistoryButton,
	},
	props: {
		dataModel: Array,
		isShowPreloader: Boolean,
		showReviewed: {
			type: Boolean,
			default: false,
		},
		historyCache: {
			type: Object,
			default: () => ({}),
		},
		historyLoading: {
			type: Object,
			default: () => ({}),
		},
		fetchHistory: Function,
	},

	data() {
		return {
			dataModelHeaderTest: [
				{
					text: "ДАТА",
					value: "date",
					cellClass: "text-caption",
					class: "white--text",
				},
				{
					text: "СМЕНА",
					value: "shift",
					cellClass: "text-caption",
					class: "white--text",
				},
				{
					text: "МОДЕЛЬ",
					value: "model",
					cellClass: "text-caption",
					class: "white--text",
				},
				{
					text: "АРТИКЛЬ",
					value: "article",
					cellClass: "text-caption",
					class: "white--text",
				},
				{
					text: "КОЛИЧЕСТВО (ВСЕГО/ГОДНОЕ/БРАК)",
					value: "qntOkNok",
					cellClass: "text-caption",
					class: "white--text",
				},
				{
					text: "ДЕЙСТВИЯ",
					value: "action",
					cellClass: "text-caption",
					class: "white--text",
				},
			],
		}
	},
	methods: {
		isShowDialogRevisionNp(model, shift, defect, date) {
			const operator = shift.operator || shift.id_operator_jss || ""
			this.$emit(
				"isShowDialogRevisionNp",
				{
					...model,
					defects_id: defect?.id || null,
					defect: defect?.defect || "",
					defect_1lvl: defect?.defect_1lvl || "",
					defect_2lvl: defect?.defect_2lvl || "",
					shift: String(shift.shift ?? ""),
					master: shift.title_master || "",
					operator,
					total_quantity: Number(defect?.quant || 0),
				},
				date
			)
		},
		getHistory(revisionNpId) {
			return this.historyCache?.[revisionNpId] || null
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
			if (typeof this.fetchHistory !== "function") return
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
.v-data-table >>> .v-data-table-header {
	background-color: #2d2d2d !important;
}
.v-tooltip__content {
	white-space: normal !important;
	max-width: 300px;
}
.cursor-pointer {
	cursor: pointer;
}
.history-btn {
	min-width: 140px;
	text-transform: none;
}
.action-col {
	display: flex;
	justify-content: center;
	align-items: center;
}
.action-wrap {
	display: flex;
	align-items: center;
	gap: 8px;
	padding-right: 10px;
}
.group-cell {
	display: flex;
	align-items: center;
	justify-content: center;
}
.shift-cell {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 2px;
}
.shift-status-open {
	color: #2e7d32;
	font-weight: 600;
	font-size: 11px;
}
.shift-status-closed {
	color: #c62828;
	font-weight: 600;
	font-size: 11px;
}
.defect-cell {
	line-height: 1.25;
}
.manual-badge {
	display: inline-block;
	margin-bottom: 4px;
	padding: 2px 6px;
	border-radius: 10px;
	font-size: 10px;
	font-weight: 600;
	letter-spacing: 0.2px;
	background: #5b6168;
	color: #ffffff;
}
.revision-group-start {
	border-top: 1px solid #d5d9de;
	padding-top: 6px;
	margin-top: 6px;
}
.day-row {
	background: #f0f2f4;
	border-radius: 6px;
	padding: 6px 8px;
	margin-top: 8px;
	margin-bottom: 8px;
}
</style>
