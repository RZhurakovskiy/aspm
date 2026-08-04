<template>
	<div class="d-flex align-center operator-workplace-header-actions" style="gap: 8px">
		<v-card
			v-if="showDowntimesButton"
			:color="hasUnfilledTypeDowntime ? '#c62828' : '#718896'"
			class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer white--text text-caption"
			height="40"
			@click="$emit('open-downtimes')"
		>
			ПРОСТОИ
		</v-card>

		<v-card
			v-if="!isMgc"
			color="#718896"
			class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer white--text text-caption"
			height="40"
			@click="$emit('open-completed-models')"
		>
			ПОКАЗАТЬ ЗАВЕРШЕННЫЕ МОДЕЛИ
		</v-card>

		<v-card
			v-if="!isMgc"
			color="#718896"
			class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer white--text text-caption"
			height="40"
			@click="$emit('open-model-list')"
		>
			ИНФОРМАЦИЯ О НАРАБОТКЕ
		</v-card>
	</div>
</template>

<script>
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	name: "OperatorWorkplaceHeaderActions",
	props: {
		showDowntimesButton: {
			type: Boolean,
			default: false,
		},
		hasUnfilledTypeDowntime: {
			type: Boolean,
			default: false,
		},
	},
	computed: {
		isMgc() {
			return BASE_LOCATION === "Jss"
		},
	},
}
</script>

<style scoped>
.cursor-pointer {
	cursor: pointer;
}
</style>
