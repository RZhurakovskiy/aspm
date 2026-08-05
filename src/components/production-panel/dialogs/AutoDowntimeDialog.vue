<template>
	<BaseDialog :value="value" width="900px" @input="$emit('input', $event)">
		<template #header>
			<span>Определение автоматического простоя</span>
		</template>

		<div v-if="downtimeStartTime" class="auto-downtime-dialog__info">
			<div class="auto-downtime-dialog__info-time">
				<span class="auto-downtime-dialog__info-label">Время начала простоя:</span>
				<span class="auto-downtime-dialog__info-value">{{ formattedStartTime }}</span>
			</div>
			<span class="auto-downtime-dialog__info-hint">Выберите простой</span>
		</div>

		<p v-if="!hasOptions" class="auto-downtime-dialog__empty">Список простоев пуст</p>

		<div v-else class="auto-downtime-dialog__grid">
			<div
				v-for="opt in options"
				:key="opt.key"
				class="auto-downtime-dialog__card"
				:class="{
					'auto-downtime-dialog__card--emergency': isEmergency(opt),
					'auto-downtime-dialog__card--selected': opt.key === selectedKey,
					'auto-downtime-dialog__card--disabled': opt.raw.point_active === 'включен',
				}"
			>
				<div class="auto-downtime-dialog__card-header">
					<span>{{ opt.title }}</span>
					<span v-if="isEmergency(opt)" class="auto-downtime-dialog__chip">
						Аварийный простой
					</span>
				</div>
				<button
					type="button"
					class="pp-button"
					:class="{ 'pp-button--active': opt.key === selectedKey }"
					:disabled="opt.raw.point_active === 'включен'"
					@click="$emit('select-option', opt)"
				>
					{{ opt.key === selectedKey ? "Выбрано" : "Выбрать" }}
				</button>
			</div>
		</div>

		<template #footer>
			<button type="button" class="pp-button pp-button--secondary" @click="$emit('input', false)">
				Закрыть
			</button>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог «Определение автоматического простоя» (перенос
 * `DialogFixAutoDowntime.vue` для нового экрана `ProductionPanel`, пункт 10e плана) — выбор
 * вида простоя для автоматически зафиксированного, но ещё не типизированного интервала.
 * Карточки — чистый CSS grid (стиль как в `DowntimesPanel.vue`), без `v-row`/`v-col`/`v-card`/
 * `v-chip`/`v-btn`. Построен поверх общего `BaseDialog.vue`.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"

export default {
	/**
	 * @vue-component AutoDowntimeDialog
	 * @description Выбор вида простоя для автоматически определённого простоя без типа
	 */
	name: "AutoDowntimeDialog",
	components: { BaseDialog },

	props: {
		/** @type {boolean} Открыт ли диалог (v-model) */
		value: { type: Boolean, default: false },
		/** @type {string|Date|null} Время начала простоя */
		downtimeStartTime: { type: [String, Date], default: null },
		/** @type {Array<{key: string, title: string, raw: Object}>} Каталог видов простоя */
		options: { type: Array, default: () => [] },
		/** @type {string|number|null} Ключ выбранного варианта */
		selectedKey: { type: [String, Number], default: null },
	},

	computed: {
		formattedStartTime() {
			if (!this.downtimeStartTime) return ""
			const d = new Date(this.downtimeStartTime)
			if (Number.isNaN(d.getTime())) return ""
			return d.toLocaleString("ru-RU", {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
			})
		},

		hasOptions() {
			return Array.isArray(this.options) && this.options.length > 0
		},
	},

	methods: {
		isEmergency(opt) {
			return opt.raw?.maitanence_status === "true" || opt.raw?.maitanence_status === true
		},
	},
}
</script>

<style scoped>
.auto-downtime-dialog__info {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 12px;
	padding: 14px 18px;
	margin-bottom: 16px;
	background: linear-gradient(135deg, #f5f7fa 0%, #eef1f5 100%);
	border-radius: 10px;
	border-left: 4px solid #718896;
}

.auto-downtime-dialog__info-time {
	display: flex;
	align-items: baseline;
	gap: 10px;
}

.auto-downtime-dialog__info-label {
	font-size: 0.875rem;
	color: #6b7280;
	font-weight: 500;
}

.auto-downtime-dialog__info-value {
	font-size: 1rem;
	font-weight: 700;
	color: #1f2937;
}

.auto-downtime-dialog__info-hint {
	font-size: 0.9rem;
	color: #4b5563;
	font-weight: 500;
}

.auto-downtime-dialog__empty {
	color: #cc0606;
	font-weight: 700;
}

.auto-downtime-dialog__grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
	gap: 10px;
}

.auto-downtime-dialog__card {
	border: 1px solid #d5dbe5;
	border-radius: 8px;
	padding: 12px;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	gap: 10px;
	min-height: 90px;
}

.auto-downtime-dialog__card--emergency {
	border-color: #c62828;
	box-shadow: 0 0 0 1px rgba(198, 40, 40, 0.35);
}

.auto-downtime-dialog__card--selected {
	border-color: #2d2d2d;
	border-width: 2px;
}

.auto-downtime-dialog__card--disabled {
	opacity: 0.6;
}

.auto-downtime-dialog__card-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	font-weight: 700;
	font-size: 0.9rem;
}

.auto-downtime-dialog__chip {
	background: #c62828;
	color: #fff;
	font-size: 0.7rem;
	font-weight: 700;
	padding: 2px 8px;
	border-radius: 10px;
	white-space: nowrap;
}

.pp-button {
	height: 32px;
	padding: 0 12px;
	border: none;
	border-radius: 4px;
	font-weight: 700;
	font-size: 12px;
	cursor: pointer;
	background: #e0e0e0;
	color: #2d2d2d;
	align-self: flex-end;
}

.pp-button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

.pp-button--active {
	background: #2d2d2d;
	color: #fff;
}

.pp-button--secondary {
	background: #718896;
	color: #fff;
}
</style>
