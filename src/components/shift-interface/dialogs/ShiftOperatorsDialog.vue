<template>
	<v-dialog :value="value" max-width="560" persistent @input="$emit('input', $event)">
		<v-card>
			<v-card-title class="text-subtitle-1 font-weight-bold">
				Операторы смены
			</v-card-title>

			<v-card-text>
				<div v-if="localOperatorIds.length" class="shift-operators-list">
					<div
						v-for="operatorId in localOperatorIds"
						:key="operatorId"
						class="shift-operators-list__item"
					>
						<div>
							<div class="text-body-2 font-weight-medium">
								{{ getOperatorName(operatorId) }}
							</div>
							<div
								v-if="getOperatorJob(operatorId)"
								class="caption grey--text text--darken-1"
							>
								{{ getOperatorJob(operatorId) }}
							</div>
						</div>
						<v-btn
							icon
							small
							aria-label="Удалить оператора"
							@click="removeOperator(operatorId)"
						>
							<v-icon small>mdi-close</v-icon>
						</v-btn>
					</div>
				</div>
				<div v-else class="text-body-2 grey--text text--darken-1 mb-4">
					Операторы не назначены
				</div>

				<v-divider class="my-4" />

				<div class="text-caption font-weight-bold mb-2">Добавить оператора</div>
				<div class="d-flex align-start" style="gap: 8px">
					<v-autocomplete
						v-model="selectedOperatorId"
						:items="availableOperatorOptions"
						:item-text="(item) => item.full_name || ''"
						item-value="id"
						dense
						outlined
						hide-details
						clearable
						:loading="operatorOptionsLoading"
						no-data-text="Нет данных"
						placeholder="Выберите оператора"
						class="flex-grow-1"
					>
						<template #selection="{ item }">
							{{ item?.full_name || "" }}
						</template>
						<template #item="{ item }">
							<div class="operator-option">
								<div class="font-weight-bold text-caption">
									{{ item.full_name }}
								</div>
								<div class="caption grey--text text--darken-1 text-caption">
									{{ item.job }}
								</div>
							</div>
						</template>
					</v-autocomplete>
					<v-btn
						color="#2d2d2d"
						dark
						class="mt-1"
						:disabled="!selectedOperatorId || saveLoading"
						@click="addSelectedOperator"
					>
						Добавить
					</v-btn>
				</div>
			</v-card-text>

			<v-card-actions>
				<v-spacer />
				<v-btn text :disabled="saveLoading" @click="closeDialog">Отмена</v-btn>
				<v-btn color="#2d2d2d" dark :loading="saveLoading" @click="saveOperators">
					Сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import { BASE_LOCATION } from "@/config/appEnv"

const MAX_OPERATORS_PER_SHIFT = 10

export default {
	name: "ShiftOperatorsDialog",
	props: {
		value: {
			type: Boolean,
			default: false,
		},
		shiftId: {
			type: [String, Number],
			required: true,
		},
		operators: {
			type: Array,
			default: () => [],
		},
		storeNamespace: {
			type: String,
			default: "getModelToShift",
		},
	},
	data() {
		return {
			localOperatorIds: [],
			selectedOperatorId: null,
			operatorOptions: [],
			operatorOptionsLoading: false,
			saveLoading: false,
		}
	},
	computed: {
		isBorLocation() {
			return BASE_LOCATION === "Bor"
		},
		operatorNameById() {
			const map = new Map()
			;(this.operators || []).forEach((operator) => {
				if (operator?.id) {
					map.set(Number(operator.id), operator)
				}
			})
			this.operatorOptions.forEach((operator) => {
				if (operator?.id) {
					map.set(Number(operator.id), operator)
				}
			})
			return map
		},
		availableOperatorOptions() {
			const assigned = new Set(this.localOperatorIds.map((id) => Number(id)))
			return this.operatorOptions.filter(
				(operator) => !assigned.has(Number(operator.id))
			)
		},
	},
	watch: {
		value(isOpen) {
			if (isOpen) {
				this.resetLocalState()
				this.loadOperatorOptions()
			}
		},
		operators: {
			deep: true,
			handler() {
				if (this.value) {
					this.resetLocalState()
				}
			},
		},
	},
	methods: {
		resetLocalState() {
			const fromOperators = (this.operators || [])
				.map((item) => Number(item?.id))
				.filter((id) => Number.isFinite(id) && id > 0)
			this.localOperatorIds = [...new Set(fromOperators)]
			this.selectedOperatorId = null
		},
		getOperatorName(operatorId) {
			return this.operatorNameById.get(Number(operatorId))?.full_name || "—"
		},
		getOperatorJob(operatorId) {
			return this.operatorNameById.get(Number(operatorId))?.job || ""
		},
		removeOperator(operatorId) {
			const id = Number(operatorId)
			this.localOperatorIds = this.localOperatorIds.filter(
				(item) => Number(item) !== id
			)
		},
		addSelectedOperator() {
			const id = Number(this.selectedOperatorId)
			if (!Number.isFinite(id) || id <= 0) {
				return
			}
			if (this.localOperatorIds.includes(id)) {
				this.selectedOperatorId = null
				return
			}
			if (this.localOperatorIds.length >= MAX_OPERATORS_PER_SHIFT) {
				return
			}
			this.localOperatorIds.push(id)
			this.selectedOperatorId = null
		},
		closeDialog() {
			this.$emit("input", false)
		},
		async loadOperatorOptions() {
			if (this.operatorOptionsLoading) {
				return
			}
			this.operatorOptionsLoading = true
			try {
				const { data } = await httpServer.post(
					"/ControlList/getWorkers",
					{},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				const allWorkers = Array.isArray(data) ? data : []
				this.operatorOptions = this.isBorLocation
					? allWorkers.filter((worker) => worker.job === "Оператор")
					: allWorkers
			} catch (error) {
				console.error("Не удалось загрузить операторов:", error)
				this.operatorOptions = []
			} finally {
				this.operatorOptionsLoading = false
			}
		},
		async saveOperators() {
			if (!this.shiftId) {
				return
			}
			this.saveLoading = true
			try {
				const { data } = await httpServer.post(
					"/master_workplace/updateShiftOperators",
					{
						id_shift: this.shiftId,
						operatorIds: this.localOperatorIds,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				const currentLabel =
					this.$store.getters[`${this.storeNamespace}/getModelInfoLabelObject`] ||
					{}
				this.$store.commit(`${this.storeNamespace}/SET_MODEL_INFO_LABEL_OBJECT`, {
					...currentLabel,
					operators: data.operators || [],
					operator_ids: data.operator_ids || [],
					operator: data.operator || null,
					id_operator_jss: data.id_operator_jss ?? null,
				})
				this.$emit("updated", data)
				this.closeDialog()
			} catch (error) {
				console.error("Не удалось сохранить операторов:", error)
			} finally {
				this.saveLoading = false
			}
		},
	},
}
</script>

<style scoped>
.shift-operators-list {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.shift-operators-list__item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 8px 12px;
	border: 1px solid #e0e0e0;
	border-radius: 8px;
}
</style>
