<template>
	<BaseDialog :value="dialogVisible" @input="handleDialogInput" :width="600">
		<template #header>
			<div>Добавить лейаут в группу</div>
		</template>

		<template #default>
			<div class="pa-4">
				<!--
				<v-btn-toggle v-model="mode" mandatory dense class="mb-5">
					<v-btn value="existing">Выбрать существующий</v-btn>
					<v-btn value="new">Создать новый</v-btn>
				</v-btn-toggle>
				-->

				<span class="font-weight-bold">Обычные лейауты:</span>
				<v-autocomplete
					v-model="selectedLayoutIds"
					:items="availableLayouts"
					item-text="title"
					item-value="id"
					outlined
					dense
					multiple
					chips
					deletable-chips
					class="mt-2"
					no-data-text="Нет доступных для добавления лейаутов"
				></v-autocomplete>

				<!--
				<div v-if="mode === 'new'">
					<span class="font-weight-bold">Название лейаута:</span>
					<v-text-field
						v-model="newLayoutTitle"
						class="mt-2"
						outlined
						dense
						maxlength="26"
						counter="26"
					></v-text-field>
					<span class="font-weight-bold">Изображение лейаута:</span>
					<v-file-input
						v-model="newLayoutFile"
						class="mt-2"
						outlined
						dense
						accept="image/*"
					></v-file-input>
				</div>
				-->
			</div>
		</template>

		<template #footer>
			<div class="d-flex justify-space-around">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="handleDialogInput(false)"
				>
					Отмена
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					:loading="isSubmitting"
					:disabled="!canSubmit"
					@click="submit"
				>
					Добавить
				</v-btn>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог добавления обычного лейаута в уже существующую группу (кастомный
 * лейаут) на LayoutsGroupToList.vue - привязывает уже существующий обычный лейаут
 * (`POST /andon/attachLayoutToParent`).
 *
 * Режим «создать новый лейаут и сразу привязать» временно отключён по решению команды -
 * код намеренно не удалён, а закомментирован (см. `mode`/`newLayoutTitle`/`newLayoutFile`/
 * `submitNew` ниже), может понадобиться позже.
 */

import { httpServer } from "@/api/httpClient"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import {
	accentBackground,
	buttonCanselBackground,
} from "@/constans/colors.js"

export default {
	name: "AddLayoutToGroupDialog",
	components: {
		BaseDialog,
	},
	props: {
		/** v-model-подобная синхронизация видимости диалога с родителем. */
		dialogVisible: {
			type: Boolean,
			required: true,
		},
		/** id кастомного лейаута (группы), в которую добавляем обычный лейаут. */
		parentLayoutId: {
			type: [Number, String],
			required: true,
		},
		/** Обычные лейауты, ещё НЕ привязанные к этой группе - варианты для выбора. */
		availableLayouts: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			selectedLayoutIds: [],
			isSubmitting: false,

			// mode: "existing",
			// newLayoutTitle: "",
			// newLayoutFile: null,

			accentBackground,
			buttonCanselBackground,
		}
	},
	computed: {
		/**
		 * Можно ли нажать «Добавить».
		 * @returns {boolean}
		 */
		canSubmit() {
			if (this.isSubmitting) return false
			return this.selectedLayoutIds.length > 0
		},
	},
	watch: {
		/**
		 * Сбрасывает состояние формы при каждом закрытии - чтобы при повторном открытии
		 * не оставались значения от прошлого раза.
		 * @param {boolean} isOpen
		 * @returns {void}
		 */
		dialogVisible(isOpen) {
			if (isOpen) return

			this.selectedLayoutIds = []
			// this.mode = "existing"
			// this.newLayoutTitle = ""
			// this.newLayoutFile = null
		},
	},
	methods: {
		/**
		 * BaseDialog эмитит `input` при закрытии (крестик/Esc) - синхронизируем с
		 * `dialogVisible` родителя через `.sync`.
		 * @param {boolean} value
		 * @returns {void}
		 */
		handleDialogInput(value) {
			this.$emit("update:dialogVisible", value)
		},

		/**
		 * Привязывает один обычный лейаут к текущей группе.
		 * @param {number} childrenId
		 * @returns {Promise<void>}
		 */
		async attachLayout(childrenId) {
			await httpServer.post("/andon/attachLayoutToParent", {
				parent_id: this.parentLayoutId,
				children_id: childrenId,
			})
		},

		/**
		 * Привязывает все выбранные лейауты по очереди.
		 * @returns {Promise<void>}
		 */
		async submitExisting() {
			for (const childrenId of this.selectedLayoutIds) {
				await this.attachLayout(childrenId)
			}
		},

		// /**
		//  * Режим «Создать новый» - тот же двухшаговый флоу картинки, что в NewLayout.vue,
		//  * плюс привязка к текущей группе созданным id. Временно отключён (см. @fileoverview).
		//  * @returns {Promise<void>}
		//  */
		// async submitNew() {
		// 	const formData = new FormData()
		// 	formData.append("file", this.newLayoutFile)
		//
		// 	const imageResponse = await httpServer.post("/andon/saveImageLayout", formData, {
		// 		headers: { "Content-Type": "multipart/form-data" },
		// 	})
		//
		// 	const layoutResponse = await httpServer.post("/andon/saveNewLayout", {
		// 		title: this.newLayoutTitle,
		// 		image: imageResponse.data.file,
		// 	})
		//
		// 	await this.attachLayout(layoutResponse.data.id)
		// },

		/**
		 * Отправляет форму и сообщает родителю об успехе (`attached`), чтобы тот
		 * перезагрузил список группы.
		 * @returns {Promise<void>}
		 */
		async submit() {
			this.isSubmitting = true
			try {
				await this.submitExisting()
				// if (this.mode === "existing") {
				// 	await this.submitExisting()
				// } else {
				// 	await this.submitNew()
				// }

				this.$emit("attached")
				this.handleDialogInput(false)
				this.$toast.success("Лейаут добавлен в группу")
			} catch (error) {
				this.$toast.error("Ошибка добавления лейаута в группу")
			} finally {
				this.isSubmitting = false
			}
		},
	},
}
</script>
