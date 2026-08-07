<template>
	<BaseDialog :value="value" width="480px" @input="onInput">
		<template #header>
			<span>Комментарий к простою</span>
		</template>

		<label class="downtime-comment-dialog__label" for="downtime-comment-input">
			Комментарий:
		</label>
		<textarea
			id="downtime-comment-input"
			v-model="localComment"
			class="downtime-comment-dialog__textarea"
			rows="3"
		></textarea>

		<template #footer>
			<button type="button" class="pp-button pp-button--secondary" @click="close">
				ОТМЕНИТЬ
			</button>
			<button type="button" class="pp-button pp-button--primary" @click="save">
				СОХРАНИТЬ
			</button>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог комментария для простоев, НЕ требующих полного workflow ремонта
 * (`problem.maitanence_status` falsy — простые виды простоя вроде «Настройка», «ППР» и т.п.).
 * Построен поверх общего `BaseDialog.vue`. Перенос `DialogComments.vue` из старого
 * `OperatorWorkPlace.vue`.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"

export default {
	/**
	 * @vue-component DowntimeCommentDialog
	 * @description Один текстовый комментарий к простою + сохранение через
	 *   `addCommentDowntime`
	 */
	name: "DowntimeCommentDialog",
	components: { BaseDialog },

	props: {
		/**
		 * @type {boolean} Открыт ли диалог (v-model)
		 */
		value: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
			/**
			 * @type {string} Локальный текст комментария
			 */
			localComment: "",
		}
	},

	watch: {
		value(isOpen) {
			if (isOpen) {
				this.localComment = ""
			}
		},
	},

	methods: {
		/**
		 * @param {boolean} isOpen
		 * @returns {void}
		 * @emits input
		 */
		onInput(isOpen) {
			this.$emit("input", isOpen)
		},

		/**
		 * Закрывает диалог без сохранения
		 * @returns {void}
		 */
		close() {
			this.$emit("input", false)
		},

		/**
		 * Сохраняет комментарий и закрывает диалог
		 * @returns {void}
		 * @emits save
		 */
		save() {
			this.$emit("save", this.localComment)
			this.$emit("input", false)
		},
	},
}
</script>

<style scoped>
.downtime-comment-dialog__label {
	display: block;
	font-weight: 700;
	font-size: 13px;
	margin-bottom: 6px;
}

.downtime-comment-dialog__textarea {
	width: 100%;
	padding: 8px;
	border: 1px solid #b0b0b0;
	border-radius: 4px;
	font-family: inherit;
	font-size: 13px;
	resize: vertical;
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

.pp-button--primary {
	background: #2d2d2d;
}
</style>
