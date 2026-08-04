<template>
	<BaseDialog v-model="isLocalDialogVisible">
		<template #header>
			<div>Завершение наработки:</div>
		</template>

		<template #default>
			<div
				v-if="getInOutModelData.length === 0"
				class="d-flex align-center justify-center"
			>
				<span>Завершенные наработки отсутствуют</span>
			</div>

			<v-simple-table v-else>
				<template v-slot:default>
					<thead>
						<tr>
							<th>Модель</th>
							<th>{{ isLocation ? "Артикль" : "Парт номер" }}</th>
							<th>
								{{
									isLocation
										? "Кол. продукции вход"
										: "Общее количество произведенного, шт"
								}}
							</th>

							<th>
								{{
									isLocation
										? "Кол. продукции выход"
										: "Общее количество годного, шт"
								}}
							</th>
							<th>Действие</th>
						</tr>
					</thead>

					<tbody>
						<tr v-for="model in getInOutModelData" :key="model.article_id">
							<td>
								<span
									v-if="model.data_model.related_model_id_point !== null"
									v-html="
										model.data_model.model +
										' <span style=\'color: green;\'>(' +
										model.data_model.related_model_id_point +
										')</span>'
									"
								></span>
								<span v-else>{{ model.data_model.model }}</span>
							</td>

							<td>{{ model.data_model.article }}</td>

							<td>
								<v-text-field
									v-model="model.in_value"
									outlined
									dense
									:label="
										isLocation
											? 'Количество продукции вход'
											: 'Общее количество произведенного, шт'
									"
									class="mt-5"
								></v-text-field>
							</td>

							<td>
								<v-text-field
									v-model="model.out_value"
									outlined
									dense
									:label="
										isLocation
											? 'Количество продукции выход'
											: 'Общее количество годного, шт'
									"
									class="mt-5"
								></v-text-field>
							</td>

							<td>
								<v-btn
									color="#2d2d2d"
									class="white--text mb-2"
									small
									@click="saveData(model)"
								>
									сохранить
								</v-btn>
							</td>
						</tr>
					</tbody>
				</template>
			</v-simple-table>
		</template>

		<template #footer>
			<v-btn
				class="white--text pt-3 pb-3"
				width="160px"
				style="background-color: #718896"
				@click="isLocalDialogVisible = false"
			>
				закрыть
			</v-btn>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { mapGetters } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	name: "CompleteWorkDialog",
	components: {
		BaseDialog,
	},
	props: {
		isCompleteWorkDialog: {
			type: Boolean,
			required: true,
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.isCompleteWorkDialog,
		}
	},

	computed: {
		...mapGetters("getModelWorkToFixWorkBatchStatus", [
			"getInOutModelData",
			"isLoading",
		]),
		...mapGetters("completeBatchInOut", ["getMessage"]),
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
	},

	watch: {
		isCompleteWorkDialog(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:isCompleteWorkDialog", newVal)
		},
	},

	methods: {
		async saveData(model) {
			try {
				await this.$store.dispatch("completeBatchInOut/completeBatchInOut", {
					areaId: this.$route.params.id,
					modelId: model.data_model.id,
					in_value: model.in_value,
					out_value: model.out_value,
				})
				this.$toast.success("Вход и выход успешно сохранен")
			} catch (error) {
				this.$toast.error("Ошибка сохранения входа и выхода")
			} finally {
				this.$store.dispatch(
					"getModelWorkToFixWorkBatchStatus/fetchModelWorkToFixWorkBatchStatus",
					{
						areaId: this.$route.params.id,
					}
				)
			}
		},
	},
}
</script>
