<template>
	<div class="d-flex align-center">
		<router-link
			class="no-underline"
			:to="
				'/LayoutsList/WorkPlaceList/OperatorWorkPlace/DefectsList/' +
				this.$route.params.id
			"
		>
			<v-card
				id="tour-defects-button"
				:style="{ backgroundColor: accentBackground }"
				class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer white--text text-caption mr-2"
				height="40"
				>ПЕРЕЙТИ К ДЕФЕКТАМ</v-card
			>
		</router-link>

		<v-card
			id="tour-master-report-button"
			:style="{ backgroundColor: accentBackgroundColor1 }"
			height="40"
			class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer text-caption mr-2"
			@click="goToInfotmationOperatingtime()"
			v-if="
				namedRouter !== 'MasterReport' &&
				namedRouter !== 'ShiftInterface' &&
				namedRouter !== 'ShiftInterfaceCopy'
			"
		>
			ПЕРЕЙТИ В ОТЧЕТ МАСТЕРА
		</v-card>
		<v-card
			:style="{ backgroundColor: accentBackgroundColor1 }"
			class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer text-caption mr-2"
			height="40"
			@click="goToRevisionNp()"
			v-if="isLocation"
			>ПЕРЕЙТИ ЖУРНАЛ НП.</v-card
		>
	</div>
</template>

<script>
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	props: {
		accentBackgroundColor: {
			type: String,
			required: true,
		},
		accentBackground: {
			type: String,
			required: true,
		},
		accentBackgroundColor1: {
			type: String,
			required: true,
		},
	},
	data() {
		return {}
	},

	methods: {
		goToRevisionNp() {
			this.$emit("goToRevisionNp")
		},
		goToProdBoard() {
			this.$emit("goToProdBoard")
		},
		showDialogActions() {
			this.$emit("showDialogActions")
		},
		goToInfotmationOperatingtime() {
			this.$emit("goToInfotmationOperatingtime")
		},
	},
	computed: {
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
		areaId() {
			return localStorage.getItem("areaId")
		},
		namedRouter() {
			return this.$route.name
		},
	},
}
</script>
<style>
.cursor-pointer {
	cursor: pointer;
}
</style>
