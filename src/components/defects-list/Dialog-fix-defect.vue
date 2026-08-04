<template>
	<v-dialog
		v-model="localIsShowDialogFixDefect"
		@click:outside="closeFixDefectDialog"
		persistent
	>
		<v-card>
			<v-skeleton-loader
				v-if="isLoading"
				type="card"
				class="skeleton-loader"
			></v-skeleton-loader>

			<div v-else>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="white--text mb-3 d-flex justify-space-between align-center"
				>
					<span class="text-subtitle-1">Фиксирование брака</span>
					<v-icon color="white" @click="closeFixDefectDialog">mdi-close</v-icon>
				</v-card-title>

				<v-card-text>
					<template v-if="!flagOneWay">
						<v-row>
							<v-col v-for="item in arrayBuff" :key="item.status">
								<v-card
									class="d-flex align-center justify-center text-center white--text pa-3 text-uppercase text-caption"
									height="100%"
									:style="{
										backgroundColor: isSelected(item)
											? selectedColor
											: cardBackground,
									}"
									@click="selectCard(item)"
									style="cursor: pointer"
								>
									<span
										:style="{ color: isSelected(item) ? 'black' : 'white' }"
										>{{ item.title }}</span
									>
								</v-card>
							</v-col>
						</v-row>

						<v-divider class="mt-5 mb-5"></v-divider>
					</template>

					<div v-if="masterCurrentBatch.length > 1">
						<span>Выбор модели и артикля для брака:</span>
						<v-row class="flex-wrap mt-2" dense>
							<v-col
								v-for="(item, index) in masterCurrentBatch"
								:key="index"
								cols="12"
								sm="6"
								md="4"
								lg="3"
							>
								<v-card
									class="pa-2 font-weight-bold text-caption d-flex flex-column justify-space-between"
									:color="isSelectedModel(item) ? selectedColor : '#D1D1D1'"
									@click="selectCardModel(item)"
									height="60"
									style="cursor: pointer"
								>
									<p class="ma-0" style="line-height: 1.2">
										Модель: {{ item.data_model?.model || item.model }}
									</p>
									<p class="ma-0" style="line-height: 1.8">
										Артикль: {{ item.data_model?.article || item.article }}
									</p>
								</v-card>
							</v-col>
						</v-row>
					</div>
					<div v-else-if="masterCurrentBatch.length === 1" class="text-caption">
						<span>Модель и артикль для брака:</span>
						<v-card class="pa-2 mt-2" color="#E8F5E8">
							<p class="ma-0" style="line-height: 1.2">
								<strong>Модель:</strong>
								{{
									masterCurrentBatch[0].data_model?.model ||
									masterCurrentBatch[0].model
								}}
							</p>
							<p class="ma-0" style="line-height: 1.8">
								<strong>Артикль:</strong>
								{{
									masterCurrentBatch[0].data_model?.article ||
									masterCurrentBatch[0].article
								}}
							</p>
						</v-card>
					</div>
				</v-card-text>

				<v-card-actions
					v-if="defectsListTwoLevel.length === 0"
					class="d-flex justify-center pt-4 pb-4"
				>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="closeFixDefectDialog"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="
							completeFixDefect(
								flagOneWay
									? 'current'
									: selectedCard?.status === 'previous'
									? 'previous'
									: 'current',
								selectedCardDefect
							)
						"
						:disabled="!isDefectActive"
					>
						Сохранить
					</v-btn>
				</v-card-actions>
			</div>
		</v-card>
	</v-dialog>
</template>

<script>
export default {
	name: "FixDefectDialog",
	props: {
		isShowDialogFixDefect: Boolean,
		accentBackgroundColor: String,
		cardBackground: String,
		buttonCanselBackground: String,
		accentBackground: String,
		flagOneWay: Boolean,
		arrayBuff: Array,
		masterCurrentBatch: Array,
		defectsListTwoLevel: Array,
		externalDefectItem: Object,
	},

	data() {
		return {
			selectedColor: "#C8E6C9",
			selectedCard: null,
			selectedCardModel: null,
			selectedColorDefect: "#C8E6C9",
			selectedCardDefect: null,
			localIsShowDialogFixDefect: this.isShowDialogFixDefect,
			isLoading: false,
		}
	},

	watch: {
		isShowDialogFixDefect(newVal) {
			this.localIsShowDialogFixDefect = newVal

			if (newVal) {
				this.isLoading = true
				setTimeout(() => {
					this.isLoading = false
				}, 300)

				this.selectedCard = this.arrayBuff?.[0] || null
				// Автоматически выбираем единственную модель, но оставляем подтверждение пользователю
				this.selectedCardModel = this.masterCurrentBatch?.[0] || null
				this.selectedCardDefect =
					this.defectsListTwoLevel.length === 1
						? this.defectsListTwoLevel[0]
						: null
			}
		},
		localIsShowDialogFixDefect(newVal) {
			if (!newVal) {
				this.clearSelection()
			}
			this.$emit("update:isShowDialogFixDefect", newVal)
		},
		arrayBuff(newVal) {
			if (!this.selectedCard && newVal.length > 0) {
				this.selectedCard = newVal[0]
			}
		},
		masterCurrentBatch(newVal) {
			if (!this.selectedCardModel && newVal.length > 0) {
				this.selectedCardModel = newVal[0]
			}
		},
		defectsListTwoLevel(newVal) {
			if (!this.selectedCardDefect && newVal.length === 1) {
				this.selectedCardDefect = newVal[0]
			}
		},
	},

	methods: {
		selectCard(item) {
			this.selectedCard = this.selectedCard === item ? null : item
		},
		isSelected(item) {
			return this.selectedCard === item
		},

		selectCardModel(item) {
			this.selectedCardModel = this.selectedCardModel === item ? null : item
		},
		isSelectedModel(item) {
			return this.selectedCardModel === item
		},

		selectCardDefect(defectOneLevel) {
			this.selectedCardDefect =
				this.selectedCardDefect === defectOneLevel ? null : defectOneLevel
		},
		isSelectedDefect(defectOneLevel) {
			return this.selectedCardDefect === defectOneLevel
		},

		/**
		 * @description Выбор дефекта и автоматическая фиксация, если есть дефекты второго уровня
		 */
		handleSelectDefect(defectOneLevel) {
			this.selectCardDefect(defectOneLevel)

			if (
				this.defectsListTwoLevel.length > 0 &&
				this.selectedCardDefect &&
				this.selectedCard &&
				this.selectedCardModel
			) {
				const typeArea =
					this.selectedCard.status === "current" ? "current" : "previous"
				this.completeFixDefect(typeArea, this.selectedCardDefect)
			}
		},

		completeFixDefect(typeArea, defectItem) {
			if (!typeArea || !defectItem) {
				if (!this.externalDefectItem) {
					this.$toast.error("Заполните все поля")
					return
				}
				defectItem = this.externalDefectItem
			}

			const selectedModel =
				this.selectedCardModel ||
				(this.masterCurrentBatch.length === 1
					? this.masterCurrentBatch[0]
					: null)

			if (!selectedModel) {
				this.$toast.error("Выберите модель")
				return
			}

			this.$emit("complete-fix-defect", typeArea, defectItem, selectedModel)
			this.closeFixDefectDialog()
		},

		closeFixDefectDialog() {
			this.localIsShowDialogFixDefect = false
		},

		clearSelection() {
			this.selectedCard = null
			this.selectedCardModel = null
			this.selectedCardDefect = null
		},
	},

	computed: {
		isDefectActive() {
			const hasModel =
				this.selectedCardModel !== null || this.masterCurrentBatch.length === 1
			return (
				(this.flagOneWay || this.selectedCard !== null) &&
				hasModel &&
				(this.defectsListTwoLevel.length === 0 ||
					this.selectedCardDefect !== null)
			)
		},
	},
}
</script>

<style scoped>
.skeleton-loader {
	margin: 16px;
}
</style>
