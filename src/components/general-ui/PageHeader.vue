<template>
	<div class="page-header">
		<GoBackButton v-if="showBack" class="page-header__back" />
		<TitlePill class="page-header__title" :title="title">{{ title }}</TitlePill>
		<div v-if="$slots.actions" class="page-header__actions">
			<slot name="actions" />
		</div>
	</div>
</template>

<script>
import GoBackButton from "./GoBackButton.vue"
import TitlePill from "./TitlePill.vue"

export default {
	name: "PageHeader",
	components: {
		GoBackButton,
		TitlePill,
	},
	props: {
		title: {
			type: String,
			default: "",
		},
		showBack: {
			type: Boolean,
			default: true,
		},
	},
}
</script>

<style scoped>
.page-header {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 12px;
	margin-bottom: 20px;
}

.page-header__back {
	flex: none;
}

.page-header__title {
	flex: 1 1 240px;
	min-width: 0;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.page-header__actions {
	flex: none;
	display: flex;
	align-items: center;
	gap: 8px;
}
</style>
