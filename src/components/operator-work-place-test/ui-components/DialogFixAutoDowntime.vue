<template>
	<BaseDialog v-model="dialogVisible" :width="900" :max-width="900">
		<template #header>
			<div
				class="auto-downtime-dialog__header text-subtitle-2 font-weight-bold white--text"
				:style="{ backgroundColor: accentBackgroundColor }"
			>
				Определение автоматического простоя
			</div>
		</template>

		<template #default>
			<div class="pa-4">
				<div
					v-if="downtimeStartTime"
					class="auto-downtime-dialog__info"
					:style="
						accentBackgroundColor
							? { borderLeftColor: accentBackgroundColor }
							: undefined
					"
				>
					<div class="auto-downtime-dialog__info-time">
						<span class="auto-downtime-dialog__info-label"
							>Время начала простоя:</span
						>
						<span class="auto-downtime-dialog__info-value">{{
							formattedStartTime
						}}</span>
					</div>
					<div class="auto-downtime-dialog__info-hint">
						<v-icon small class="auto-downtime-dialog__info-icon"
							>mdi-information-outline</v-icon
						>
						<span>Выберите простой</span>
					</div>
				</div>

				<PageMessage
					v-if="!hasOptions"
					message="Список простоев пуст"
					class="red--text font-weight-bold"
				/>

				<v-row v-else dense>
					<v-col v-for="opt in options" :key="opt.key" cols="12" sm="6" md="4">
						<v-card
							outlined
							class="auto-downtime-dialog__card"
							:class="{
								'auto-downtime-dialog__card--emergency':
									opt.raw.maitanence_status === 'true' ||
									opt.raw.maitanence_status === true,
							}"
							:style="
								opt.key === selectedKey
									? { borderColor: accentBackgroundColor, borderWidth: '2px' }
									: undefined
							"
							:disabled="opt.raw.point_active === 'включен'"
						>
							<v-card-title
								class="text-subtitle-2 font-weight-bold d-flex align-center justify-space-between"
							>
								<span>{{ opt.title }}</span>
								<v-chip
									v-if="
										opt.raw.maitanence_status === 'true' ||
										opt.raw.maitanence_status === true
									"
									small
									color="red darken-1"
									class="white--text font-weight-bold auto-downtime-dialog__chip-emergency"
								>
									Аварийный простой
								</v-chip>
							</v-card-title>
							<v-card-actions class="pt-0">
								<v-spacer></v-spacer>
								<v-btn
									small
									:color="
										opt.key === selectedKey
											? accentBackgroundColor
											: 'grey darken-1'
									"
									class="white--text"
									@click="selectOption(opt)"
								>
									{{ opt.key === selectedKey ? "Выбрано" : "Выбрать" }}
								</v-btn>
							</v-card-actions>
						</v-card>
					</v-col>
				</v-row>
			</div>
		</template>

		<template #footer>
			<div class="d-flex justify-end pa-2">
				<v-btn text color="red" @click="closeDialog">Закрыть</v-btn>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import PageMessage from "@/components/general-ui/PageMessage.vue"

export default {
	props: {
		value: Boolean,
		accentBackgroundColor: String,
		downtimeStartTime: {
			type: [String, Date],
			default: null,
		},
		options: {
			type: Array,
			default: () => [],
		},
		selectedKey: {
			type: [String, Number],
			default: null,
		},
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
		dialogVisible: {
			get() {
				return this.value
			},
			set(newVal) {
				this.$emit("input", newVal)
			},
		},
		hasOptions() {
			return Array.isArray(this.options) && this.options.length > 0
		},
	},
	methods: {
		closeDialog() {
			this.dialogVisible = false
		},
		selectOption(option) {
			this.$emit("selectOption", option)
		},
	},
	components: {
		BaseDialog,
		PageMessage,
	},
}
</script>

<style scoped>
.auto-downtime-dialog__header {
	padding: 12px 16px;
	border-radius: 6px;
}

.auto-downtime-dialog__card {
	min-height: 90px;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.auto-downtime-dialog__card--emergency {
	border-color: #c62828 !important;
	box-shadow: 0 0 0 1px rgba(198, 40, 40, 0.35);
}

.auto-downtime-dialog__chip-emergency {
	text-transform: none;
	letter-spacing: 0.02em;
}

.auto-downtime-dialog__info {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 12px;
	padding: 14px 18px;
	margin-bottom: 20px;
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
	letter-spacing: 0.3px;
}

.auto-downtime-dialog__info-hint {
	display: flex;
	align-items: center;
	gap: 6px;
	font-size: 0.9rem;
	color: #4b5563;
	font-weight: 500;
}

.auto-downtime-dialog__info-icon {
	color: #6b7280;
	opacity: 0.9;
}
</style>
