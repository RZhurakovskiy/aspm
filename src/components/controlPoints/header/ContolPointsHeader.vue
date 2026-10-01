<template>
	<div>
		<PageHeader :title="layout.title" />

		<v-divider></v-divider>

		<div class="d-flex align-center justify-space-between mb-2">
			<div class="d-flex align-center">
				<span class="text-caption mr-5 ml-5">Показать выключенные</span>
				<v-switch v-model="localSwitchValue" color="#A79B64"></v-switch>
			</div>

			<div>
				<AddButton label="Добавить участок" @click="goToChosenLayout" />
			</div>
		</div>
	</div>
</template>

<script>
import { buttonBackground, cardBackground } from "@/constans/colors.js"
import PageHeader from "@/components/general-ui/PageHeader.vue"
import AddButton from "@/components/general-ui/AddButton.vue"
export default {
	components: {
		PageHeader,
		AddButton,
	},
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
