<template>
	<BaseDialog
		:value="value"
		width="720px"
		@input="$emit('input', $event)"
	>
		<template #header>
			<span>Завершённые модели</span>
		</template>

		<p v-if="rows.length === 0" class="completed-models-dialog__empty">
			Завершённые наработки отсутствуют
		</p>

		<table v-else class="completed-models-dialog__table">
			<thead>
				<tr>
					<th>Модель</th>
					<th>Партномер</th>
					<th>Кол-во вход</th>
					<th>Кол-во выход</th>
					<th></th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="row in rows" :key="row.article_id">
					<td>{{ row.data_model?.model }}</td>
					<td>{{ row.data_model?.article }}</td>
					<td>
						<input
							v-model="row.in_value"
							type="number"
							class="completed-models-dialog__input"
						/>
					</td>
					<td>
						<input
							v-model="row.out_value"
							type="number"
							class="completed-models-dialog__input"
						/>
					</td>
					<td>
						<button
							type="button"
							class="pp-button pp-button--secondary"
							@click="save(row)"
						>
							Сохранить
						</button>
					</td>
				</tr>
			</tbody>
		</table>

		<template #footer>
			<button
				type="button"
				class="pp-button pp-button--secondary"
				@click="$emit('input', false)"
			>
				Закрыть
			</button>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог ввода количества на входе/выходе для завершённых моделей наработки
 * (`ProductionPanel`, секция «Наработка»). Построен поверх общего `BaseDialog.vue`
 * (хост модалок с анимацией появления, уже используется в остальном приложении).
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"

export default {
	/**
	 * @vue-component CompletedModelsDialog
	 * @description Таблица завершённых моделей с полями ввода qty in/out и сохранением по строке
	 */
	name: "CompletedModelsDialog",
	components: { BaseDialog },

	props: {
		/**
		 * @type {boolean} Открыт ли диалог (v-model)
		 */
		value: {
			type: Boolean,
			default: false,
		},
		/**
		 * @type {Array<Object>} Список завершённых моделей, ожидающих qty in/out
		 *   (getInOutModelData)
		 */
		inOutModels: {
			type: Array,
			default: () => [],
		},
	},

	data() {
		return {
			/**
			 * @type {Array<Object>} Локальная редактируемая копия строк — не мутируем проп напрямую
			 */
			rows: [],
		}
	},

	watch: {
		value(isOpen) {
			if (isOpen) {
				this.rows = this.inOutModels.map(row => ({ ...row }))
			}
		},
	},

	methods: {
		/**
		 * Сохраняет qty in/out по одной строке
		 * @param {Object} row
		 * @returns {void}
		 * @emits save-in-out
		 */
		save(row) {
			this.$emit("save-in-out", {
				id: row.data_model?.id,
				in_value: row.in_value,
				out_value: row.out_value,
			})
		},
	},
}
</script>

<style scoped>
.completed-models-dialog__empty {
	font-size: 13px;
	color: #718896;
	margin: 0;
}

.completed-models-dialog__table {
	width: 100%;
	border-collapse: collapse;
	font-size: 13px;
}

.completed-models-dialog__table th,
.completed-models-dialog__table td {
	padding: 8px;
	border-bottom: 1px solid #e0e0e0;
	text-align: left;
}

.completed-models-dialog__input {
	width: 90px;
	padding: 4px 6px;
	border: 1px solid #b0b0b0;
	border-radius: 4px;
}

.pp-button {
	height: 32px;
	padding: 0 12px;
	border: none;
	border-radius: 4px;
	font-weight: 700;
	font-size: 12px;
	cursor: pointer;
}

.pp-button--secondary {
	background: #ffffff;
	color: #2d2d2d;
	border: 1px solid #b0b0b0;
}
</style>
