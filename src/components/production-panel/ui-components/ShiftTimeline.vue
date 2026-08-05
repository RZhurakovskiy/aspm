<template>
	<div class="shift-timeline">
		<div class="timeline-header">
			<div class="title-block">
				<h3 class="timeline-title">Таймлайн линии</h3>
				<!-- <div class="status-badge" :class="currentStatusClass">
					{{ currentStatusLabel }}
				</div> -->
			</div>

			<div class="summary">
				<!-- <div class="summary-item working">
					<span class="summary-label">Работа</span>
					<span class="summary-value">{{ formatDuration(totalWorkMs) }}</span>
				</div> -->
				<div class="summary-item downtime">
					<span class="summary-label">Простои</span>
					<span class="summary-value">{{
						formatDuration(totalDowntimeMs)
					}}</span>
				</div>
				<div class="summary-item count">
					<span class="summary-label">Кол-во простоев</span>
					<span class="summary-value">{{ downtimeCount }}</span>
				</div>
				<div class="summary-item split">
					<span class="summary-label">Кол-во разделенных простоев</span>
					<span class="summary-value">{{ splitDowntimeCount }}</span>
				</div>
				<div class="summary-item longest">
					<span class="summary-label">Макс. простой</span>
					<span class="summary-value">{{
						formatDuration(longestDowntimeMs)
					}}</span>
				</div>
			</div>

			<!-- <div class="legend">
				<div class="legend-item">
					<div class="color-box working"></div>
					<span>Работа</span>
				</div>
				<div class="legend-item">
					<div class="color-box downtime"></div>
					<span>Простой</span>
				</div>
				<div class="legend-item">
					<div class="color-box unknown"></div>
					<span>Нет данных</span>
				</div>
				<div class="legend-item">
					<div class="color-box current-time"></div>
					<span>Текущее время</span>
				</div>
			</div> -->

			<div class="legend legend-downtimes">
				<div
					v-for="item in downtimeTypeLegend"
					:key="item.key"
					class="legend-item"
				>
					<div class="color-box" :style="{ backgroundColor: item.color }"></div>
					<span>{{ item.label }}</span>
				</div>
			</div>
		</div>

		<div class="timeline-container">
			<div class="timeline-scroll-container">
				<div ref="scrollContainer" class="timeline-scroll" @scroll="onScroll">
					<div
						class="timeline-content"
						:style="{ width: `${contentWidthPercent}%` }"
					>
						<div class="time-scale">
							<div
								v-for="marker in timeScale"
								:key="marker.key"
								class="time-tick"
								:class="marker.type"
								:style="{ left: `${marker.left}%` }"
							>
								<div v-if="marker.label" class="time-label">
									{{ marker.label }}
								</div>
							</div>
						</div>

						<div class="timeline-bars-group">
							<div class="timeline-bar" ref="timelineBar">
								<div
									class="progress-overlay"
									:style="{ width: `${currentTimePosition}%` }"
								></div>

								<template v-if="timelineSegments.length">
									<div
										v-for="(segment, segIdx) in timelineSegments"
										:key="segment.key"
										class="timeline-segment"
										:class="[
											segment.type,
											{
												active: segment.isActive,
												clickable: segment.type === 'downtime',
												'segment-last': segIdx === timelineSegments.length - 1,
											},
										]"
										:style="segmentStyle(segment)"
										:title="getSegmentTitle(segment)"
										@click="onSegmentClick(segment)"
									>
										<div class="segment-label" v-if="segment.width > 6">
											{{ segment.label }}
										</div>
									</div>
								</template>
								<div v-else class="timeline-empty">
									Нет данных по статусам линии
								</div>

								<div
									class="current-time-indicator"
									:style="{ left: `${currentTimePosition}%` }"
									v-if="currentTimePosition >= 0 && currentTimePosition <= 100"
								>
									<div class="current-time-label">
										{{
											currentTime.toLocaleTimeString([], {
												hour: "2-digit",
												minute: "2-digit",
											})
										}}
									</div>
								</div>
							</div>

							<div class="timeline-bar timeline-bar-models">
								<template v-if="modelSegments.length">
									<div
										v-for="(segment, segIdx) in modelSegments"
										:key="segment.key"
										class="timeline-segment timeline-segment-model"
										:class="{
											'segment-last': segIdx === modelSegments.length - 1,
										}"
										:style="{
											width: `${segment.width}%`,
											left: `${segment.left}%`,
										}"
										:title="`${segment.model_name} (${segment.article})`"
										@click="onModelSegmentClick(segment)"
									>
										<div
											class="segment-label segment-label-model"
											v-if="segment.width > 5"
										>
											<span class="segment-model-name">{{
												segment.model_name
											}}</span>
											<span class="segment-article">{{ segment.article }}</span>
										</div>
									</div>
								</template>
								<div v-else class="timeline-empty">
									Нет данных по наработке моделей
								</div>
								<div
									class="current-time-indicator"
									:style="{ left: `${currentTimePosition}%` }"
									v-if="currentTimePosition >= 0 && currentTimePosition <= 100"
								></div>
							</div>
						</div>
					</div>
				</div>
			</div>

			<div class="timeline-controls">
				<button
					class="timeline-control-button"
					@click="scrollHours(-1)"
					:title="'Назад на 1 час'"
				>
					◀ 1ч
				</button>
				<button
					class="timeline-control-button"
					@click="scrollHours(1)"
					:title="'Вперёд на 1 час'"
				>
					1ч ▶
				</button>
				<button
					class="timeline-control-button"
					@click="scrollToNow"
					:title="'К текущему времени'"
				>
					Сейчас
				</button>
				<div class="timeline-controls-hint">
					Окно: {{ rangeHours }}ч • Диапазон: {{ totalHours }}ч
				</div>
			</div>

			<div class="timeline-info">
				<div class="info-item">
					<span class="info-label">Период:</span>
					<span>{{ formatDateTime(timelineRangeStart) }} —</span>
					<span>{{ formatDateTime(timelineRangeEnd) }}</span>
				</div>
				<div class="info-item">
					<span class="info-label">Текущий интервал:</span>
					<span>{{ currentIntervalLabel }}</span>
				</div>
				<div class="info-item">
					<span class="info-label">Обновлено:</span>
					<span>{{ formatDateTime(currentTime) }}</span>
				</div>
			</div>
		</div>

		<BaseDialog
			:value="isModelInfoDialogOpen"
			width="420px"
			@input="val => !val && closeModelInfoDialog()"
		>
			<template #header>
				<span>Информация о наработке модели</span>
			</template>

			<div v-if="selectedModelSegment" class="model-details">
				<div class="details-row">
					<span class="details-label">Модель:</span>
					<span class="details-value">{{
						selectedModelSegment.model_name
					}}</span>
				</div>
				<div class="details-row">
					<span class="details-label">Артикул:</span>
					<span class="details-value">{{ selectedModelSegment.article }}</span>
				</div>
				<div class="details-row">
					<span class="details-label">Диапазон наработки:</span>
					<span class="details-value">
						{{ formatDateTime(selectedModelSegment.start) }} —
						{{ formatDateTime(selectedModelSegment.end) }}
					</span>
				</div>
				<div class="details-row">
					<span class="details-label">Продолжительность:</span>
					<span class="details-value">
						{{ formatDuration(selectedModelSegment.durationMs) }}
					</span>
				</div>
			</div>
			<template #footer>
				<button class="dialog-close-button" @click="closeModelInfoDialog">
					Закрыть
				</button>
			</template>
		</BaseDialog>

		<BaseDialog
			:value="isDowntimeDialogOpen"
			width="520px"
			@input="val => !val && closeDowntimeDialog()"
		>
			<template #header>
				<span>Информация о простое</span>
			</template>

			<div v-if="selectedDowntime" class="downtime-details">
				<div class="details-row">
					<span class="details-label">Статус:</span>
					<span class="details-value">
						{{ selectedDowntime.isActive ? "Текущий простой" : "Простой" }}
					</span>
				</div>
				<div class="details-row">
					<span class="details-label">Период:</span>
					<span class="details-value">
						{{ formatDateTime(selectedDowntime.start) }} —
						{{
							selectedDowntime.isActive
								? "по текущее время"
								: formatDateTime(selectedDowntime.end)
						}}
					</span>
				</div>
				<div class="details-row">
					<span class="details-label">Длительность:</span>
					<span class="details-value">
						{{ formatDuration(selectedDowntime.durationMs) }}
					</span>
				</div>
				<div class="downtime-type-row">
					<span class="details-label">Вид простоя:</span>
					<select v-model="selectedTypeDowntime" class="downtime-type-select-native">
						<option :value="null">Выберите вид простоя</option>
						<option v-for="opt in downtimeTypes" :key="opt.value" :value="opt.value">
							{{ opt.title }}
						</option>
					</select>
				</div>
			</div>
			<template #footer>
				<div class="dialog-actions">
					<button
						type="button"
						class="dialog-save-button"
						:disabled="isSaving"
						@click="saveDowntimeType"
					>
						{{ isSaving ? "Сохранение..." : "Сохранить" }}
					</button>
					<button type="button" class="dialog-close-button" @click="closeDowntimeDialog">
						Закрыть
					</button>
				</div>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
/**
 * @fileoverview Таймлайн смены участка (перенос из `operator-work-place-test/ui-components/
 * ShiftTimeline.vue` для нового экрана `ProductionPanel`, пункт 10e плана). Вся расчётная
 * логика (сегменты, скролл, легенда) — без изменений; заменены только Vuetify-элементы
 * (`v-autocomplete`→нативный `select`, `v-btn`→нативная `button`) на чистую вёрстку. Модалки —
 * тот же `BaseDialog`, что и в оригинале (общий хост модалок приложения, с анимацией
 * появления) — здесь его трогать не пришлось.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"
import { BASE_LOCATION } from "@/config/appEnv"

const HOUR_MS = 60 * 60 * 1000

export default {
	/**
	 * @vue-component ShiftTimeline
	 * @description Гантт-таймлайн статуса линии (работа/простой) + вторая полоса наработки
	 *   моделей, с горизонтальным скроллом и диалогами деталей сегмента. Логика расчёта
	 *   сегментов не менялась при переносе — см. `@fileoverview` выше.
	 */
	name: "ShiftTimeline",
	components: {
		BaseDialog,
	},
	props: {
		/** @type {Array<Object>} Интервалы статуса линии (getShiftTimelineData) */
		shiftData: {
			type: Array,
			default: () => [],
		},
		/** @type {Array<Object>} Интервалы наработки моделей (getModelProductionData) */
		modelProductionData: {
			type: Array,
			default: () => [],
		},
		/** @type {Date} Текущее время — правая граница таймлайна и позиция индикатора */
		currentTime: {
			type: Date,
			required: true,
		},
		/** @type {number} Сколько часов видно в окне скролла одновременно */
		rangeHours: {
			type: Number,
			default: 12,
		},
		/** @type {number} Общий диапазон таймлайна в часах (ширина скролла) */
		totalHours: {
			type: Number,
			default: 24,
		},
		/** @type {Function|null} Колбэк сохранения вида простоя по клику на сегмент — вызывает
		 *   `ProductionPanel.onSaveTimelineDowntimeType` */
		onSaveDowntimeType: {
			type: Function,
			default: null,
		},
	},
	data() {
		return {
			isDowntimeDialogOpen: false,
			selectedDowntime: null,
			selectedTypeDowntime: null,
			isSaving: false,
			isPinnedToEnd: true,
			isModelInfoDialogOpen: false,
			selectedModelSegment: null,
		}
	},
	computed: {
		safeRangeHours() {
			const value = Number(this.rangeHours)
			return Number.isFinite(value) && value > 0 ? value : 12
		},
		safeTotalHours() {
			const value = Number(this.totalHours)
			const total = Number.isFinite(value) && value > 0 ? value : 24
			return Math.max(total, this.safeRangeHours)
		},
		contentWidthPercent() {
			return (this.safeTotalHours / this.safeRangeHours) * 100
		},
		downtimeTypeLegend() {
			const location = BASE_LOCATION
			if (location === "Bor") {
				return [
					{ key: "nastroyka", label: "Настройка", color: "#B07F13" },
					{ key: "razvitie", label: "Развитие", color: "#52813D" },
					{ key: "plan", label: "Плановый простой", color: "#9AB98C" },
					{ key: "ppr", label: "ППР линии", color: "#86C3D9" },
					{ key: "model", label: "Переход модель", color: "#8A8A8A" },
					{ key: "version", label: "Переход версия", color: "#7C6E6C" },
					{ key: "avar", label: "Аварийный простой", color: "#D3BC34" },
					{ key: "tool", label: "Ремонт оснастки", color: "#724A01" },
					{ key: "prochee", label: "Прочее", color: "#B5A58F" },
				]
			}
			return [
				{ key: "reglament", label: "(Плановый) Регламентные Перерывы", color: "#9AB98C" },
				{ key: "ppr", label: "(Плановый) ППР", color: "#86C3D9" },
				{ key: "quality_check", label: "(Плановый) Плановые проверки качества", color: "#7BAF6E" },
				{ key: "dev_plan", label: "(Плановый) Развитие", color: "#52813D" },
				{ key: "model", label: "Смена модели/оснастки", color: "#8A8A8A" },
				{ key: "tech", label: "Технический простой", color: "#D3BC34" },
				{ key: "quality", label: "Простой по качеству", color: "#724A01" },
				{ key: "logistics", label: "Простой по логистике", color: "#B07F13" },
				{ key: "production", label: "(Внеплановый) Простои по производственным причинам", color: "#C76B4A" },
				{ key: "prochee", label: "Прочее", color: "#B5A58F" },
			]
		},
		normalizedIntervals() {
			return (this.shiftData || [])
				.map(item => {
					const start = new Date(item.start_interval_time || item.time_start)
					const end = item.end_interval_time || item.time_end
					if (Number.isNaN(start.getTime())) return null
					return {
						id: item.id,
						statusLine: item.status_line || item.statusLine,
						start,
						end: end ? new Date(end) : null,
						diff: item.diff || null,
						type_downtime: item.type_downtime ?? item.typeDowntime ?? null,
					}
				})
				.filter(Boolean)
				.sort((a, b) => a.start - b.start)
		},
		timelineRangeStart() {
			return new Date(
				this.currentTime.getTime() - this.safeTotalHours * HOUR_MS,
			)
		},
		timelineRangeEnd() {
			return new Date(this.currentTime.getTime())
		},
		rangeDurationMs() {
			return this.timelineRangeEnd - this.timelineRangeStart
		},
		timeScale() {
			const stepMinutes = 15
			const stepMs = stepMinutes * 60 * 1000
			const start = new Date(this.timelineRangeStart)
			start.setSeconds(0, 0)
			start.setMinutes(
				Math.floor(start.getMinutes() / stepMinutes) * stepMinutes,
			)

			const markers = []
			for (
				let t = start.getTime();
				t <= this.timelineRangeEnd.getTime();
				t += stepMs
			) {
				const time = new Date(t)
				const left =
					((t - this.timelineRangeStart.getTime()) / this.rangeDurationMs) * 100
				const isHour = time.getMinutes() === 0
				markers.push({
					key: time.toISOString(),
					left,
					type: isHour ? "major" : "minor",
					label: isHour ? this.formatTime(time) : "",
				})
			}
			return markers
		},
		currentTimePosition() {
			const elapsed = this.currentTime - this.timelineRangeStart
			return Math.min(100, Math.max(0, (elapsed / this.rangeDurationMs) * 100))
		},
		timelineSegments() {
			const rangeStart = this.timelineRangeStart
			const rangeEnd = this.timelineRangeEnd
			const now = this.currentTime
			const segments = []
			const pushSegment = (start, end, type, source) => {
				const clampedStart = start < rangeStart ? rangeStart : start
				const clampedEnd = end > rangeEnd ? rangeEnd : end
				if (clampedEnd <= clampedStart) return

				const left = ((clampedStart - rangeStart) / this.rangeDurationMs) * 100
				const width = ((clampedEnd - clampedStart) / this.rangeDurationMs) * 100
				if (width <= 0) return

				const isActive = now >= clampedStart && now <= clampedEnd
				const durationMs = clampedEnd - clampedStart
				const label =
					type === "working"
						? `Работа • ${this.formatDuration(durationMs)}`
						: type === "downtime"
						? `Простой • ${this.formatDuration(durationMs)}`
						: "Нет данных"
				const stableKeyBase =
					source?.id != null
						? `interval-${source.id}`
						: `${clampedStart.toISOString()}-${clampedEnd.toISOString()}`

				segments.push({
					key: `${type}-${stableKeyBase}`,
					id: source?.id || null,
					statusLine: source?.statusLine || null,
					start: clampedStart,
					end: clampedEnd,
					type,
					left,
					width,
					isActive,
					durationMs,
					label,
					diff: source?.diff || null,
					type_downtime: source?.type_downtime ?? source?.typeDowntime ?? null,
				})
			}

			if (!this.normalizedIntervals.length) {
				pushSegment(rangeStart, rangeEnd, "working")
				return segments
			}

			const visibleIntervals = this.normalizedIntervals.filter(interval => {
				const intervalEnd = interval.end || now
				return intervalEnd > rangeStart && interval.start < rangeEnd
			})

			let cursor = rangeStart
			for (const interval of visibleIntervals) {
				const intervalEnd = interval.end || now
				const start = interval.start < rangeStart ? rangeStart : interval.start
				const end = intervalEnd > rangeEnd ? rangeEnd : intervalEnd

				if (start > cursor) {
					pushSegment(cursor, start, "working")
				}

				pushSegment(start, end, "downtime", interval)

				cursor = end > cursor ? end : cursor
				if (cursor >= rangeEnd) break
			}

			if (cursor < rangeEnd) {
				pushSegment(cursor, rangeEnd, "working")
			}

			return segments
		},
		normalizedModelIntervals() {
			return (this.modelProductionData || [])
				.map(item => {
					const start = new Date(item.time_start)
					const end = item.time_end ? new Date(item.time_end) : null
					if (Number.isNaN(start.getTime())) return null
					return {
						id: item.id,
						model_name: item.model_name || "",
						article: item.article || "",
						start,
						end,
					}
				})
				.filter(Boolean)
				.sort((a, b) => a.start - b.start)
		},
		modelSegments() {
			if (!this.normalizedModelIntervals.length) return []

			const rangeStart = this.timelineRangeStart
			const rangeEnd = this.timelineRangeEnd
			const segments = []

			for (let i = 0; i < this.normalizedModelIntervals.length; i++) {
				const interval = this.normalizedModelIntervals[i]
				const intervalEnd = interval.end || this.currentTime
				if (intervalEnd <= rangeStart || interval.start >= rangeEnd) continue

				const clampedStart =
					interval.start < rangeStart ? rangeStart : interval.start
				const clampedEnd = intervalEnd > rangeEnd ? rangeEnd : intervalEnd
				if (clampedEnd <= clampedStart) continue

				const left = ((clampedStart - rangeStart) / this.rangeDurationMs) * 100
				const width = ((clampedEnd - clampedStart) / this.rangeDurationMs) * 100
				if (width <= 0) continue

				const durationMs = clampedEnd - clampedStart

				segments.push({
					key: `model-${interval.id}-${clampedStart.getTime()}`,
					id: interval.id,
					model_name: interval.model_name,
					article: interval.article,
					start: clampedStart,
					end: clampedEnd,
					left,
					width,
					durationMs,
				})
			}
			return segments
		},
		totalWorkMs() {
			return this.timelineSegments
				.filter(segment => segment.type === "working")
				.reduce((sum, segment) => sum + segment.durationMs, 0)
		},
		totalDowntimeMs() {
			return this.timelineSegments
				.filter(segment => segment.type === "downtime")
				.reduce((sum, segment) => sum + segment.durationMs, 0)
		},
		downtimeCount() {
			return this.timelineSegments.filter(
				segment => segment.type === "downtime",
			).length
		},
		splitDowntimeCount() {
			const downtimes = [...(this.normalizedIntervals || [])]

			if (downtimes.length < 2) return 0

			let count = 0

			for (let i = 0; i < downtimes.length; i++) {
				for (let j = i + 1; j < downtimes.length; j++) {
					const startA = downtimes[i].start
					const endA = downtimes[i].end || this.currentTime
					const startB = downtimes[j].start
					const endB = downtimes[j].end || this.currentTime

					const tStartA = startA ? startA.getTime() : null
					const tEndA = endA ? endA.getTime() : null
					const tStartB = startB ? startB.getTime() : null
					const tEndB = endB ? endB.getTime() : null

					if (
						tStartA == null ||
						!Number.isFinite(tStartA) ||
						tEndA == null ||
						!Number.isFinite(tEndA) ||
						tStartB == null ||
						!Number.isFinite(tStartB) ||
						tEndB == null ||
						!Number.isFinite(tEndB)
					) {
						continue
					}

					let gapMs = null

					if (tEndA <= tStartB) {
						gapMs = tStartB - tEndA
					} else if (tEndB <= tStartA) {
						gapMs = tStartA - tEndB
					}

					if (gapMs != null && gapMs >= 0 && gapMs <= 60000) {
						count++
					}
				}
			}

			return count
		},
		longestDowntimeMs() {
			const values = this.timelineSegments
				.filter(segment => segment.type === "downtime")
				.map(segment => segment.durationMs)
			return values.length ? Math.max(...values) : 0
		},
		currentStatusInterval() {
			const now = this.currentTime
			return (
				[...this.normalizedIntervals].reverse().find(interval => {
					const intervalEnd = interval.end || now
					return interval.start <= now && intervalEnd >= now
				}) || null
			)
		},
		currentStatusLabel() {
			if (!this.currentStatusInterval) return "Линия работает"
			return "Линия остановлена"
		},
		currentStatusClass() {
			if (!this.currentStatusInterval) return "ok"
			return "nok"
		},
		currentIntervalLabel() {
			if (!this.currentStatusInterval) return "Работа"
			const intervalEnd = this.currentStatusInterval.end
			return `${this.formatTime(this.currentStatusInterval.start)} — ${
				intervalEnd ? this.formatTime(intervalEnd) : "по текущее время"
			}`
		},
		downtimeTypes() {
			return DOWNTIME_TYPES || []
		},
	},
	watch: {
		currentTime() {
			if (!this.isPinnedToEnd) return
			this.$nextTick(() => this.scrollToNow())
		},
		currentStatusLabel: {
			handler(newVal, oldVal) {
				if (oldVal != null && oldVal !== newVal) {
					this.$emit("status-change", newVal)
				}
			},
			immediate: false,
		},
	},
	mounted() {
		this.$nextTick(() => this.scrollToNow())
	},
	methods: {
		segmentStyle(segment) {
			const base = {
				width: `${segment.width}%`,
				left: `${segment.left}%`,
			}
			if (segment.type !== "downtime") {
				return base
			}
			const color = this.getDowntimeColor(segment.type_downtime)
			if (!color) {
				return base
			}
			return {
				...base,
				background: color,
			}
		},
		getDowntimeColor(type) {
			if (!type) {
				return null
			}
			const value = String(type).trim().toLowerCase()
			if (value === "настройка") return "#B07F13"
			if (value === "развитие") return "#52813D"
			if (value === "плановый простой") return "#9AB98C"
			if (value === "ппр линии" || value === "ппр линия") return "#86C3D9"
			if (value === "переход модель" || value === "переходы модель")
				return "#8A8A8A"
			if (value === "переход версия" || value === "переходы версия")
				return "#7C6E6C"
			if (value === "аварийный простой") return "#D3BC34"
			if (value === "ремонт оснастки") return "#724A01"
			if (value === "прочее") return "#B5A58F"
			return null
		},
		formatTime(date) {
			return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
		},
		formatDateTime(date) {
			return date.toLocaleString([], {
				day: "2-digit",
				month: "2-digit",
				hour: "2-digit",
				minute: "2-digit",
			})
		},
		formatDuration(durationMs) {
			if (!durationMs || durationMs <= 0) return "0 мин"
			const totalMinutes = Math.round(durationMs / 60000)
			const hours = Math.floor(totalMinutes / 60)
			const minutes = totalMinutes % 60
			if (hours > 0) return `${hours} ч ${minutes} мин`
			return `${minutes} мин`
		},
		getSegmentTitle(segment) {
			const startTime = this.formatTime(segment.start)
			const endTime = this.formatTime(segment.end)
			if (segment.type === "working") {
				return `Работа: ${startTime} — ${endTime}`
			}
			if (segment.type === "downtime") {
				return `Простой: ${startTime} — ${endTime}`
			}
			return `Нет данных: ${startTime} — ${endTime}`
		},
		onSegmentClick(segment) {
			if (segment.type !== "downtime") return
			this.selectedDowntime = segment
			this.selectedTypeDowntime = segment.type_downtime ?? null
			this.isDowntimeDialogOpen = true
		},
		onModelSegmentClick(segment) {
			this.selectedModelSegment = segment
			this.isModelInfoDialogOpen = true
		},
		closeModelInfoDialog() {
			this.isModelInfoDialogOpen = false
			this.selectedModelSegment = null
		},
		closeDowntimeDialog() {
			this.isDowntimeDialogOpen = false
			this.selectedDowntime = null
			this.selectedTypeDowntime = null
		},
		async saveDowntimeType() {
			if (!this.selectedDowntime) return
			const handler = this.onSaveDowntimeType || (() => {})
			this.isSaving = true
			try {
				await handler({
					segment: this.selectedDowntime,
					type_downtime: this.normalizeTypeDowntime(this.selectedTypeDowntime),
				})
				this.closeDowntimeDialog()
			} finally {
				this.isSaving = false
			}
		},
		normalizeTypeDowntime(value) {
			if (value == null) return null
			const s = String(value).trim()
			if (s === "" || s === "-" || s === "—") return null
			return value
		},
		onScroll() {
			const el = this.$refs.scrollContainer
			if (!el) return
			const thresholdPx = 24
			const maxLeft = el.scrollWidth - el.clientWidth
			this.isPinnedToEnd = maxLeft - el.scrollLeft <= thresholdPx
		},
		scrollHours(hours) {
			const el = this.$refs.scrollContainer
			if (!el) return
			const perHourPx = el.clientWidth / this.safeRangeHours
			el.scrollBy({
				left: hours * perHourPx,
				behavior: "smooth",
			})
		},
		scrollToNow() {
			const el = this.$refs.scrollContainer
			if (!el) return
			el.scrollTo({
				left: el.scrollWidth,
				behavior: "smooth",
			})
		},
	},
}
</script>

<style scoped>
.shift-timeline {
	background-color: #f9f9f9;
	border-radius: 12px;
	padding: 20px;
	margin-bottom: 24px;
	font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
}

.timeline-header {
	display: flex;
	flex-direction: column;
	gap: 18px;
	margin-bottom: 20px;
}

.title-block {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 12px;
}

.timeline-title {
	font-size: 1.3rem;
	font-weight: 600;
	color: #2c3e50;
	margin: 0;
	line-height: 1.3;
}

.status-badge {
	padding: 6px 14px;
	border-radius: 999px;
	font-size: 0.85rem;
	font-weight: 600;
	letter-spacing: 0.2px;
	color: #fff;
}

.status-badge.ok {
	background: #2e7d32;
}

.status-badge.nok {
	background: #c62828;
}

.status-badge.unknown {
	background: #616161;
}

.summary {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
}

.summary-item {
	display: flex;
	flex-direction: column;
	gap: 4px;
	background: #fff;
	border-radius: 10px;
	padding: 8px 12px;
	min-width: 140px;
	border: 1px solid #e0e4ea;
}

.summary-item.working {
	border-color: rgba(96, 135, 93, 0.4);
}

.summary-item.downtime {
	border-color: rgba(198, 40, 40, 0.4);
}

.summary-item.count {
	border-color: rgba(72, 84, 146, 0.4);
}

.summary-item.split {
	border-color: rgba(156, 39, 176, 0.4);
}

.summary-item.longest {
	border-color: rgba(255, 193, 7, 0.4);
}

.summary-label {
	font-size: 0.75rem;
	color: #6b7280;
	text-transform: uppercase;
	letter-spacing: 0.4px;
}

.summary-value {
	font-size: 1rem;
	font-weight: 600;
	color: #1f2937;
}

.legend {
	display: flex;
	gap: 16px;
	flex-wrap: wrap;
	align-items: center;
}

.legend-downtimes {
	margin-top: 6px;
	flex-wrap: wrap;
}

.legend-item {
	display: flex;
	align-items: center;
	gap: 6px;
	font-size: 0.85rem;
	color: #555;
}

.color-box {
	width: 16px;
	height: 16px;
	border-radius: 3px;
	flex-shrink: 0;
}

.color-box.working {
	background-color: #5d8a5b;
}

.color-box.downtime {
	background-color: #cf3d3d;
}

.color-box.unknown {
	background-color: #b6b6b6;
}

.color-box.current-time {
	background-color: #fdde62;
}

.timeline-container {
	position: relative;
}

.timeline-scroll {
	overflow-x: auto;
	white-space: nowrap;
	margin-bottom: 12px;
	position: relative;
	z-index: 1;
	scrollbar-gutter: stable;
}

.timeline-content {
	display: inline-block;
}

.time-scale {
	position: relative;
	height: 40px;
	margin-bottom: 16px;
	background-color: #eef1f4;
	border-radius: 8px;
	overflow: hidden;
	z-index: 2;
}

.time-tick {
	position: absolute;
	bottom: 0;
	transform: translateX(-50%);
	width: 0;
	height: 100%;
}

.time-tick::after {
	content: "";
	position: absolute;
	bottom: 0;
	left: 50%;
	transform: translateX(-50%);
	width: 2px;
	height: 8px;
	background: rgba(107, 114, 128, 0.45);
	border-radius: 2px;
}

.time-tick.minor {
	opacity: 0.75;
}

.time-tick.minor::after {
	height: 8px;
}

.time-tick.major {
	opacity: 1;
}

.time-tick.major::after {
	height: 14px;
	background: rgba(31, 41, 55, 0.65);
}

.time-label {
	position: absolute;
	top: 4px;
	left: 50%;
	transform: translateX(-50%);
	font-size: 0.74rem;
	color: #374151;
	font-weight: 700;
	white-space: nowrap;
	padding: 0 4px;
	background: rgba(238, 241, 244, 0.9);
	border-radius: 6px;
}

.timeline-scroll-container {
	position: relative;
}

.timeline-bar {
	position: relative;
	height: 56px;
	width: 100%;
	background-color: #e6e9ee;
	border-radius: 10px;
	overflow: hidden;
}

.timeline-bars-group {
	display: flex;
	flex-direction: column;
	gap: 0;
	border-radius: 10px;
	overflow: hidden;
}

.timeline-bars-group .timeline-bar {
	border-radius: 0;
	box-shadow: none;
}

.timeline-bars-group .timeline-bar:first-child {
	border-radius: 10px 10px 0 0;
}

.timeline-bars-group .timeline-bar-models {
	border-radius: 0 0 10px 10px;
	margin-top: 0;
}

.timeline-segment-model {
	cursor: pointer;
	background: linear-gradient(135deg, #5a7a8a 0%, #6b8e9e 100%);
	border-right: 1px solid rgba(0, 0, 0, 0.2);
}

.timeline-segment-model.segment-last {
	border-right: none;
}

.timeline-segment-model:hover {
	filter: brightness(1.08);
}

.segment-label-model {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 2px;
	line-height: 1.2;
}

.segment-model-name {
	font-weight: 700;
	font-size: 0.7rem;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	max-width: 100%;
}

.segment-article {
	font-size: 0.65rem;
	opacity: 0.95;
}

.model-details {
	display: flex;
	flex-direction: column;
	gap: 12px;
	font-size: 0.95rem;
	color: #1f2937;
}

.progress-overlay {
	position: absolute;
	top: 0;
	left: 0;
	height: 100%;
	background: linear-gradient(
		90deg,
		rgba(255, 255, 255, 0.1) 0%,
		rgba(255, 255, 255, 0.35) 100%
	);
	pointer-events: none;
	z-index: 0;
	transition: width 0.6s ease;
}

.timeline-segment {
	position: absolute;
	top: 0;
	height: 100%;
	z-index: 1;
	opacity: 1;
	border-radius: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	overflow: hidden;
	border-right: 1px solid rgba(0, 0, 0, 0.2);
}

.timeline-segment.segment-last {
	border-right: none;
}

.timeline-segment.clickable {
	cursor: pointer;
}

.timeline-segment:hover {
	filter: brightness(1.05);
}

.timeline-segment.working {
	background: linear-gradient(135deg, #5d8a5b 0%, #7aa874 100%);
}

.timeline-segment.downtime {
	background: linear-gradient(135deg, #cf3d3d 0%, #ef5350 100%);
	z-index: 2;
}

.timeline-segment.unknown {
	background: linear-gradient(135deg, #a8adb6 0%, #c4c7ce 100%);
}

.timeline-segment.active {
	outline: 2px solid rgba(255, 255, 255, 0.8);
}

.segment-label {
	color: white;
	font-size: 0.72rem;
	font-weight: 600;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	padding: 0 6px;
}

.timeline-empty {
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #6b7280;
	font-size: 0.9rem;
	font-weight: 500;
	background: repeating-linear-gradient(
		45deg,
		transparent,
		transparent 6px,
		rgba(255, 255, 255, 0.2) 6px,
		rgba(255, 255, 255, 0.2) 12px
	);
	z-index: 1;
}

.current-time-indicator {
	position: absolute;
	top: 0;
	width: 2px;
	height: 100%;
	background-color: #fdde62;
	transform: translateX(-50%);
	z-index: 10;
	animation: pulse 2s infinite;
}

.current-time-label {
	position: absolute;
	top: -30px;
	left: 50%;
	transform: translateX(-50%);
	background: #fdde62;
	color: #333;
	font-size: 0.75rem;
	font-weight: 600;
	padding: 3px 8px;
	border-radius: 20px;
	white-space: nowrap;
}

.current-time-indicator::after {
	content: "";
	position: absolute;
	bottom: -6px;
	left: 50%;
	transform: translateX(-50%);
	width: 0;
	height: 0;
	border-left: 5px solid transparent;
	border-right: 5px solid transparent;
	border-top: 6px solid #fdde62;
}

@keyframes pulse {
	0%,
	100% {
		opacity: 0.7;
	}
	50% {
		opacity: 1;
	}
}

.timeline-info {
	display: flex;
	flex-wrap: wrap;
	gap: 14px 24px;
	font-size: 0.9rem;
	color: #374151;
	background: #f1f4f8;
	padding: 12px 16px;
	border-radius: 8px;
}

.timeline-controls {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
	margin-bottom: 12px;
}

.timeline-control-button {
	border: 1px solid #d5dbe5;
	background: #2d2d2d;
	color: #f0f0f0;
	border-radius: 8px;
	padding: 6px 10px;
	font-size: 0.9rem;
	font-weight: 600;
	cursor: pointer;
	transition: background 0.15s ease, border-color 0.15s ease,
		transform 0.05s ease;
}

.timeline-control-button:hover {
	background: #232323;
	border-color: #c7cfdb;
}

.timeline-control-button:active {
	transform: translateY(1px);
}

.timeline-control-button.primary {
	background: #2d2d2d;
	border-color: #2d2d2d;
	color: #fff;
}

.timeline-control-button.primary:hover {
	background: #1f1f1f;
	border-color: #1f1f1f;
}

.timeline-controls-hint {
	color: #6b7280;
	font-size: 0.85rem;
	font-weight: 600;
}

.info-item {
	display: flex;
	gap: 8px;
	align-items: center;
}

.info-label {
	font-weight: 600;
	color: #1f2937;
}

.downtime-details {
	display: flex;
	flex-direction: column;
	gap: 12px;
	font-size: 0.95rem;
	color: #1f2937;
}

.details-row {
	display: flex;
	justify-content: space-between;
	gap: 12px;
	border-bottom: 1px solid #e5e7eb;
	padding-bottom: 8px;
}

.details-row:last-child {
	border-bottom: none;
	padding-bottom: 0;
}

.details-label {
	font-weight: 600;
	color: #374151;
}

.details-value {
	text-align: right;
	color: #111827;
}

.dialog-actions {
	display: flex;
	justify-content: flex-end;
	align-items: center;
	gap: 12px;
	padding: 4px 0;
}

.downtime-type-row {
	display: flex;
	flex-direction: column;
	gap: 8px;
	margin-top: 16px;
	padding-top: 12px;
	border-top: 1px solid #e5e7eb;
}

.downtime-type-row .details-label {
	font-weight: 600;
	color: #374151;
	font-size: 0.9rem;
}

.downtime-type-select-native {
	flex: 1;
	min-width: 0;
	padding: 8px 10px;
	border: 1px solid #d5dbe5;
	border-radius: 6px;
	font-family: inherit;
	font-size: 0.9rem;
	background: #ffffff;
}

.dialog-save-button {
	background-color: #718896;
	color: white;
	border: none;
	border-radius: 6px;
	padding: 8px 16px;
	font-size: 0.9rem;
	font-weight: 600;
	cursor: pointer;
}

.dialog-save-button:disabled {
	opacity: 0.6;
	cursor: not-allowed;
}

.dialog-save-button:hover:not(:disabled) {
	background-color: #5a6d7a;
}

.dialog-close-button {
	background: #2d2d2d;
	color: #fff;
	border: none;
	border-radius: 6px;
	padding: 8px 16px;
	cursor: pointer;
	font-size: 0.9rem;
	transition: background 0.2s ease;
}

.dialog-close-button:hover {
	background: #1f1f1f;
}

@media (max-width: 768px) {
	.shift-timeline {
		padding: 16px;
	}

	.title-block {
		flex-direction: column;
		align-items: flex-start;
	}

	.legend {
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}

	.summary-item {
		min-width: 120px;
	}

	.timeline-info {
		flex-direction: column;
		gap: 10px;
		padding: 12px;
	}

	.details-row {
		flex-direction: column;
		align-items: flex-start;
	}

	.details-value {
		text-align: left;
	}

	.downtime-type-row {
		margin-top: 12px;
		padding-top: 10px;
	}

	.dialog-actions {
		flex-wrap: wrap;
	}
}
</style>


