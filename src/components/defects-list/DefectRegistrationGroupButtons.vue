<template>
	<div class="d-flex mt-2">
		<v-btn class="white--text mr-2" color="#718896" @click="resetDefectQnt()">
			ОТМЕНИТЬ ПОСЛЕДНЕЕ
		</v-btn>

		<v-btn
			class="white--text mr-2"
			:color="statusNrftOrScrap ? '#1A237E' : '#983221'"
			@click="changeListStatus()"
			v-if="isLocation"
		>
			{{ statusNrftOrScrap ? terms.nrftUpper : "БРАК" }}
		</v-btn>

		<v-btn
			class="white--text mr-2"
			:color="statusNrftOrScrap ? '#1A237E' : '#983221'"
			@click="changeListStatus()"
			v-if="!isLocation"
		>
			{{ statusNrftOrScrap ? terms.nrftUpper : "БРАК" }}
		</v-btn>

		<v-btn
			:color="statusNrftOrScrap ? '#FF0000' : '#983221'"
			class="white--text"
			@click="addMassDefect()"
		>
			МАССОВЫЙ ДЕФЕКТ
		</v-btn>
		<div class="text-start ml-2">
			<div>
				<span
					>Кол-во зафиксированного - {{ terms.gen }}:
				</span>
				<v-progress-circular
					v-if="loadingDefectCard"
					indeterminate
					color="#2d2d2d"
					size="12"
					width="2"
				></v-progress-circular>
				<span v-else>{{ finalTotalQntNRFT }} шт.</span>
			</div>
			<div>
				<span>Кол-во зафиксированного - БРАК: </span>
				<v-progress-circular
					v-if="loadingDefectCard"
					indeterminate
					color="#2d2d2d"
					size="12"
					width="2"
				></v-progress-circular>
				<span v-else>{{ finalTotalQntSCRAP }} шт.</span>
			</div>
		</div>
	</div>
</template>

<script>
import { BASE_LOCATION } from "@/config/appEnv"
import { getTerms } from "@/constants/terminology"

export default {
	name: "DefectRegistrationGroupButtons",
	props: {
		statusNrftOrScrap: Boolean,
		loadingDefectCard: Boolean,
		defectsListOneLevel: Array,
		finalTotalQntNRFT: Number,
		finalTotalQntSCRAP: Number,
	},
	data() {
		return {}
	},

	mounted() {},

	methods: {
		resetDefectQnt() {
			this.$emit("reset-defect-qnt")
		},
		changeListStatus() {
			this.$emit("change-list-status")
		},
		addMassDefect() {
			this.$emit("add-mass-defect")
		},
	},
	computed: {
		terms() {
			return getTerms()
		},
		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
	},
}
</script>
