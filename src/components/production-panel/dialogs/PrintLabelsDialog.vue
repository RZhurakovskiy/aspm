<template>
	<BaseDialog :value="value" width="720px" @input="$emit('input', $event)">
		<template #header>
			<span>Печать бирок</span>
		</template>

		<div v-if="labels.length === 0" class="print-labels-dialog__empty">
			Нет модели в наработке с этим типом тары
		</div>

		<div v-else class="print-labels-sheet">
			<div class="print-labels-sheet__meta">
				Бирок: {{ labels.length }}
			</div>
			<div class="print-labels-sheet__grid">
				<div
					v-for="label in labels"
					:key="label.key"
					class="print-labels-card"
				>
					<div class="print-labels-card__model">{{ label.model }}</div>
					<div v-if="label.article" class="print-labels-card__barcode">
						<VueBarcode
							:value="label.article"
							format="CODE39"
							:width="1.4"
							:height="56"
							fontSize="14"
						>
							Не удалось отрисовать
						</VueBarcode>
					</div>
					<div v-else class="print-labels-card__empty">Нет артикула</div>
					<div class="print-labels-card__index">
						Бирка {{ label.index }} из {{ label.total }}
					</div>
				</div>
			</div>
		</div>

		<template #footer>
			<button
				type="button"
				class="pp-button pp-button--secondary"
				@click="$emit('input', false)"
			>
				ЗАКРЫТЬ
			</button>
			<button
				type="button"
				class="pp-button pp-button--primary"
				:disabled="labels.length === 0"
				@click="printLabels"
			>
				ПЕЧАТЬ
			</button>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * Макет печати бирок по модели в наработке: стандартная тара — 1 штрихкод,
 * нестандартная — количество, указанное в карточке модели/артикула.
 */
import VueBarcode from "vue-barcode"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { buildTareLabels } from "@/general-functions/tareLabelCount"

export default {
	name: "PrintLabelsDialog",
	components: { BaseDialog, VueBarcode },

	props: {
		value: { type: Boolean, default: false },
		models: { type: Array, default: () => [] },
	},

	computed: {
		labels() {
			return buildTareLabels(this.models)
		},
	},

	methods: {
		printLabels() {
			window.print()
		},
	},
}
</script>

<style scoped>
.print-labels-dialog__empty {
	margin: 0;
	color: #718896;
	font-size: 14px;
}

.print-labels-sheet__meta {
	margin-bottom: 12px;
	color: #718896;
	font-size: 12px;
	font-weight: 700;
	letter-spacing: 0.04em;
	text-transform: uppercase;
}

.print-labels-sheet__grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	gap: 12px;
}

.print-labels-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
	padding: 12px;
	border: 1px solid #dfe6f1;
	border-radius: 8px;
	background: #ffffff;
}

.print-labels-card__model {
	color: #2d2d2d;
	font-size: 13px;
	font-weight: 700;
	text-align: center;
}

.print-labels-card__barcode {
	display: flex;
	justify-content: center;
	width: 100%;
	overflow-x: auto;
}

.print-labels-card__barcode ::v-deep svg {
	max-width: 100%;
}

.print-labels-card__empty,
.print-labels-card__index {
	color: #718896;
	font-size: 12px;
}

.pp-button {
	height: 36px;
	padding: 0 16px;
	border: none;
	border-radius: 4px;
	font-weight: 700;
	font-size: 12px;
	cursor: pointer;
	color: #ffffff;
}

.pp-button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

.pp-button--secondary {
	background: #718896;
}

.pp-button--primary {
	background: #2d2d2d;
}
</style>

<style>
@media print {
	body * {
		visibility: hidden !important;
	}

	.print-labels-sheet,
	.print-labels-sheet * {
		visibility: visible !important;
	}

	.print-labels-sheet {
		position: absolute;
		inset: 0;
		background: #ffffff;
	}

	.print-labels-dialog__actions,
	.modal-header,
	.modal-footer,
	.close-section {
		display: none !important;
	}
}
</style>
