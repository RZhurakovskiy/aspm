<template>
	<BaseDialog v-model="isLocalDialogVisible" :width="900" :max-width="1100">
		<template #header>
			<div>
				{{ dialogTitle || "Модели смены" }}
				<span v-if="shiftId" class="grey--text text--lighten-1">
					(ID {{ shiftId }})
				</span>
			</div>
		</template>

		<template #default>
			<div v-if="loading" class="text-center py-6">
				<v-progress-circular indeterminate color="primary" />
			</div>
			<div v-else-if="modelNames.length === 0" class="text-center py-4 grey--text">
				Модели для этой смены не найдены
			</div>
			<div v-else class="snap-shift-models-row d-flex flex-wrap">
				<v-chip
					v-for="name in modelNames"
					:key="name"
					class="ma-1"
					:color="isRecipeMatch(name) ? 'green darken-1' : 'grey darken-2'"
					text-color="white"
					label
				>
					{{ name }}
				</v-chip>
			</div>
			<div
				v-if="recipeLabel && modelNames.length > 0"
				class="text-caption grey--text mt-3"
			>
				Рецепт плашки: {{ recipeLabel }}
				<span v-if="hasRecipeMatch"> — есть в списке</span>
				<span v-else> — нет в списке</span>
			</div>
		</template>

		<template #footer>
			<v-btn
				class="white--text pt-3 pb-3"
				width="160px"
				:style="{ backgroundColor: buttonCanselBackground }"
				@click="isLocalDialogVisible = false"
			>
				закрыть
			</v-btn>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { buttonCanselBackground } from "@/constans/colors.js"
import { modelRowMatchesTitle } from "@/general-functions/circleFormRecipeDisplay.js"

export default {
	name: "DialogSnapShiftModels",
	components: {
		BaseDialog,
	},
	props: {
		isOpen: {
			type: Boolean,
			default: false,
		},
		shiftId: {
			type: [String, Number],
			default: null,
		},
		models: {
			type: Array,
			default: () => [],
		},
		loading: {
			type: Boolean,
			default: false,
		},
		recipeLabel: {
			type: String,
			default: "",
		},
		dialogTitle: {
			type: String,
			default: "",
		},
	},
	data() {
		return {
			buttonCanselBackground,
			isLocalDialogVisible: this.isOpen,
		}
	},
	computed: {
		modelNames() {
			const seen = new Set()
			const out = []
			for (const row of this.models || []) {
				const name =
					(row && row.model) ||
					(row && row.data_model && row.data_model.model) ||
					""
				const key = String(name).trim()
				if (!key || seen.has(key)) continue
				seen.add(key)
				out.push(key)
			}
			return out
		},
		hasRecipeMatch() {
			const label = (this.recipeLabel || "").trim()
			if (!label) return false
			return this.modelNames.some(name => this.isRecipeMatch(name))
		},
	},
	watch: {
		isOpen(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:isOpen", newVal)
		},
	},
	methods: {
		isRecipeMatch(modelName) {
			const label = (this.recipeLabel || "").trim()
			if (!label) return false
			return modelRowMatchesTitle({ model: modelName }, label)
		},
	},
}
</script>

<style scoped>
.snap-shift-models-row {
	gap: 4px;
}
</style>
