<template>
	<BaseDialog v-model="dialog">
		<template #header>
			<div
				class="text-subtitle-2 white--text"
				style="background-color: #2d2d2d; padding: 12px 16px"
			>
				<span>Данные открытых смен</span>
			</div>
		</template>

		<template #default>
			<div class="pa-0">
				<v-data-table
					:headers="headers"
					:items="getOpenShiftData"
					class="elevation-0"
					no-data-text="Нет данных"
					:items-per-page="-1"
					:hide-default-footer="true"
				>
					<template v-slot:[`item.actions`]="{ item }">
						<v-btn color="error" small outlined @click="closeShift(item)">
							<v-icon left small>mdi-lock</v-icon>
							Закрыть смену
						</v-btn>
					</template>

					<template v-slot:[`item.date`]="{ item }">
						{{ new Date(item.date).toLocaleDateString("ru-RU") }}
					</template>

					<template v-slot:[`item.shift`]="{ item }">
						{{ item.shift }}-я смена
					</template>
				</v-data-table>
			</div>
		</template>

		<template #footer>
			<div class="pa-4 d-flex justify-end">
				<v-btn color="#7C919E" dark depressed @click="closeDialog">
					Закрыть окно
				</v-btn>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import { mapGetters } from "vuex";
export default {
	name: "OpenShiftDialog",
	props: {
		isShowOpenOpenShiftWindow: {
			type: Boolean,
			required: true,
		},
		isSnapArea: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			headers: [
				{ text: "Дата", value: "date", width: "120px" },
				{ text: "Смена", value: "shift", width: "100px" },
				{ text: "Длительность (мин)", value: "time_shift", width: "130px" },
				{
					text: "Кол-во персонала",
					value: "quantity_personnel",
					width: "130px",
				},
				{
					text: "Действия",
					value: "actions",
					align: "center",
					width: "150px",
					sortable: false,
				},
			],
		}
	},
	components: {
		BaseDialog,
	},
	computed: {
		...mapGetters("masterReport", ["getOpenShiftData"]),
		dialog: {
			get() {
				return this.isShowOpenOpenShiftWindow
			},
			set(value) {
				this.$emit("update:isShowOpenOpenShiftWindow", value)
			},
		},
	},
	methods: {
		closeDialog() {
			this.dialog = false
		},
		closeShift(shiftItem) {
			if (!this.$router) {
				throw new Error(
					"Инстанс компонента ещё не инициализирован или роутер недоступен"
				)
			}
			const base = this.isSnapArea
				? "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterfaceCopy"
				: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface"
			this.$router.push(`${base}/${shiftItem.id}`)
		},
	},
}
</script>

<style scoped>
.v-data-table {
	background-color: #ffffff;
}
.v-data-table thead tr th {
	font-weight: bold;
	color: #000 !important;
	background-color: #f5f5f5;
}
</style>
