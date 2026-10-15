<template>
	<v-menu offset-y left :close-on-content-click="false">
		<template v-slot:activator="{ on, attrs }">
			<slot name="activator" :on="on" :attrs="attrs" :open="onOpen" />
		</template>
		<v-card class="history-card" max-width="520">
			<div v-if="isHistoryLoading">Загрузка...</div>
			<div v-else>
				<div v-if="history">
					<div class="history-head">
						<div class="history-title">История пересмотра</div>
					</div>
					<div class="history-subtitle mt-1">Итого</div>
					<div class="history-grid">
						<div class="history-item">
							<span>Всего</span>
							<b>{{ history.history.qty_total_initial }}</b>
						</div>
						<div class="history-item">
							<span>Годное</span>
							<b>{{ history.history.qty_ok_total }}</b>
						</div>
						<div class="history-item">
							<span>Брак</span>
							<b>{{ history.history.qty_scrap_total }}</b>
						</div>
						<div class="history-item">
							<span>Остаток</span>
							<b>{{ history.history.qty_remaining }}</b>
						</div>
					</div>
					<div class="history-meta">
						<div>Время первого пересмотра: {{ getFirstTryTime(history.tries) }}</div>
						<div>Время последнего пересмотра: {{ getLastTryTime(history.tries) }}</div>
					</div>

					<div class="history-subtitle mt-2">Попытки</div>
					<div
						v-for="tryItem in history.tries"
						:key="tryItem.id"
						class="history-try"
					>
						<div class="history-try-head">
							<div class="history-try-title">Пересмотр {{ tryItem.try_no }}</div>
							<div :class="['history-status', getTryReviewStatusClass(tryItem)]">
								{{ getTryReviewStatus(tryItem) }}
							</div>
						</div>
						<div class="history-try-line">
							Дефект: {{ tryItem.defect_title || 'Не указано' }}
						</div>
						<div class="history-try-line">
							Количество до пересмотра:
							{{ tryItem.qty_before != null ? tryItem.qty_before : 'Не указано' }}
						</div>
						<div class="history-try-line">
							Время пересмотра:
							{{ tryItem.created_at ? formatDate(tryItem.created_at) : 'Дата не указана' }}
						</div>
						<div class="history-try-line">
							Кто пересмотрел: {{ tryItem.reviewer_name || 'Не указано' }}
						</div>
						<div class="history-try-line history-try-line-title">
							Итого по пересмотру
						</div>
						<div class="history-try-values">
							<div>Всего: <b>{{ tryItem.qty_revised }}</b></div>
							<div>Годное: <b>{{ tryItem.qty_ok }}</b></div>
							<div>Брак: <b>{{ tryItem.qty_scrap }}</b></div>
							<div>Остаток: <b>{{ tryItem.qty_remaining_after }}</b></div>
						</div>
						<div v-if="tryItem.comment" class="history-comment">
							Комментарий: {{ tryItem.comment }}
						</div>
						<div class="history-subtitle mt-2">Добавленные дефекты</div>
						<div v-if="tryItem.scrap && tryItem.scrap.length">
							<div
								v-for="scrapItem in tryItem.scrap"
								:key="scrapItem.id"
								class="history-scrap"
							>
								<span>
									{{ scrapItem.defect_title || 'Без названия' }}
									<span v-if="scrapItem.np_nrft">({{ labelForNpType(scrapItem.np_nrft) }})</span>
								</span>
								<b>{{ scrapItem.qty }}</b>
							</div>
						</div>
						<div v-else class="history-scrap-empty">Новые дефекты не добавлялись</div>
					</div>
				</div>
				<div v-else>Нет истории</div>
			</div>
		</v-card>
	</v-menu>
</template>

<script>
import { labelForNpType } from "@/constants/terminology"

export default {
	name: "RevisionHistoryButton",
	props: {
		revisionNpId: {
			type: [String, Number],
			default: null,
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
	computed: {
		history() {
			return this.historyCache?.[this.revisionNpId] || null
		},
		isHistoryLoading() {
			return Boolean(this.historyLoading?.[this.revisionNpId])
		},
	},
	methods: {
		labelForNpType,
		onOpen() {
			if (typeof this.fetchHistory === "function") {
				this.fetchHistory(this.revisionNpId)
			}
		},
		formatDate(value) {
			if (!value) return ""
			try {
				return new Date(value).toLocaleString("ru-RU")
			} catch (error) {
				return value
			}
		},
		getTryReviewStatus(tryItem) {
			const before = Number(tryItem?.qty_before)
			const revised = Number(tryItem?.qty_revised)
			if (!Number.isFinite(before) || before <= 0 || !Number.isFinite(revised)) {
				return "Не определено"
			}
			return revised >= before ? "Полностью пересмотрен" : "Частично пересмотрен"
		},
		getTryReviewStatusClass(tryItem) {
			const status = this.getTryReviewStatus(tryItem)
			if (status === "Полностью пересмотрен") return "status-full"
			if (status === "Частично пересмотрен") return "status-part"
			return "status-unknown"
		},
		getFirstTryTime(tries = []) {
			if (!Array.isArray(tries) || tries.length === 0) return "Нет данных"
			const first = [...tries].sort((a, b) => (a.try_no || 0) - (b.try_no || 0))[0]
			return first?.created_at ? this.formatDate(first.created_at) : "Нет данных"
		},
		getLastTryTime(tries = []) {
			if (!Array.isArray(tries) || tries.length === 0) return "Нет данных"
			const last = [...tries].sort((a, b) => (a.try_no || 0) - (b.try_no || 0)).pop()
			return last?.created_at ? this.formatDate(last.created_at) : "Нет данных"
		},
	},
}
</script>

<style scoped>
.history-card {
	padding: 12px 14px;
	background: #ffffff;
	border: 1px solid #e5e7ea;
	border-radius: 10px;
	box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
	max-height: 420px;
	overflow-y: auto;
}
.history-head {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 8px;
	margin-bottom: 6px;
}
.history-title {
	font-weight: 700;
	font-size: 13px;
	color: #2d2d2d;
}
.history-subtitle {
	font-weight: 600;
	font-size: 12px;
	color: #5b5f63;
}
.history-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 6px 10px;
	padding: 8px;
	background: #f5f6f7;
	border-radius: 8px;
}
.history-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	font-size: 12px;
	color: #2d2d2d;
}
.history-try {
	margin-top: 8px;
	padding: 8px;
	border: 1px solid #e7e8ea;
	border-radius: 8px;
	background: #fafafa;
}
.history-try-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
}
.history-try-title {
	font-weight: 700;
	font-size: 12px;
	color: #2d2d2d;
	min-width: 40px;
}
.history-status {
	padding: 2px 8px;
	border-radius: 10px;
	font-size: 11px;
	font-weight: 600;
	color: #fff;
	white-space: nowrap;
}
.status-full {
	background: #2e7d32;
}
.status-part {
	background: #f9a825;
}
.status-unknown {
	background: #c62828;
}
.history-try-values {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 2px 10px;
	font-size: 12px;
	color: #2d2d2d;
}
.history-try-line {
	margin-top: 4px;
	font-size: 12px;
	color: #2d2d2d;
}
.history-try-line-title {
	font-weight: 600;
	margin-top: 6px;
}
.history-scrap {
	display: flex;
	align-items: center;
	justify-content: space-between;
	font-size: 12px;
	color: #4b4f53;
	margin-top: 4px;
	padding-top: 4px;
	border-top: 1px dashed #e1e3e6;
}
.history-meta {
	margin-top: 6px;
	display: flex;
	flex-direction: column;
	gap: 4px;
	font-size: 12px;
	color: #5b5f63;
}
.history-comment {
	margin-top: 6px;
	font-size: 12px;
	color: #2d2d2d;
	white-space: pre-wrap;
}
.history-scrap-empty {
	margin-top: 6px;
	font-size: 12px;
	color: #7a7f84;
}
</style>
