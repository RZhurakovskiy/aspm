<template>
	<div>
		<div
			v-if="isLoading"
			class="d-flex flex-column align-center"
			style="position: relative"
		>
			<v-skeleton-loader type="image" class="custom-skeleton" />
			<span class="loading-text">Загрузка, ожидайте...</span>
		</div>

		<!-- Основной контент -->
		<div v-else class="d-flex align-center justify-space-between">
			<div class="d-flex align-center" style="column-gap: 10px">
				<!-- Текущая модель -->
				<div>
					<div
						class="text-left"
						v-if="getInWorkModelData?.length === 0"
						id="tour-current-model-indicator"
					>
						<span>
							Нет моделей в наработке. <br />
							Начните наработку.
						</span>
					</div>

					<!-- Первая модель -->
					<div
						v-if="getInWorkModelData?.length > 0"
						class="text-left"
						id="tour-current-model-indicator"
					>
						<span>
							Текущая модель в наработке: <br />
							{{
								getInWorkModelData[0].data_model.model +
								', арт.' +
								getInWorkModelData[0].data_model.article
							}}
						</span>
					</div>

					<!-- Остальные модели (если есть) -->
					<div v-if="getInWorkModelData?.length > 1" class="text-left mt-1">
						<div
							v-for="(item, index) in getInWorkModelData.slice(1)"
							:key="item.id"
							class="mt-1"
						>
							{{ item.data_model.model + ', арт.' + item.data_model.article }}
						</div>
					</div>
				</div>

				<!-- Кнопки управления -->
				<div class="d-flex flex-column flex-sm-row">
					<div v-if="useProductionOutputDialog" class="flex-grow-1 ma-2">
						<v-card
							id="tour-start-develop-button"
							color="#718896"
							class="font-weight-bold white--text d-flex align-center justify-center cursor-pointer"
							height="40"
							width="200"
							@click="openProductionOutputDialog"
						>
							<span data-cy="production-output-btn">НАРАБОТКА</span>
						</v-card>
					</div>

					<div v-else-if="!hasCurrentBatch" class="flex-grow-1 ma-2">
						<v-card
							id="tour-start-develop-button"
							color="#718896"
							class="font-weight-bold white--text d-flex align-center justify-center cursor-pointer"
							height="40"
							width="200"
							:disabled="isStartDisabled || isLoading"
							:class="{ 'opacity-50': isStartDisabled || isLoading }"
							@click="startDevelop"
						>
							<span v-if="!isLoading" data-cy="start-develop-btn">
								НАЧАТЬ НАРАБОТКУ
							</span>
							<div v-else>
								<span class="mr-5">загрузка...</span>
								<v-progress-circular
									:size="20"
									:width="3"
									color="white"
									indeterminate
								/>
							</div>
						</v-card>
					</div>

					<div v-else class="flex-grow-1 ma-2">
						<v-card
							color="#2D2D2D"
							class="white--text d-flex align-center justify-center cursor-pointer"
							height="40"
							width="200"
							:disabled="isCompleteDisabled || isLoading"
							:class="{ 'opacity-50': isCompleteDisabled || isLoading }"
							@click="completeDevelop"
						>
							<span v-if="!isLoading" data-cy="complete-develop-btn">
								ЗАВЕРШИТЬ НАРАБОТКУ
							</span>
							<div v-else>
								<span class="mr-5 white--text">загрузка...</span>
								<v-progress-circular
									:size="20"
									:width="3"
									color="white"
									indeterminate
								/>
							</div>
						</v-card>
					</div>
				</div>

				<div v-if="!useProductionOutputDialog">
					<div v-if="getInNextModelData?.length === 0" class="text-left">
						<div class="font-weight-bold">
							Запланированные модели: <br />
							<div style="color: #718896">отсутствуют.</div>
						</div>
					</div>

					<div v-else class="text-left" id="tour-next-model-indicator">
						<span>
							Следующая модель в наработке: <br />
							{{
								getInNextModelData[0].data_model.model +
								', арт.' +
								getInNextModelData[0].data_model.article
							}}
						</span>
					</div>

					<div v-if="getInNextModelData?.length > 1" class="text-left mt-1">
						<div
							v-for="(item, index) in getInNextModelData.slice(1)"
							:key="item.id"
							class="mt-1"
						>
							{{ item.data_model.model + ', арт.' + item.data_model.article }}
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="d-flex mt-2" style="gap: 0 5px">
			<div>
				<!-- <v-card
					color="#2D2D2D"
					class="white--text d-flex align-center justify-center cursor-pointer"
					height="40"
					width="300"
					@click="isShowDialogSettings"
				>
					НАСТРОЙКИ
				</v-card> -->
			</div>

			<div>
				<v-card
					color="#2D2D2D"
					class="white--text d-flex align-center justify-center cursor-pointer"
					height="40"
					width="300"
					v-if="showCircleChangeButton"
					@click="showDialogСhangingСircle()"
				>
					СМЕНА КРУГА
				</v-card>
			</div>
		</div>

		<DialogProductionOutput
			v-if="useProductionOutputDialog"
			v-model="isProductionOutputDialogOpen"
		/>
	</div>
</template>

<script>
import { mapGetters } from 'vuex'
import DialogProductionOutput from "@/components/operator-workplace/DialogProductionOutput.vue"

export default {
	name: 'OperatingTimeControlPanel',
	components: {
		DialogProductionOutput,
	},

	props: {
		/**
		 * flag_18_way участка (из get_area_2_id_title).
		 * Нужен, пока нет наработки: model_work_2_fix_work_batch_status отдаёт shift_data: null.
		 */
		flag18WayFromArea: {
			type: Boolean,
			default: false,
		},
		useProductionOutputDialog: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
			isProductionOutputDialogOpen: false,
		}
	},

	computed: {
		...mapGetters('getModelWorkToFixWorkBatchStatus', [
			'getAllModelListData',
			'getInNextModelData',
			'getInWorkModelData',
			'getInOutModelData',
			'getShiftData',
			'getStatusinNext',
			'getStatusinWork',
			'isLoading',
			'getFlag18Way',
		]),

		hasCurrentBatch() {
			return this.getInWorkModelData?.length > 0
		},

		isStartDisabled() {
			return this.getStatusinNext === 0
		},

		isCompleteDisabled() {
			return !this.hasCurrentBatch
		},

		checkNextWorkBatchArticles() {
			return this.getInNextModelData?.length === 0
		},

		showCircleChangeButton() {
			return this.getFlag18Way || this.flag18WayFromArea
		},
	},

	methods: {
		// isShowDialogSettings() {
		// 	this.$emit('isShowDialogSettings')
		// },
		startDevelop() {
			this.$emit('start-develop')
		},
		completeDevelop() {
			this.$emit('complete-develop')
		},
		showDialogCompleteWorkModel() {
			this.$emit('show-dialog-complete-work-model')
		},
		openProductionOutputDialog() {
			this.isProductionOutputDialogOpen = true
		},
		showDialogСhangingСircle() {
			this.$emit('show-dialog-changing-circle')
		},
	},
}
</script>

<style scoped>
.custom-skeleton {
	width: 100%;
	height: 50px;
	border-radius: 8px;
}
.loading-text {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	font-size: 12px;
	color: #2d2d2d;
	font-weight: bold;
	z-index: 1;
}
</style>
