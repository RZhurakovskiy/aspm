<template>
	<div class="d-flex justify-space-between">
		<div class="d-flex" style="gap: 5px">
			<router-link
				class="no-underline"
				:to="'/LayoutsList/WorkPlaceList/OperatorWorkPlace/' + areaId"
			>
				<v-card
					:style="{ backgroundColor: accentBackground }"
					class="font-weight-bold white--text pr-4 pl-4 d-flex align-center justify-center cursor-pointer text-caption mr-2"
					height="40"
					>ПЕРЕЙТИ К ПРОСТОЯМ</v-card
				>
			</router-link>
			<!-- <router-link
				class="no-underline"
				:to="'/LayoutsList/WorkPlaceList/' + layoutId"
			>
				<v-card
					:style="{ backgroundColor: accentBackground }"
					class="white--text d-flex align-center justify-center cursor-pointer pr-4 pl-4"
					height="70"
					>НА СТРАНИЦУ ВЫБОРА УЧАСТКА</v-card
				>
			</router-link> -->
			<router-link
				class="no-underline"
				:to="
					'/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/' + areaId
				"
			>
				<v-card
					color="#D1D1D1"
					class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer text-caption mr-2"
					height="40"
					>ПЕРЕЙТИ В ОТЧЕТ МАСТЕРА</v-card
				>
			</router-link>
			<v-card
				color="#D1D1D1"
				class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer text-caption mr-2"
				height="40"
				@click="goToRevisionNp()"
				v-if="isLocation"
				>ПЕРЕЙТИ ЖУРНАЛ НП.</v-card
			>
			<!-- <v-card
				color="#D1D1D1"
				height="70"
				class="d-flex align-center justify-center cursor-pointer pr-4 pl-4 font-weight-bold text-caption"
				@click="goToProdBoard()"
				v-if="
					namedRouter !== 'MasterReport' &&
					namedRouter !== 'ShiftInterface' &&
					namedRouter !== 'ShiftInterfaceCopy'
				"
			>
				ПЕРЕЙТИ В "ПРОИЗВОДСТВЕННАЯ ДОСКА"
			</v-card> -->
		</div>
		<div v-if="!isMgc" class="d-flex align-center">
			<v-card
				color="#2D2D2D"
				class="font-weight-bold pr-4 pl-4 d-flex align-center justify-center cursor-pointer white--text text-caption mr-2"
				height="40"
				@click="showDialogCompleteWorkModel"
			>
				ПОКАЗАТЬ ЗАВЕРШЕННЫЕ МОДЕЛИ
			</v-card>
			<v-card
				color="#718896"
				class="font-weight-bold white--text pr-4 pl-4 d-flex align-center justify-center cursor-pointer text-caption"
				height="40"
				@click="showDialogModelList()"
			>
				ИНФОРМАЦИЯ О НАРАБОТКЕ
			</v-card>
		</div>
	</div>
</template>
<script>
import { externalAppUrl, BASE_LOCATION } from "@/config/appEnv"

export default {
	name: "Defects-list-navbar",
	props: {
		accentBackgroundColor: String,
		accentBackgroundColor: String,
		cardBackground: String,
		accentBackground: String,
		areaId: String,
	},
	data() {
		return {}
	},

	mounted() {},

	methods: {
		showDialogCompleteWorkModel() {
			this.$emit("show-dialog-complete-work-model")
		},
		showDialogModelList() {
			this.$emit("show-dialog-model-list")
		},
		goToRevisionNp() {
			let id = this.$route.params.id
			this.$router.push(
				"/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/" + id
			)
		},
		goToProdBoard() {
			let id = this.$route.params.id
			let date = new Date().toLocaleDateString()
			let areaId = this.areaTitle

			let url = `${externalAppUrl("production-board", "/ProductionBoard/")}${id}=${date}=${areaId}`

			window.open(url, "_blank")
		},
	},
	computed: {
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
		isMgc() {
			return BASE_LOCATION === "Jss"
		},
		layoutId() {
			return localStorage.getItem("areaId")
		},
		namedRouter() {
			return this.$route.name
		},
	},
}
</script>
