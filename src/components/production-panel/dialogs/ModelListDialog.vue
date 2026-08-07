<template>
	<BaseDialog :value="value" width="800px" @input="$emit('input', $event)">
		<template #header>
			<span>Список запланированных моделей</span>
		</template>

		<p v-if="models.length === 0" class="model-list-dialog__empty">
			Запланированные модели отсутствуют
		</p>

		<table v-else class="model-list-dialog__table">
			<thead>
				<tr>
					<th>Модель</th>
					<th>Артикул</th>
					<th>Статус</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="item in models" :key="item.id">
					<td>
						{{ item.data_model?.model }}
						<span
							v-if="item.data_model?.related_model_id_point != null"
							class="model-list-dialog__related"
						>
							({{ item.data_model.related_model_id_point }})
						</span>
					</td>
					<td>{{ item.data_model?.article }}</td>
					<td>
						<span
							class="model-list-dialog__status"
							:style="{ backgroundColor: statusColor(item.status) }"
						>
							{{ statusLabel(item.status) }}
						</span>
					</td>
				</tr>
			</tbody>
		</table>

		<template #footer>
			<button type="button" class="pp-button pp-button--secondary" @click="$emit('input', false)">
				ЗАКРЫТЬ
			</button>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог «Информация о наработке» (перенос `Dialog-model-list.vue`) — список
 * запланированных/наработанных моделей участка с их статусом. Обнаружен пропущенным при
 * ручной регрессии (пункт 15) — старые экраны имели кнопку «ИНФОРМАЦИЯ О НАРАБОТКЕ», которая
 * не была перенесена вместе с остальной навигацией. Построен поверх общего `BaseDialog.vue`.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"

const STATUS_LABELS = {
	closed: "закрыто",
	В_работе: "В работе",
}

const STATUS_COLORS = {
	closed: "#d2d2d2",
	В_работе: "#43a047",
}

const DEFAULT_STATUS_LABEL = "Запланированно"
const DEFAULT_STATUS_COLOR = "#ffa726"

export default {
	/**
	 * @vue-component ModelListDialog
	 * @description Таблица моделей участка (план/наработка/закрыто) с артикулом и статусом
	 */
	name: "ModelListDialog",
	components: { BaseDialog },

	props: {
		/** @type {boolean} Открыт ли диалог (v-model) */
		value: { type: Boolean, default: false },
		/** @type {Array<Object>} Список моделей (getAllModelListData) */
		models: { type: Array, default: () => [] },
	},

	methods: {
		statusLabel(status) {
			return STATUS_LABELS[status] ?? DEFAULT_STATUS_LABEL
		},
		statusColor(status) {
			return STATUS_COLORS[status] ?? DEFAULT_STATUS_COLOR
		},
	},
}
</script>

<style scoped>
.model-list-dialog__empty {
	color: #718896;
	font-size: 13px;
	text-align: center;
}

.model-list-dialog__table {
	width: 100%;
	border-collapse: collapse;
	font-size: 13px;
}

.model-list-dialog__table th,
.model-list-dialog__table td {
	padding: 8px;
	border-bottom: 1px solid #e0e0e0;
	text-align: left;
}

.model-list-dialog__related {
	color: #2e7d32;
	font-weight: 700;
}

.model-list-dialog__status {
	display: inline-block;
	padding: 2px 10px;
	border-radius: 10px;
	color: #ffffff;
	font-size: 11px;
	font-weight: 700;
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

.pp-button--secondary {
	background: #718896;
}
</style>
