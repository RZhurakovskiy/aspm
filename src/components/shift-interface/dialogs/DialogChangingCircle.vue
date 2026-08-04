<template>
	<div class="text-caption">
		<v-dialog v-model="isLocalShowDialogChangingCircle">
			<v-card>
				<v-card-title
					style="background-color: #2d2d2d"
					class="text-subtitle-2 white--text text-center mb-2"
				>
					Смена круга
				</v-card-title>

				<v-card-text>
					<v-container fluid>
						<div class="d-flex align-center justify-space-between mb-2">
							<div
								style="
									background-color: #7c919e;
									border: 1px solid #d2d2d2;
									padding: 8px 12px;
									border-radius: 8px;
									height: 50px;
									color: #fff;
									display: flex;
									align-items: center;
									justify-content: center;
								"
							>
								<span class="text-subtitle-2 font-weight-bold">
									Выбранный круг: {{ currentCircle }}
								</span>
							</div>

							<div class="d-flex align-center">
								<div
									v-if="!readOnly && lastFormId && !isLoading"
									class="mr-2"
								>
									<v-card
										dark
										class="d-flex align-center cursor-pointer"
										color="#2d2d2d"
										width="350px"
										height="50px"
										@click="cancelLastForm"
									>
										<div class="d-flex align-center pl-4">
											<div class="mr-2">Последней формой выбрана:</div>
											<div class="font-weight-medium mr-2">
												Форма №{{ lastFormId }}
											</div>
										</div>

										<v-icon color="#F44336">mdi-cancel</v-icon>
									</v-card>
								</div>

								<div v-else-if="!readOnly && isLoading" class="mr-2">
									<v-progress-circular
										:size="30"
										:width="3"
										color="primary"
										indeterminate
									></v-progress-circular>
								</div>

								<div
									class="mr-2"
									v-else-if="
										!readOnly && isLastCircle && !isChoosingLastForm
									"
								>
									<v-card
										dark
										class="d-flex align-center justify-center cursor-pointer"
										color="#2d2d2d"
										width="300px"
										height="50px"
										@click="startChoosingLastForm"
									>
										указать номер последней формы
									</v-card>
								</div>

								<div
									class="mr-2"
									v-else-if="!readOnly && isChoosingLastForm"
								>
									<v-card
										dark
										class="d-flex align-center justify-center cursor-pointer"
										color="error"
										width="200px"
										height="50px"
										@click="cancelChoosing"
									>
										ОТМЕНИТЬ ВЫБОР
									</v-card>
								</div>

								<div
									style="
										background-color: #7c919e;
										border: 1px solid #d2d2d2;
										padding: 8px 12px;
										border-radius: 8px;
										color: #fff;
									"
								>
									<v-btn icon @click="prevCircle">
										<v-icon color="#fff">mdi-chevron-left</v-icon>
									</v-btn>
									<span class="font-weight-bold">Круг {{ currentCircle }}</span>
									<v-btn icon @click="nextCircle">
										<v-icon color="#fff">mdi-chevron-right</v-icon>
									</v-btn>
								</div>
							</div>
						</div>

						<v-divider class="mb-5"></v-divider>

						<div class="form-grid-container">
							<draggable
								:list="localForm"
								:animation="200"
								:disabled="readOnly"
								@start="dragStart"
								@end="dragEnd"
								@change="onDragChange"
								tag="div"
								class="form-grid"
								:filter="'.no-drag'"
								:preventOnFilter="false"
								:delayOnTouchOnly="true"
								:delay="120"
								:touchStartThreshold="5"
							>
								<div
									v-for="(item, index) in localForm"
									:key="readOnly ? 'snap-' + index : item.id"
									class="form-grid-item"
								>
									<v-card
										v-if="!isLoading"
										@click="handleFormClick(index)"
										@mouseenter="handleMouseEnter(index)"
										@mouseleave="handleMouseLeave"
										:style="{
											backgroundColor: getCardColor(item, index),
											transition: 'background-color 0.3s ease',
											willChange: 'background-color',
										}"
										:class="[
											'pa-4',
											'rounded-lg',
											'card-hover',
											{
												'drop-target':
													hoverId === index && dragSourceId !== index,
												'just-dropped': droppedId === index,
												'drag-source': dragSourceId === index,
												'hover-range':
													isChoosingLastForm && hoverIndex >= index,
											},
										]"
										class="card"
										:data-form-id="item.id"
										:data-form-index="index"
									>
										<div class="mb-2 d-flex justify-space-between align-center">
											<div
												class="font-weight-medium"
												:class="{
													'green-label':
														item.color === true ||
														(isChoosingLastForm && hoverIndex >= index),
												}"
												style="
													background-color: #2d2d2d;
													padding: 3px 7px;
													border-radius: 8px;
													color: #fff;
													display: flex;
													align-items: center;
													gap: 4px;
												"
											>
												<span>Форма №{{ item.id }}</span>
												<span
													v-if="item.value?.type"
													style="font-size: 0.8em; opacity: 0.8"
												>
													({{ item.value.type }})
												</span>
											</div>
											<v-btn
												v-if="!readOnly && !isChoosingLastForm"
												large
												icon
												color="#2d2d2d"
												class="no-drag"
												@click.stop="openFormEdit(index)"
												@touchend.stop.prevent="openFormEdit(index)"
												@pointerup.stop.prevent="openFormEdit(index)"
											>
												<v-icon>mdi-pencil</v-icon>
											</v-btn>
										</div>

										<div
											v-if="
												typeof item.value === 'object' && item.value !== null
											"
											class="mt-2"
										>
											<template v-if="item.value.type">
												<div class="font-weight-bold">
													Тип: {{ item.value.type }}
												</div>
												<div
													class="grey--text text--darken-1"
													v-if="item.value.type !== 'прочее'"
												>
													Модель: {{ item.value.model
													}}<template
														v-if="
															item.value.article != null &&
															item.value.article !== ''
														"
													>
														({{ item.value.article }})
													</template>
												</div>
											</template>
											<template v-else>
												<div class="font-weight-bold">
													Модель: {{ item.value.model }}
												</div>
												<div
													v-if="
														item.value.article != null &&
														item.value.article !== ''
													"
													class="grey--text text--darken-1"
												>
													Артикул: {{ item.value.article }}
												</div>
											</template>
										</div>

										<div
											v-else-if="isValueEmpty(item.value)"
											class="d-flex flex-column justify-center align-center h-100"
										>
											<v-icon medium color="grey lighten-1"
												>mdi-help-circle-outline</v-icon
											>
											<span
												class="font-weight-bold grey--text text--darken-2 mt-2"
												>Выберите модель</span
											>
										</div>

										<div v-else class="mt-2 font-weight-bold">
											Пропускная форма: {{ item.value }}
										</div>
									</v-card>

									<v-card v-else class="pa-4 rounded-lg" height="140px">
										<v-skeleton-loader
											type="list-item-two-line, actions"
											height="100%"
										></v-skeleton-loader>
									</v-card>
								</div>
							</draggable>
						</div>
					</v-container>
				</v-card-text>

				<v-card-actions class="d-flex justify-end pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						style="background-color: #2d2d2d"
						@click="closeDialog"
					>
						{{ readOnly ? 'ЗАКРЫТЬ' : 'ОТМЕНИТЬ' }}
					</v-btn>
					<v-btn
						v-if="!readOnly"
						class="white--text pt-3 pb-3"
						style="background-color: #7c919e"
						width="160px"
						:disabled="currentStatus"
						@click="saveChanges"
					>
						<span v-if="!currentStatus">сохранить</span>
						<span v-else>круг закрыт</span>
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-dialog v-model="isEditingForm" max-width="500">
			<v-card>
				<v-card-title
					style="background-color: #2d2d2d"
					class="text-subtitle-2 white--text text-center mb-2"
				>
					Выберите модель или укажите пропуск
				</v-card-title>
				<v-card-text>
					<v-radio-group v-model="selectedFormType">
						<v-radio
							color="#2d2d2d"
							label="Выбрать модель"
							value="model"
						></v-radio>
						<v-radio
							color="#2d2d2d"
							label="Пропускная форма"
							value="skip"
						></v-radio>
					</v-radio-group>

					<div v-if="selectedFormType === 'model'">
						<v-select
							label="Модель"
							:items="modelsForSelect"
							item-text="model"
							item-value="id"
							v-model="currentModel"
							solo
							dense
						></v-select>
					</div>

					<div v-else>
						<v-select
							label="Тип пропуска"
							:items="['настройка', 'переход', 'развитие', 'прочее']"
							v-model="skipType"
							solo
							dense
						></v-select>

						<div
							v-if="
								skipType === 'настройка' ||
								skipType === 'переход' ||
								skipType === 'развитие'
							"
							class="mt-4"
						>
							<v-select
								label="Модель"
								:items="modelsForSelect"
								item-text="model"
								item-value="id"
								v-model="currentModel"
								solo
								dense
							></v-select>
						</div>
					</div>
				</v-card-text>
				<v-card-actions>
					<v-btn1
						style="background-color: #2d2d2d"
						class="mr-2"
						dark
						@click="isEditingForm = false"
					>
						Отмена
					</v-btn1>
					<v-btn style="background-color: #7c919e" dark @click="saveForm">
						Сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import draggable from 'vuedraggable'

export default {
	components: {
		draggable,
	},

	props: {
		isShowDialogChangingCircle: Boolean,
		accentBackground: String,
		buttonCanselBackground: String,
		accentBackgroundColor: String,
		getNextWorkBatchArticlesAll: Array,
		getCircleMainData: [Array, Object],
		shiftIdAbc: String,
		modelsOptions: {
			type: Array,
			default: null,
		},
		/** Режим только просмотра (данные из snapshot, без правок и API смены круга) */
		readOnly: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
			isLocalShowDialogChangingCircle: this.isShowDialogChangingCircle,
			currentCircle: 1,
			localForm: [],
			dragSourceId: null,
			hoverId: null,
			droppedId: null,

			isEditingForm: false,
			selectedFormType: 'model',
			currentModel: null,
			skipType: null,
			skipModelId: null,
			boxNumber: null,

			isChoosingLastForm: false,
			hoverIndex: -1,

			isLoading: false,

			// Индекс последней выбранной формы, чтобы сохранять зелёную подсветку
			selectedLastIndex: -1,
		}
	},

	computed: {
		modelsForSelect() {
			if (Array.isArray(this.modelsOptions)) {
				return this.modelsOptions
			}
			const src =
				this.$store.getters['getModelWorkToFixWorkBatchStatus/getModelData']
			if (!Array.isArray(src)) return []
			return src.map(el => ({ id: el.id, model: el.model }))
		},
		currentStage() {
			const data = this.getCircleMainData
			const circle = this.currentCircle

			if (Array.isArray(data)) {
				if (data[circle]) return data[circle]
				if (data[circle - 1]) return data[circle - 1]
				if (
					data.length > 0 &&
					data[0] &&
					typeof data[0] === 'object' &&
					data[0][circle]
				) {
					return data[0][circle]
				}
				return null
			}

			if (data && typeof data === 'object') {
				return data[circle] || null
			}

			return null
		},
		currentForm() {
			const stage = this.currentStage
			return stage && Array.isArray(stage.form) ? stage.form : []
		},
		currentStatus() {
			const stage = this.currentStage
			return stage?.status ?? false
		},
		isLastCircle() {
			return this.currentCircle >= this.getMaxStage()
		},
		lastFormId() {
			return this.localForm.length > 0
				? this.localForm[this.localForm.length - 1]
				: null
		},
	},

	watch: {
		skipType(newVal) {
			if (this.selectedFormType === 'skip' && newVal === 'прочее') {
				this.currentModel = null
			}
		},
		isShowDialogChangingCircle(newVal) {
			this.isLocalShowDialogChangingCircle = newVal
		},
		isLocalShowDialogChangingCircle(newVal) {
			this.$emit('update:isShowDialogChangingCircle', newVal)
		},
		currentStage: {
			handler() {
				this.syncLocalForm()
			},
			immediate: true,
		},
	},

	methods: {
		isValueEmpty(value) {
			if (value === null) return true
			if (typeof value !== 'object') return false
		},
		startChoosingLastForm() {
			this.isChoosingLastForm = true
		},

		cancelChoosing() {
			this.isChoosingLastForm = false
			this.hoverIndex = -1
		},

		handleMouseEnter(index) {
			if (this.isChoosingLastForm) {
				this.hoverIndex = index
			}
		},
		handleMouseLeave() {
			if (this.isChoosingLastForm) {
				this.hoverIndex = -1
			}
		},

		async handleFormClick(index) {
			if (this.readOnly) {
				return
			}
			if (this.isChoosingLastForm) {
				this.isChoosingLastForm = false
				this.hoverIndex = -1

				// Сохраняем выделение диапазона до выбранной карточки
				this.selectedLastIndex = index

				const payload = {
					shift_id: this.shiftIdAbc,
					stage: this.currentCircle,
					box_index: index,
				}

				this.isLoading = true
				try {
					await httpServer.post('master_workplace/insert_end_form', payload)
					await this.$emit('refreshCircleData')
				} catch (error) {
					console.error('Ошибка при установке последней формы:', error)
				} finally {
					this.isLoading = false
				}
			}
		},

		async cancelLastForm() {
			if (this.readOnly) {
				return
			}
			this.isLoading = true
			try {
				await httpServer.post('master_workplace/delete_end_form', {
					shift_id: this.shiftIdAbc,
					stage: this.currentCircle,
				})
				await this.$emit('refreshCircleData')
				// Сбрасываем сохранённое выделение после отмены
				this.selectedLastIndex = -1
			} catch (error) {
				console.error('Ошибка при отмене последней формы:', error)
			} finally {
				this.isLoading = false
			}
		},

		closeDialog() {
			this.isLocalShowDialogChangingCircle = false
			this.isChoosingLastForm = false
			this.hoverIndex = -1
		},

		resetFormFields() {
			this.selectedFormType = 'model'
			this.currentModel = null
			this.skipType = null
			this.skipModelId = null
			this.boxNumber = null
			this.isEditingForm = false
		},

		syncLocalForm() {
			const base = this.currentForm
			this.localForm = Array.isArray(base)
				? JSON.parse(JSON.stringify(base))
				: []
			this.dragSourceId = null
			this.hoverId = null
			this.droppedId = null
		},

		openFormEdit(index) {
			if (this.readOnly) {
				return
			}
			this.boxNumber = this.localForm[index].id
			this.isEditingForm = true
		},

		saveForm() {
			if (this.selectedFormType === 'model') {
				if (!this.currentModel) {
					this.$toast.error('Выберите модель')
					return
				}
				this.$emit(
					'saveForm',
					this.currentCircle,
					this.boxNumber,
					this.currentModel,
					this.skipType
				)
				this.resetFormFields()
				return
			}

			if (!this.skipType) {
				this.$toast.error('Выберите тип пропуска')
				return
			}

			if (this.skipType === 'настройка' || this.skipType === 'переход') {
				if (!this.currentModel) {
					this.$toast.error('Выберите модель для выбранного типа пропуска')
					return
				}
			}

			this.$emit(
				'saveForm',
				this.currentCircle,
				this.boxNumber,
				this.currentModel,
				this.skipType
			)
			this.resetFormFields()
		},

		prevCircle() {
			if (this.currentCircle > 1) {
				this.currentCircle--
				this.syncLocalForm()
			}
		},
		nextCircle() {
			const maxStage = this.getMaxStage()
			if (this.currentCircle < maxStage) {
				this.currentCircle++
				this.syncLocalForm()
			}
		},

		getMaxStage() {
			const data = this.getCircleMainData
			if (Array.isArray(data)) {
				if (
					data.length > 0 &&
					data[0] &&
					typeof data[0] === 'object' &&
					!('stage' in data[0])
				) {
					return Object.keys(data[0]).length
				}
				return data.length
			}
			if (data && typeof data === 'object') {
				return Object.keys(data).length
			}
			return 0
		},

		dragStart(event) {
			this.dragSourceId = event.oldIndex
		},
		dragEnd() {
			this.dragSourceId = null
			this.hoverId = null
		},
		async onDragChange(event) {
			if (this.readOnly) {
				return
			}
			if (event.moved) {
				const { oldIndex, newIndex } = event.moved
				this.droppedId = newIndex

				await this.savePositionToAPI(oldIndex, newIndex)

				this.$emit('reorderForm', this.currentCircle, this.localForm)

				setTimeout(() => {
					this.droppedId = null
				}, 800)
			}
		},

		saveChanges() {
			if (this.currentStatus) return
			this.$emit('saveChanges', this.currentCircle)
			this.closeDialog()
		},

		async savePositionToAPI(lastIndex, newIndex) {
			if (this.readOnly) {
				return
			}
			try {
				const payload = {
					shift_id: this.shiftIdAbc,
					stage: this.currentCircle,
					last_index: lastIndex,
					new_index: newIndex,
				}

				const response = await httpServer.post(
					'/master_workplace/edit_position_circle',
					payload
				)
				this.$toast.success(response.data.message)
				this.$emit('refreshCircleData')
			} catch (error) {
				this.$toast.error('Ошибка обновления позиции формы')
			}
		},

		getCardColor(item, index) {
			if (item.value === null) return '#f9f9f9'

			const isHoverInRange = this.isChoosingLastForm && this.hoverIndex >= index
			const isColorTrue = item.color === true
			const isSelectedRange = this.selectedLastIndex >= index

			if (isSelectedRange || isColorTrue) {
				return '#c8e6c9'
			}

			if (this.isChoosingLastForm && isHoverInRange) {
				return '#C8E6C9'
			}

			// Обработка пропусков по типу
			if (typeof item.value === 'object' && item.value !== null) {
				const type = item.value.type?.toLowerCase()
				if (type === 'настройка') return '#EFD9B9'
				if (type === 'переход') return '#F3F6C5'
				if (type === 'развитие') return '#ddc3e0'
				if (type === 'прочее') return '#E2E2E2'

				return '#C5DBDD' // обычная модель
			}

			if (typeof item.value === 'string') {
				const type = item.value.toLowerCase()
				if (type === 'настройка') return '#EFD9B9'
				if (type === 'переход') return '#F3F6C5'
				if (type === 'развитие') return '#ddc3e0'
				if (type === 'прочее') return '#E2E2E2'
				return '#C5DBDD'
			}

			return '#C5DBDD'
		},
	},
}
</script>

<style scoped>
.form-grid-container {
	width: 100%;
	padding: 8px 0;
}

.card {
	width: 360px;
	box-sizing: border-box;
	padding: 12px;
	height: 180px;
}

.form-grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
	gap: 20px;
	width: 100%;
	overflow-x: auto;
	scroll-behavior: smooth;
}
@media (max-width: 1048px) {
	.form-grid {
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
	}
}
.card-hover {
	transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.card-hover:hover {
	transform: translateY(-2px);
	box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
}

.drag-source {
	opacity: 0.85;
	outline: 2px dashed #9e9e9e;
}

.drop-target {
	outline: 2px solid #2d2d2d;
	box-shadow: inset 0 0 0 2px #2d2d2d;
}

.just-dropped {
	animation: flash 0.8s ease;
}

@keyframes flash {
	0% {
		box-shadow: 0 0 0 0 rgba(45, 45, 45, 0);
	}
	30% {
		box-shadow: 0 0 0 4px rgba(45, 45, 45, 0.25);
	}
	100% {
		box-shadow: 0 0 0 0 rgba(45, 45, 45, 0);
	}
}

.hover-range {
	background-color: #c8e6c9 !important;
	box-shadow: inset 0 0 0 2px #4caf50;
}

.green-label {
	box-shadow: 0 0 0 2px #4caf50 inset;
}
</style>
