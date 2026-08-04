<template>
	<div>
		<div style="display: flex; column-gap: 10px; margin-bottom: 5px">
			<v-btn text small @click="goBack"><< вернуться </v-btn>
			<v-sheet
				rounded="lg"
				style="background-color: #2d2d2d; width: 50%"
				class="white--text text-left text-uppercase pt-2 pb-2 pl-2"
			>
				<v-skeleton-loader
					v-if="getLoadingData"
					type="text"
				></v-skeleton-loader>
				<div v-else>
					<div class="d-flex align-center flex-wrap">
						<div class="text-caption font-weight-bold">
							Смена {{ getModelInfoLabelObject.shift }} за
							{{ new Date(getModelInfoLabelObject.date).toLocaleDateString() }}
							| мастер {{ getModelInfoLabelObject.master }}
						</div>
						<v-btn
							text
							x-small
							class="white--text ml-2 px-1 shift-operators-btn"
							@click.stop="operatorsDialogVisible = true"
						>
							Показать операторов
							<span v-if="operatorsCount"> ({{ operatorsCount }})</span>
						</v-btn>
					</div>
				</div>
			</v-sheet>

			<v-sheet
				rounded="lg"
				style="background-color: #2d2d2d; width: 50%"
				class="white--text text-left text-uppercase pt-2 pb-2 pl-2"
			>
				<v-skeleton-loader
					v-if="getLoadingData"
					type="text"
				></v-skeleton-loader>
				<div class="text-caption font-weight-bold" v-else>
					{{ getModelInfoLabelObject.layouts_title }} -
					{{ getModelInfoLabelObject.area_title }}
				</div>
			</v-sheet>
		</div>
		<div>
			<v-sheet
				rounded="lg"
				style="background-color: #718896"
				class="white--text text-left text-uppercase pt-2 pb-2 pl-2"
				v-if="getModelInfoLabelObject.flag_18_way"
			>
				<v-skeleton-loader
					v-if="getLoadingData"
					type="text"
				></v-skeleton-loader>
				<div
					class="text-caption font-weight-bold"
					v-else
					style="background-color: #718896"
				>
					ВРЕМЯ ЗАПУСКА ЛИНИИ: {{ getStartLineSettings }} | ВРЕМЯ ЗАВЕРШЕНИЯ
					ЛИНИИ: {{ getEndLineSettings }}
				</div>
			</v-sheet>
		</div>

		<ShiftOperatorsDialog
			v-model="operatorsDialogVisible"
			:shift-id="resolvedShiftId"
			:operators="shiftOperators"
			:store-namespace="storeNamespace"
		/>
	</div>
</template>

<script>
import { mapGetters } from "vuex"
import ShiftOperatorsDialog from "@/components/shift-interface/dialogs/ShiftOperatorsDialog.vue"

export default {
	components: {
		ShiftOperatorsDialog,
	},
	props: {
		storeNamespace: {
			type: String,
			default: "getModelToShift",
		},
	},
	data() {
		return {
			operatorsDialogVisible: false,
		}
	},
	methods: {
		goBack() {
			this.$router.go(-1)
		},
	},
	computed: {
		getLoadingData() {
			return (
				this.$store.getters[`${this.storeNamespace}/getLoadingData`] || false
			)
		},
		getModelInfoLabelObject() {
			return (
				this.$store.getters[`${this.storeNamespace}/getModelInfoLabelObject`] ||
				{}
			)
		},
		resolvedShiftId() {
			return this.$route.params.id
		},
		shiftOperators() {
			const shift = this.getModelInfoLabelObject || {}
			if (Array.isArray(shift.operators) && shift.operators.length) {
				return shift.operators
			}
			const legacyName = (shift.operator || "").trim()
			if (shift.id_operator_jss && legacyName) {
				return [{ id: shift.id_operator_jss, full_name: legacyName }]
			}
			return []
		},
		operatorsCount() {
			return this.shiftOperators.length
		},
		...mapGetters("getSettingsFormSpeed", [
			"getStartLineSettings",
			"getEndLineSettings",
		]),
	},
}
</script>

<style scoped>
.label-text-color {
	color: #1e1e1e;
	font-weight: 600;
}

.shift-operators-btn {
	min-width: auto;
	letter-spacing: normal;
	text-transform: none;
}
</style>
