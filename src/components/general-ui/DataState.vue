<template>
	<div v-if="state === 'loading'" class="data-state text-center pa-6">
		<v-progress-circular indeterminate color="#2d2d2d" size="28" />
		<div class="data-state__text mt-2">{{ resolvedLoadingText }}</div>
	</div>
	<EmptyState v-else-if="state === 'error'" :message="resolvedErrorText" />
	<EmptyState v-else-if="state === 'empty'" :message="resolvedEmptyText" />
	<div v-else class="data-state">
		<slot />
	</div>
</template>

<script>
import EmptyState from "@/components/general-ui/EmptyState.vue"
import { UI_MESSAGES, loadingOf } from "@/constants/uiMessages"

/**
 * Показывает ровно одно из состояний данных: загрузка, ошибка, пусто или содержимое (слот).
 * Приоритет: loading > error > empty > содержимое. Одновременный показ «загрузка» и
 * «пусто» невозможен по построению.
 */
export default {
	name: "DataState",
	components: { EmptyState },
	props: {
		loading: { type: Boolean, default: false },
		error: { type: Boolean, default: false },
		empty: { type: Boolean, default: false },
		// пустое состояние списка: «Список пуст» вместо «Данные отсутствуют»
		list: { type: Boolean, default: false },
		// сущность в родительном падеже для текста загрузки: «моделей» -> «Загрузка моделей...»
		subject: { type: String, default: "" },
		loadingText: { type: String, default: "" },
		emptyText: { type: String, default: "" },
		errorText: { type: String, default: "" },
	},
	computed: {
		state() {
			if (this.loading) return "loading"
			if (this.error) return "error"
			if (this.empty) return "empty"
			return "content"
		},
		resolvedLoadingText() {
			return this.loadingText || loadingOf(this.subject)
		},
		resolvedEmptyText() {
			return this.emptyText || (this.list ? UI_MESSAGES.emptyList : UI_MESSAGES.empty)
		},
		resolvedErrorText() {
			return this.errorText || UI_MESSAGES.error
		},
	},
}
</script>

<style scoped>
.data-state__text {
	font-size: 0.9rem;
	color: #8a8a8a;
}
</style>
