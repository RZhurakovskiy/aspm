<template>
	<div>
		<div class="d-flex justify-space-between align-center">
			<v-btn class="text-caption" text @click="$router.go(-1)">
				&lt;&lt; вернуться
			</v-btn>

			<div class="page-title">
				{{ layout.title }}
			</div>
		</div>

		<v-divider></v-divider>

		<div class="d-flex align-center justify-space-between mb-2">
			<div class="d-flex align-center">
				<span class="text-caption mr-5 ml-5">Показать выкл.</span>
				<v-switch v-model="localSwitchValue" color="#A79B64"></v-switch>
			</div>

			<div>
				<v-btn class="text-right" text @click="goToChosenLayout">
					Добавить участок
					<v-img
						src="../../../../public/icon-project/add-downtime-icon.svg"
						width="35"
						class="ml-5"
					></v-img>
				</v-btn>
			</div>
		</div>
	</div>
</template>

<script>
import { buttonBackground, cardBackground } from "@/constans/colors.js"
export default {
	props: ["layout", "switch_value"],
	data() {
		return {
			localSwitchValue: this.switch_value,
			buttonBackground,
			cardBackground,
		}
	},
	watch: {
		switch_value(newVal) {
			this.localSwitchValue = newVal
		},
		localSwitchValue(newVal) {
			this.$emit("update:switch_value", newVal)
		},
	},

	methods: {
		goToChosenLayout() {
			this.$router.push(`/LayoutInterface/${this.$route.params.id}`)
		},
		goBack() {
			this.$router.go(-1)
		},
	},
}
</script>

<style scoped>
.page-title {
	width: 100%;
	background-color: #2d2d2d;
	color: #fff;
	display: flex;
	align-items: center;
	justify-content: start;
	height: 25px;
	padding-left: 10px;
	border-radius: 5px;
}
</style>
