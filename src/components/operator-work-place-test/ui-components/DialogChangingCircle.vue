<template>
	<div class="text-caption">
		<!-- Основной диалог: Смена круга -->
		<BaseDialog
			:value="isLocalShowDialogChangingCircle"
			@input="val => (isLocalShowDialogChangingCircle = val)"
		>
			<template #header>
				<div
					class="d-flex align-center justify-space-between"
					style="width: 100%"
				>
					<span>Смена круга</span>

					<v-btn icon small color="#fff" @click.stop="startTourInsideModal">
						<v-icon>mdi-map</v-icon>
					</v-btn>
				</div>
			</template>

			<template #default>
				<v-container fluid class="pa-4">
					<div class="d-flex align-center justify-space-between mb-2">
						<div
							:style="{
								backgroundColor:
									(currentStage && currentStage.status_dt_setting === true)
										? '#8E24AA'
										: (currentStage && currentStage.status_tansition_burn === true)
											? '#FB8C00'
											: (currentStage && currentStage.status_mt === true)
												? 'red'
												: '#7c919e'
							}"
							style="
								border: 1px solid #d2d2d2;
								padding: 8px 12px;
								border-radius: 8px;
								height: 50px;
								color: #fff;
								display: flex;
								align-items: center;
								justify-content: center;
							"
							id="tour-selected-circle"
						>
							<div class="text-subtitle-2 font-weight-bold">
								<span>
  {{
                    (currentStage && currentStage.status_btn_mt_end)
                        ? 'Действие активно'
                        : (currentStage && currentStage.status_dt_setting)
                            ? 'Круг настройки'
                            : (currentStage && currentStage.status_tansition_burn)
                                ? 'Круг вжигания'
                                : (currentStage && currentStage.status_mt)
                                    ? 'Аварийный круг'
                                    : ('Круг ' + currentCircle)
                  }}
</span>
							</div>
						</div>

						<div class="d-flex align-center">
							<v-card
								dark
								class="d-flex align-center cursor-pointer mr-2 d-flex align-center justify-center"
								color="#7c919e"
								width="250px"
								height="50px"
								:disabled="isCurrentStageLocked"
								:style="currentStatus ? 'pointer-events: none; cursor: default; opacity: 0.7;' : ''"
								@click="saveChanges"
								id="tour-accident-button"
								:ripple="false"
							>
								<v-btn class="ml-2 white--text" text>
									<span v-if="!currentStatus">{{
										lastFormId ? 'Завершить наработку' : 'добавить круг'
									}}</span>
									<span v-else>круг закрыт</span>
								</v-btn>
							</v-card>

              <div
                v-if="
                  currentStage?.status_btn_mt_start &&
                  !isAccidentStarted &&
                  !lastFormId &&
                  !isCurrentStageLocked &&
                  isLastTwoCircles
                "
              >
                <v-card
                    dark
                    class="d-flex align-center cursor-pointer mr-2 d-flex align-center justify-center"
                    color="#F54F43"
                    width="200px"
                    height="50px"
                    @click="openActionDialog"
                    id="tour-action-button"
                    :ripple="false"
                >
                  Действие
                </v-card>
              </div>


              <!-- Кнопка отмены начала аварии -->
							<div v-if="isAccidentStarted && !currentStage?.status_btn_mt_end">
								<v-card
									dark
									class="d-flex align-center cursor-pointer mr-2 d-flex align-center justify-center"
									color="#FF9800"
									width="200px"
									height="50px"
									@click="cancelAccidentStart"
									:ripple="false"
								>
                  Отменить {{ actionNameAcc }}
								</v-card>
							</div>

							<!-- Кнопки завершения и отмены аварии -->
							<div
								v-if="currentStage?.status_btn_mt_end"
								class="d-flex align-center"
							>
								<v-card
									dark
									class="d-flex align-center cursor-pointer mr-2 d-flex align-center justify-center"
									color="#FF9800"
									width="200px"
									height="50px"
									@click="cancelAction"
									:ripple="false"
								>
                  Отмена {{ actionNameGen }}
								</v-card>

								<v-card
									dark
									class="d-flex align-center cursor-pointer mr-2 d-flex align-center justify-center"
									color="#4CAF50"
									width="200px"
									height="50px"
									@click="endAccident"
									id="tour-end-repair-button"
									:ripple="false"
									v-if="isAllowedEndAction"
								>
                  Завершить {{ endActionName }}
								</v-card>
							</div>

							<div v-if="lastFormId && !isLoading" class="mr-2">
								<v-card
									dark
									class="d-flex align-center cursor-pointer"
									color="#2d2d2d"
									width="350px"
									height="50px"
									@click="cancelLastForm"
									:ripple="false"
								>
									<div class="d-flex align-center pl-4">
										<div class="mr-2">Последней формой выбрана</div>
										<div class="font-weight-medium mr-2">
											Форма №{{ lastFormId }}
										</div>
									</div>

									<v-icon color="#F44336">mdi-cancel</v-icon>
								</v-card>
							</div>

							<div v-else-if="isLoading" class="mr-2">
								<v-progress-circular
									:size="30"
									:width="3"
									color="primary"
									indeterminate
								></v-progress-circular>
							</div>

							<div class="mr-2" v-else-if="isLastCircle && !isChoosingLastForm">
								<v-card
									dark
									class="d-flex align-center justify-center cursor-pointer"
									color="#2d2d2d"
									width="300px"
									height="50px"
									@click="startChoosingLastForm"
									id="tour-select-last-form"
									:ripple="false"
								>
									указать номер последней формы
								</v-card>
							</div>

							<div class="mr-2" v-else-if="isChoosingLastForm">
								<v-card
									dark
									class="d-flex align-center justify-center cursor-pointer"
									color="error"
									width="200px"
									height="50px"
									@click="cancelChoosing"
									:ripple="false"
								>
									ОТМЕНИТЬ ВЫБОР
								</v-card>
							</div>

							<div class="mr-2" v-if="canDeleteCircle">
								<v-card
									dark
									class="d-flex align-center justify-center cursor-pointer"
									color="error"
									width="180px"
									height="50px"
									@click="deleteCircle"
									:ripple="false"
								>
									<v-icon small class="mr-1">mdi-delete</v-icon>
									Удалить круг
								</v-card>
							</div>

							<div
								id="tour-switching-circle"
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

					<div
						class="form-grid-container"
						:class="{
							'locked-stage-container':
								isCurrentStageLocked &&
								(!isPartialLockedStage ||
									(firstColorMtIndex !== null && firstColorMtIndex <= 0)),
						}"
						id="tour-form-grid"
						:style="{
							borderRadius: '8px',
							padding: isSelectingAccidentForm ? '4px' : '8px 0',
							backgroundColor: isSelectingAccidentForm
								? 'rgba(244, 67, 54, 0.1)'
								: 'transparent',
						}"
					>
						<draggable
							:list="localForm"
							:animation="200"
							@start="dragStart"
							@end="dragEnd"
							:move="onDragMove"
							@change="onDragChange"
							tag="div"
							class="form-grid"
							:disabled="isCurrentStageLocked && !isPartialLockedStage"
						>
							<div
								v-for="(item, index) in localForm"
								:key="item.id"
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
										{
											'drop-target':
												hoverId === index && dragSourceId !== index,
											'just-dropped': droppedId === index,
											'drag-source': dragSourceId === index,
											'hover-range': isChoosingLastForm && hoverIndex >= index,
											'accident-form':
												isSelectingAccidentForm && accidentFormIndex === index,
											'locked-stage-bg':
												isCurrentStageLocked &&
												(!isPartialLockedStage || index >= firstColorMtIndex),
										},
									]"
									class="card"
									:data-form-id="item.id"
									:data-form-index="index"
									:ripple="false"
								>
									<div class="mb-2 d-flex justify-space-between align-center">
										<div
											class="font-weight-medium"
											:class="{
												'green-label':
													item.color_end === true ||
													(isChoosingLastForm && hoverIndex >= index),
												'color-start-label': item.color_start === true,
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
											v-if="canEditForm(index)"
											large
											icon
											color="#2d2d2d"
											id="tour-edit-form-button"
											@click.stop="openFormEdit(index)"
										>
											<v-icon>mdi-pencil</v-icon>
										</v-btn>
									</div>

									<div
										v-if="typeof item.value === 'object' && item.value !== null"
										class="mt-2"
										id="tour-form-information"
									>
										<template v-if="item.value.type">
											<div class="font-weight-bold">
												Тип: {{ item.value.type }}
											</div>
											<div
												class="grey--text text--darken-1"
												v-if="item.value.type !== 'прочее'"
											>
												Название рецепта: {{ skipFormDisplayRecipeName(item) }}
												<span v-if="item.value.article"> ({{ item.value.article }})</span>
											</div>
										</template>
										<template v-else>
											<div class="font-weight-bold">
												Модель: {{ item.value.model }}
											</div>
											<div class="grey--text text--darken-1">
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
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						class="white--text"
						style="background-color: #2d2d2d"
						@click="closeDialog"
					>
            ОТМЕНИТЬ
					</v-btn>
				</div>
			</template>
		</BaseDialog>

		<!-- Диалог редактирования только пропускных форм -->
		<BaseDialog
			:value="isEditingForm"
			@input="val => (isEditingForm = val)"
			:width="500"
			:max-width="'95%'"
		>
			<template #header>
				<div
					style="background-color: #2d2d2d"
					class="text-subtitle-2 white--text text-center py-3"
				>
					{{ readOnly ? 'Редактирование типа пропуска' : 'Редактирование пропуска' }}
				</div>
			</template>

			<template #default>
				<div class="pa-4" v-if="readOnly">
					<v-select
						label="Тип пропуска"
						:items="['настройка', 'переход', 'развитие', 'прочее']"
						v-model="skipType"
						solo
						dense
					></v-select>
					<div
						v-if="skipTypeViewShowsModel"
						class="mt-4"
					>
						<div class="text-body-2 grey--text text--darken-1 mb-1">
							Модель
						</div>
						<div class="text-body-1 font-weight-medium">
							{{ editingSkipRecipeDisplay }}
						</div>
						<div
							v-if="editingSkipArticle"
							class="text-body-2 grey--text text--darken-1 mt-2"
						>
							Артикул: {{ editingSkipArticle }}
						</div>
						<div class="text-caption grey--text mt-2">
							Модель не редактируется.
						</div>
					</div>
				</div>
				<div class="pa-4" v-else>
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
							label="Название рецепта"
							:items="modelsForSelectDisplay"
							item-text="display"
							item-value="id"
							v-model="currentModel"
							solo
							dense
						></v-select>
						<div
							v-if="useRecipeFromSettingsForSkip && circleRecipeTitle && !currentModel"
							class="text-body-2 mt-2"
						>
							Рецепт ({{ circleRecipeTitle }}): укажите в справочнике соответствующую
							модель или загрузите настройки скорости (forms_title).
						</div>
						<div class="text-caption grey--text mt-1">
							{{
								useRecipeFromSettingsForSkip
									? 'В копии интерфейса рецепт — из forms_title по номеру круга; id для сохранения подбирается по названию в справочнике.'
									: 'Показывается подпись круга из настроек (forms_title), если совпадает с моделью; иначе — название модели из справочника. Подбор по подписи или по первой форме «серии» в круге.'
							}}
						</div>
					</div>
				</div>
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						style="background-color: #2d2d2d"
						class="mr-2"
						dark
						@click="isEditingForm = false"
					>
						Отмена
					</v-btn>
					<v-btn
						style="background-color: #7c919e"
						dark
						@click="saveForm"
					>
						Сохранить
					</v-btn>
				</div>
			</template>
		</BaseDialog>

    <!-- Диалог "Действие" -->
    <BaseDialog
        :value="showActionDialog"
        @input="val => (showActionDialog = val)"
        :width="420"
        :max-width="'95%'"
    >
      <template #header>
        <div
            style="background-color: #2d2d2d"
            class="text-subtitle-2 white--text text-center py-3"
        >
          Действие
        </div>
      </template>

      <template #default>
        <div class="pa-4 d-flex flex-column" style="gap: 12px;">
          <v-btn
              dark
              style="background-color:#F54F43"
              @click="chooseAction('accident')"
          >
            Авария
          </v-btn>

          <v-btn
              dark
              style="background-color:#7c919e"
              @click="chooseAction('setup')"
          >
            Настройка
          </v-btn>

          <v-btn
              dark
              style="background-color:#607D8B"
              @click="chooseAction('burn_transition')"
          >
            Переход вжигание
          </v-btn>
        </div>
      </template>

      <template #footer>
        <div class="d-flex justify-end pa-4">
          <v-btn dark style="background-color:#2d2d2d" @click="showActionDialog = false">
            Отмена
          </v-btn>
        </div>
      </template>
    </BaseDialog>


    <!-- Диалог ввода времени аварии -->
		<BaseDialog
			:value="showAccidentTimeDialog"
			@input="val => (showAccidentTimeDialog = val)"
			:width="400"
			:max-width="'95%'"
		>
			<template #header>
				<div
					style="background-color: #2d2d2d"
					class="text-subtitle-2 white--text text-center py-3"
				>
					{{ accidentDialogTitle }}
				</div>
			</template>

			<template #default>
				<div class="pa-4">
					<v-text-field
						v-model="accidentTime"
						label="Введите время (HH:MM)"
						placeholder="Например: 14:30"
						persistent-hint
						hint="Формат: ЧЧ:ММ (24-часовой)"
						outlined
						dense
						@input="applyTimeMask"
						@keydown="handleKeydown"
						maxlength="5"
					></v-text-field>
				</div>
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						style="background-color: #2d2d2d; margin-right: 10px"
						dark
						@click="showAccidentTimeDialog = false"
					>
						Отмена
					</v-btn>
					<v-btn
						style="background-color: #7c919e"
						dark
						@click="saveAccidentTime"
					>
						Сохранить
					</v-btn>
				</div>
			</template>
		</BaseDialog>

		<BaseDialog
			:value="isShowDeleteCircleConfirm"
			@input="val => (isShowDeleteCircleConfirm = val)"
			:width="400"
			:max-width="'95%'"
		>
			<template #header>
				<div
					style="background-color: #2d2d2d"
					class="text-subtitle-2 white--text text-center py-3"
				>
					Удаление круга
				</div>
			</template>

			<template #default>
				<div class="pa-4">Удалить последний круг?</div>
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						style="background-color: #2d2d2d; margin-right: 10px"
						dark
						@click="isShowDeleteCircleConfirm = false"
					>
						Отмена
					</v-btn>
					<v-btn color="error" dark @click="confirmDeleteCircle">
						Удалить
					</v-btn>
				</div>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import BaseDialog from '@/components/base-components/BaseDialog.vue'
import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'
import draggable from 'vuedraggable'
import { mapGetters } from 'vuex'

/**
 * Компонент модального окна для управления "кругами" (этапами) производственного процесса.
 * Позволяет:
 * - Переключаться между кругами (этапами),
 * - Редактировать формы (модели или пропуски) внутри круга,
 * - Перетаскивать формы для изменения порядка,
 * - Указывать последнюю форму в круге (для завершения этапа),
 * - Управлять авариями (начало, завершение, отмена ремонта).
 *
 * @component
 */

export default {
	components: {
		BaseDialog,
		draggable,
	},

	props: {
		isShowDialogChangingCircle: Boolean,
		accentBackground: String,
		buttonCanselBackground: String,
		accentBackgroundColor: String,
		getNextWorkBatchArticlesAll: Array,

		shiftIdAbc: String,
		modelsOptions: {
			type: Array,
			default: null,
		},
		/**
		 * Копия интерфейса / BRL4-снимок: у пропуска часто `id: null` — в карточке и при подборе
		 * в первую очередь показывать и использовать подпись круга из настроек (`forms_title`), напр. Toy_LandCr2008.
		 */
		useRecipeFromSettingsForSkip: {
			type: Boolean,
			default: false,
		},
		/**
		 * Копия интерфейса (ShiftInterfaceCopy): тип пропуска можно сменить; модель только
		 * для чтения (как на карточке), без селекта.
		 */
		readOnly: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
      actionStartIndex: null,  // выбранная форма старта (индекс)
      actionEndIndex: null,    // выбранная форма конца (индекс)
      isActionPickingStart: false,
      isActionPickingEnd: false,
			isLocalShowDialogChangingCircle: this.isShowDialogChangingCircle,
			currentCircle: 1,
			isShowDeleteCircleConfirm: false,
			localForm: [],
			dragSourceId: null,
			hoverId: null,
			droppedId: null,
      showActionDialog: false,
      selectedActionType: null,
			isEditingForm: false,
			editingFormIndex: -1,
			selectedFormType: 'skip',
			currentModel: null,
			skipType: null,
			skipModelId: null,
			boxNumber: null,

			isChoosingLastForm: false,
			hoverIndex: -1,

			isLoading: false,
			selectedLastIndex: -1,

			// Поля для аварии
			showAccidentTimeDialog: false,
			accidentTime: '',
			isSelectingAccidentForm: false,
			accidentFormIndex: null,
			accidentMode: null, // 'start', 'end', 'cancel'
			isAccidentStarted: false, // флаг для отслеживания начала аварии
		}
	},

	computed: {
		...mapGetters('getCircleIteration', ['getCircleMainData']),
		...mapGetters('getSettingsFormSpeed', ['getFormsTitle']),

    isHistoricalCircleLocked() {
      return this.currentStage && this.currentStage.status_mt === true
    },
    activeAction() {
      const data = this.getCircleMainData
      if (!data) return null

      const stages = Array.isArray(data) ? data : Object.values(data)

      // ИЩЕМ ТОЛЬКО АКТИВНОЕ (а не историческое)
      const found = stages.find(s =>
              s?.status_btn_mt_end === true
          // если для setup/burn появятся такие же “btn_end” флаги — добавишь сюда
      )

      if (!found) return null

      if (found.status_dt_setting) return { type: 'setup', stage: found.stage }
      if (found.status_tansition_burn) return { type: 'burn_transition', stage: found.stage }
      return { type: 'accident', stage: found.stage }
    }
    ,



    activeActionStage() {
      return this.activeAction?.stage ?? null
    },

    actionNameGen() {
      const t = this.currentActiveActionType || this.selectedActionType
      if (t === 'setup') return 'настройки'
      if (t === 'burn_transition') return 'перехода (вжигание)'
      return 'аварии'
    },
    actionNameAcc() {
      const t = this.currentActiveActionType || this.selectedActionType
      if (t === 'setup') return 'настройку'
      if (t === 'burn_transition') return 'переход (вжигание)'
      return 'аварию'
    },



    endActionName() {
      const t = this.effectiveActionType
      if (t === 'setup') return 'настройку'
      if (t === 'burn_transition') return 'переход (вжигание)'
      return 'ремонт'
    },

		isCurrentStageLocked() {
      const stage = this.currentStage || {}
      const v = stage.status_block
      return v === true || v === 1 || v === 't' || v === 'true'
    },
		isPartialLockedStage() {
			return (
				this.isCurrentStageLocked &&
				this.firstColorMtIndex !== null &&
				this.firstColorMtIndex >= 0
			)
		},
		firstColorMtIndex() {
			const form = this.currentForm
			if (!Array.isArray(form)) return null
			const idx = form.findIndex(item => item && item.color_mt === true)
			return idx >= 0 ? idx : null
		},

		modelsForSelect() {
			const pickLabel = row => {
				if (!row) return null
				for (const key of [
					'model',
					'related_model_title',
					'model_article_point',
				]) {
					const x = row[key]
					if (x != null && String(x).trim() !== '') {
						return String(x).trim()
					}
				}
				return null
			}
			const byId = new Map()
			const addRows = rows => {
				if (!Array.isArray(rows)) {
					return
				}
				for (const row of rows) {
					if (row && row.id != null && !byId.has(String(row.id))) {
						const label = pickLabel(row)
						byId.set(String(row.id), {
							id: row.id,
							model: label != null ? label : row.model,
						})
					}
				}
			}
			const batch = this.$store.getters[
				'getModelWorkToFixWorkBatchStatus/getModelData'
			]
			addRows(Array.isArray(batch) ? batch : [])
			const shiftArr = this.$store.state.getModelToShift?.modelInfoArray
			addRows(Array.isArray(shiftArr) ? shiftArr : [])
			const sapArr = this.$store.state.getModelToShiftSAP?.modelInfoArraySAP
			addRows(Array.isArray(sapArr) ? sapArr : [])
			addRows(
				Array.isArray(this.modelsOptions) ? this.modelsOptions : []
			)
			return Array.from(byId.values())
		},

		/** Подпись круга (название рецепта) из настроек — для отображения в селекте вместо «модель» */
		circleRecipeTitle() {
			const titles = this.getFormsTitle || {}
			const raw = titles[this.currentCircle] ?? titles[String(this.currentCircle)]
			return typeof raw === 'string' ? raw.trim() : ''
		},

		modelsForSelectDisplay() {
			const list = this.modelsForSelect || []
			const recipe = this.circleRecipeTitle
			return list.map(item => {
				const display =
					recipe && this.modelRowMatchesTitle(item, recipe)
						? recipe
						: (item && item.model) || ''
				return { ...item, display }
			})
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
		canDeleteCircle() {
			return this.isLastCircle && this.getMaxStage() > 1
		},
		isLastTwoCircles() {
			const max = this.getMaxStage()
			return this.currentCircle >= Math.max(1, max - 1)
		},
		isAllowedEndAction() {
			const max = this.getMaxStage()
			if (!this.activeActionStage) return true
			if (Number(this.activeActionStage) === max - 1) {
				return this.currentCircle === max
			}
			return true
		},

		lastFormId() {
			const arr = this.localForm.filter(el => el.color_end === true)
			return arr.length > 0 ? arr[arr.length - 1].id : null
		},

    currentActiveActionType() {
      return this.activeAction?.type || null
    },

    effectiveActionType() {
      // для старта — берём выбранное в модалке
      // для завершения — если selectedActionType уже сброшен, то берём активное из currentStage
      return this.selectedActionType || this.currentActiveActionType
    },

		editingFormItem() {
			const i = this.editingFormIndex
			if (i < 0 || !Array.isArray(this.localForm) || !this.localForm[i]) {
				return null
			}
			return this.localForm[i]
		},
		editingSkipRecipeDisplay() {
			const item = this.editingFormItem
			if (!item) return ''
			return this.skipFormDisplayRecipeName(item)
		},
		editingSkipArticle() {
			const v = this.editingFormItem && this.editingFormItem.value
			if (!v || typeof v !== 'object') return ''
			const a = v.article
			return a != null && String(a).trim() !== '' ? String(a).trim() : ''
		},
		/** В просмотре показываем блок «Модель», как на карточке (не для «прочее»). */
		skipTypeViewShowsModel() {
			if (!this.skipType) return false
			return (
				this.skipType === 'настройка' ||
				this.skipType === 'переход' ||
				this.skipType === 'развитие'
			)
		},

		accidentDialogTitle() {
      const t = this.effectiveActionType

      if (this.accidentMode === 'start') {
        if (t === 'setup') return 'Время начала настройки'
        if (t === 'burn_transition') return 'Время начала перехода (вжигание)'
        return 'Время начала ремонта'
      }

      if (this.accidentMode === 'end') {
        if (t === 'setup') return 'Время окончания настройки'
        if (t === 'burn_transition') return 'Время окончания перехода (вжигание)'
        return 'Время окончания ремонта'
      }

      if (this.accidentMode === 'cancel') {
        if (t === 'setup') return 'Время отмены настройки'
        if (t === 'burn_transition') return 'Время отмены перехода (вжигание)'
        return 'Время отмены аварии'
      }

      return 'Введите время'
    },
	},

	watch: {
		skipType(newVal) {
			if (this.selectedFormType !== 'skip') return
			if (newVal === 'прочее') {
				this.currentModel = null
				return
			}
			if (
				this.readOnly &&
				(newVal === 'настройка' ||
					newVal === 'переход' ||
					newVal === 'развитие') &&
				!this.currentModel
			) {
				const item = this.editingFormItem
				const v = item && item.value
				if (v && typeof v === 'object') {
					this.currentModel = this.resolveModelIdForSkipValue(v)
				} else {
					this.currentModel = this.resolveDefaultSkipModelId()
				}
			}
		},
		isShowDialogChangingCircle(newVal) {
			this.isLocalShowDialogChangingCircle = newVal
		},
		isLocalShowDialogChangingCircle(newVal) {
			this.$emit('update:isShowDialogChangingCircle', newVal)
			if (newVal) {
				this.$nextTick(() => {
					this.syncLocalForm()
				})
			}
		},
		/**
		 * После сохранения в Vuex обновляется `form` внутри этапа: ссылка на `currentStage`
		 * остаётся той же, watch на `currentStage` не срабатывает — `localForm` с устаревшими
		 * карточками. Глубокое отслеживание + открытие диалога пересинхронизируют сетку.
		 */
		getCircleMainData: {
			deep: true,
			handler() {
				const max = this.getMaxStage()
				if (max > 0 && this.currentCircle > max) {
					this.currentCircle = max
				}
				if (this.isLocalShowDialogChangingCircle) {
					this.syncLocalForm()
				}
			},
		},
		currentStage: {
			handler() {
				this.syncLocalForm()
        const stage = this.currentStage
        const start =
          stage?.start_mt !== null && stage?.start_mt !== undefined
            ? Number(stage.start_mt)
            : null
        const end =
          stage?.end_mt !== null && stage?.end_mt !== undefined
            ? Number(stage.end_mt)
            : null
        this.actionStartIndex = Number.isNaN(start) ? null : start
        this.actionEndIndex = Number.isNaN(end) ? null : end
        this.isActionPickingStart = false
        this.isActionPickingEnd = false
			},
			immediate: true,
		},
	},

	methods: {

		canEditForm(index) {
			if (this.isChoosingLastForm || this.isSelectingAccidentForm) return false
			const item = this.localForm[index]
			if (!this.isSkipFormItem(item)) return false
			if (this.readOnly) return true
			if (!this.isCurrentStageLocked) return true
			if (!this.isPartialLockedStage) return false
			if (this.firstColorMtIndex == null) return false
			return index < this.firstColorMtIndex
		},

		/** Пропуск: значение-объект с type ИЛИ строка (legacy) */
		isSkipFormItem(item) {
			if (!item) return false
			const val = item.value
			if (val == null) return false
			if (typeof val === 'object') {
				return !!val.type
			}
			if (typeof val === 'string') {
				return true
			}
			return false
		},

		/** Совпадение строки из справочника моделей с подписью рецепта (forms_title) */
		modelRowMatchesTitle(item, title) {
			if (!item?.model || !title) return false
			const t = String(title).trim().toLowerCase()
			const m = String(item.model).trim().toLowerCase()
			if (!t || !m) return false
			if (m === t) return true
			return t.includes(m) || m.includes(t)
		},

		/**
		 * Текст для карточки пропуска: в копии — приоритет forms_title (рецепт круга); иначе сопоставление id/model
		 */
		skipFormDisplayRecipeName(item) {
			const v = item && item.value
			if (!v || typeof v !== 'object') return v?.model || ''
			const recipe = this.circleRecipeTitle && String(this.circleRecipeTitle).trim()
			// снимок/merge: пропуск без type/model/id — на карточке только рецепт круга
			if (
				this.useRecipeFromSettingsForSkip &&
				recipe &&
				(v.type == null || v.type === '') &&
				(v.model == null || v.model === '') &&
				(v.id == null || v.id === '')
			) {
				return recipe
			}
			if (v.type == null || v.type === '') return v?.model || ''
			if (this.useRecipeFromSettingsForSkip && recipe) {
				return recipe
			}
			const list = this.modelsForSelect
			const row = Array.isArray(list) ? list.find(x => x && x.id === v.id) : null
			if (row && recipe && this.modelRowMatchesTitle(row, recipe)) {
				return recipe
			}
			if (recipe && (v.id == null || v.id === undefined) && !v.model) {
				return recipe
			}
			return v.model != null && v.model !== '' ? v.model : (row && row.model) || (recipe || '')
		},

		/**
		 * `id` модели для пропуска: сначала `v.id`, затем по строке `v.model` (снимок BRL4) и `forms_title`, затем `resolveDefaultSkipModelId`
		 */
		resolveModelIdForSkipValue(v) {
			if (v == null || typeof v !== 'object') return this.resolveDefaultSkipModelId()
			if (v.id != null) return v.id
			const list = this.modelsForSelect || []
			const name = v.model != null && String(v.model).trim() ? String(v.model).trim() : ''
			if (name) {
				const byName = list.find(
					x =>
						x.model &&
						String(x.model).trim().toLowerCase() === name.toLowerCase()
				)
				if (byName) return byName.id
				const byPartial = list.find(
					x => x.model && this.modelRowMatchesTitle(x, name)
				)
				if (byPartial) return byPartial.id
			}
			const title = this.circleRecipeTitle && String(this.circleRecipeTitle).trim()
			if (title && list.length) {
				const byTitle = list.find(
					x =>
						x.model &&
						(this.modelRowMatchesTitle(x, title) ||
							String(x.model).toLowerCase() === title.toLowerCase())
				)
				if (byTitle) return byTitle.id
			}
			return this.resolveDefaultSkipModelId()
		},

		/**
		 * Copy/readOnly: на карточке подпись из skipFormDisplayRecipeName (forms_title), а v.model может быть пустым —
		 * подбираем id по той же строке, что видит пользователь.
		 */
		/**
		 * Подбор id по строке model с карточки/BRL4: нормализация `_` и пробелов (точное lower-case совпадение часто не срабатывает).
		 */
		resolveModelIdFromRawModelName(modelName) {
			const raw = modelName != null ? String(modelName).trim() : ''
			if (!raw) return null
			const normKey = s =>
				String(s)
					.trim()
					.toLowerCase()
					.replace(/_/g, ' ')
					.replace(/\s+/g, ' ')
			const nk = normKey(raw)
			const list = this.modelsForSelect || []
			for (const x of list) {
				if (!x || x.id == null || !x.model) continue
				if (normKey(x.model) === nk) return x.id
				if (this.modelRowMatchesTitle(x, raw)) return x.id
			}
			const fullRows = [
				...(this.$store.state.getModelToShift?.modelInfoArray || []),
				...(this.$store.state.getModelToShiftSAP?.modelInfoArraySAP || []),
			]
			for (const el of fullRows) {
				if (!el || el.id == null) continue
				for (const c of [
					el.model,
					el.related_model_title,
					el.model_article_point,
				].filter(c => c != null && String(c).trim() !== '')) {
					if (normKey(c) === nk) return el.id
					if (this.modelRowMatchesTitle({ model: c }, raw)) return el.id
				}
			}
			return null
		},

		resolveModelIdFromDisplayedSkipItem(item) {
			if (!item) return null
			const labelRaw = this.skipFormDisplayRecipeName(item)
			let label =
				labelRaw != null && String(labelRaw).trim()
					? String(labelRaw).trim()
					: ''
			const recipe =
				this.circleRecipeTitle && String(this.circleRecipeTitle).trim()
					? String(this.circleRecipeTitle).trim()
					: ''
			if (!label && this.useRecipeFromSettingsForSkip && recipe) {
				label = recipe
			}
			if (!label) return null
			const norm = s =>
				String(s)
					.trim()
					.toLowerCase()
					.replace(/_/g, ' ')
					.replace(/\s+/g, ' ')
			const labelVariants = [...new Set([label, recipe].filter(Boolean))]
			const nLabels = labelVariants.map(norm)
			const list = this.modelsForSelect || []
			for (const x of list) {
				if (!x || x.id == null || x.model == null) continue
				const nm = norm(x.model)
				if (nLabels.some(nl => nm === nl)) return x.id
				if (this.modelRowMatchesTitle(x, label)) return x.id
				if (recipe && this.modelRowMatchesTitle(x, recipe)) return x.id
			}
			const fullRows = [
				...(this.$store.state.getModelToShift?.modelInfoArray || []),
				...(this.$store.state.getModelToShiftSAP?.modelInfoArraySAP || []),
			]
			for (const el of fullRows) {
				if (!el || el.id == null) continue
				const candidates = [
					el.model,
					el.related_model_title,
					el.model_article_point,
				].filter(c => c != null && String(c).trim() !== '')
				for (const c of candidates) {
					for (const nLabel of nLabels) {
						if (norm(c) === nLabel) return el.id
					}
					for (const lv of labelVariants) {
						if (this.modelRowMatchesTitle({ model: c }, lv)) return el.id
					}
				}
			}
			return null
		},

		/**
		 * Серийная ячейка (не пропуск по isSkipFormItem): id из value или подбор по v.model / forms_title.
		 */
		resolveModelIdFromSeriesLikeValue(v) {
			if (!v || typeof v !== 'object') return null
			if (v.id != null) return v.id
			const name =
				v.model != null && String(v.model).trim()
					? String(v.model).trim()
					: ''
			if (!name) return null
			const list = this.modelsForSelect || []
			const byName = list.find(
				x =>
					x.model &&
					String(x.model).trim().toLowerCase() === name.toLowerCase()
			)
			if (byName) return byName.id
			const byPartial = list.find(
				x => x.model && this.modelRowMatchesTitle(x, name)
			)
			if (byPartial) return byPartial.id
			const title =
				this.circleRecipeTitle && String(this.circleRecipeTitle).trim()
					? String(this.circleRecipeTitle).trim()
					: ''
			if (title && list.length) {
				const byTitle = list.find(
					x =>
						x.model &&
						(this.modelRowMatchesTitle(x, title) ||
							String(x.model).toLowerCase() === title.toLowerCase())
				)
				if (byTitle) return byTitle.id
			}
			return null
		},

		/**
		 * id модели у ближайшей серийной ячейки в круге (та же логика «не пропуск», что isSkipFormItem).
		 */
		resolveModelIdFromAdjacentSeriesForm() {
			const idx = this.editingFormIndex
			const lf = this.localForm
			if (idx < 0 || !Array.isArray(lf)) return null
			const fromCell = cell => {
				if (!cell || this.isSkipFormItem(cell)) return null
				return this.resolveModelIdFromSeriesLikeValue(cell.value)
			}
			for (let i = idx - 1; i >= 0; i--) {
				const id = fromCell(lf[i])
				if (id != null) return id
			}
			for (let i = idx + 1; i < lf.length; i++) {
				const id = fromCell(lf[i])
				if (id != null) return id
			}
			return null
		},

		/**
		 * Одна модель на смене в modelInfoArray — безопасный fallback для readOnly, когда иначе не удаётся сопоставить подпись.
		 */
		resolveModelIdWhenSingleModelOnShift() {
			const rows = (
				this.$store.state.getModelToShift?.modelInfoArray || []
			).filter(r => r && r.id != null)
			if (rows.length !== 1) return null
			return rows[0].id
		},

		/**
		 * Модель по умолчанию для пропуска: совпадение с forms_title круга (рецепт/подпись) или первая форма «серии» в круге.
		 */
		resolveDefaultSkipModelId() {
			const title = this.circleRecipeTitle
			const list = this.modelsForSelect || []
			if (title) {
				const exact = list.find(
					x =>
						x.model &&
						String(x.model).trim().toLowerCase() === title.toLowerCase()
				)
				if (exact) return exact.id
				const partial = list.find(
					x => x.model && this.modelRowMatchesTitle(x, title)
				)
				if (partial) return partial.id
			}
			for (const cell of this.localForm) {
				const v = cell && cell.value
				if (v && typeof v === 'object' && !v.type) {
					const sid = this.resolveModelIdFromSeriesLikeValue(v)
					if (sid != null) return sid
				}
			}
			return null
		},

    openActionDialog() {
      this.showActionDialog = true
    },


    chooseAction(type) {
      this.selectedActionType = type
      this.showActionDialog = false

      this.startActionFlow()
    },


    startActionFlow() {
      this.accidentMode = 'start'
      this.isSelectingAccidentForm = true
      this.accidentFormIndex = null
      // включаем подсветку "выберите старт" (все красные)
      this.isActionPickingStart = true
      this.isActionPickingEnd = false
      this.actionStartIndex = null
      this.actionEndIndex = null
    },


		/**
		 * Запускает тур по модальному окну
		 */
		startTourInsideModal() {
			this.$nextTick(() => {
				const driverObj = driver({
					showProgress: true,
					nextBtnText: 'Далее',
					prevBtnText: 'Назад',
					doneBtnText: 'Готово',
					steps: [
						{
							element: '#tour-selected-circle',
							popover: {
								title: 'Выбранный круг',
								description: 'Индикация с номером выбранного круга.',
								side: 'bottom',
							},
						},
            {
              element: '#tour-action-button',
              popover: {
                title: 'Действие',
                description: 'Нажмите, чтобы выбрать действие: Авария / Настройка / Переход вжигание.',
                side: 'bottom',
              },
            },
						{
							element: '#tour-end-repair-button',
							popover: {
								title: 'Завершение ремонта',
								description:
									'Выберите форму, на которой завершается ремонт, затем укажите время окончания.',
								side: 'bottom',
							},
						},
						{
							element: '#tour-select-last-form',
							popover: {
								title: 'Указание последней формы',
								description:
									'Выберите последнюю форму в круге для завершения этапа.',
								side: 'bottom',
							},
						},
						{
							element: '#tour-switching-circle',
							popover: {
								title: 'Переключение круга',
								description:
									'Нажмите для переключения на следующий или предыдущий круг.',
								side: 'top',
							},
						},
						{
							element: '#tour-form-grid',
							popover: {
								title: 'Формы круга',
								description:
									'Перетаскивайте карточки, чтобы изменить их порядок. Цвет карточки зависит от её типа:<br>' +
									'• без типа — светло-голубой,<br>' +
									'• «настройка» — светло-оранжевый,<br>' +
									'• «переход» — светло-жёлтый,<br>' +
									'• развитие — светло-фиолетовый,<br>' +
									'• «прочее» — серый.',
								side: 'top',
							},
						},
						{
							element: '#tour-edit-form-button',
							popover: {
								title: 'Редактирование формы',
								description:
									'Нажмите для редактирования формы. Откроется окно для выбора типа формы и модели для формы',
								side: 'top',
							},
						},
						{
							element: '#tour-form-information',
							popover: {
								title: 'Информация фомры',
								description:
									'Отображает выбранную модель и артикль и выбранный тип формы. Если тип формы - настройка или переход, дополнительно указывается модель и артикул',
								side: 'top',
							},
						},
					],
					onDestroyed: () => {
						console.log('Тур по модальному окну "Смена круга" завершён')
					},
				})

				driverObj.drive()
			})
		},

		/**
		 * Начало аварии - открывает режим выбора формы
		 */
		startAccident() {
			this.accidentMode = 'start'
			this.isSelectingAccidentForm = true
			this.accidentFormIndex = null
			this.isAccidentStarted = true
		},

		/**
		 * Отмена начала аварии - сбрасывает состояние
		 */
		cancelAccidentStart() {
      this.isAccidentStarted = false
      this.isSelectingAccidentForm = false
      this.accidentFormIndex = null
      this.accidentMode = null
      this.selectedActionType = null
		},

		/**
		 * Завершение ремонта - открывает режим выбора формы
		 */
		endAccident() {
      if (!this.selectedActionType) {
        this.selectedActionType = this.activeAction?.type
      }
			this.accidentMode = 'end'
			this.isSelectingAccidentForm = true
			this.accidentFormIndex = null
      this.isActionPickingEnd = true
      this.isActionPickingStart = false
      this.actionEndIndex = null
		},

    mapActionTypeToApi(type) {
      // как вариант: отправляем строкой
      if (type === 'accident') return 'mt'
      if (type === 'setup') return 'dt_setting'
      if (type === 'burn_transition') return 'transition_burn'
      return null
    },


    async cancelAction() {
      try {
        const active = this.activeAction?.type
        if (!active) {
          this.$toast.error('Нет активного действия для отмены')
          return
        }

        const payload = {
          shift_id: this.shiftIdAbc,
          stage: this.activeActionStage, // ВАЖНО
          type: this.mapActionTypeToApi(active),
        }

        await httpServer.post('/master_workplace/insert_mt_reset_form', payload)

        if (active === 'setup') this.$toast.success('Настройка отменена')
        else if (active === 'burn_transition') this.$toast.success('Переход (вжигание) отменён')
        else this.$toast.success('Авария отменена')
      } catch (err) {
        console.log(err)
        this.$toast.error('Ошибка при отмене действия')
      } finally {
        await this.$emit('refreshCircleData')
      }
    }
    ,

		/**
		 * Обработчик нажатия клавиш в поле ввода времени
		 */
		handleKeydown(e) {
			if (
				[8, 9, 27, 13].indexOf(e.keyCode) !== -1 ||
				(e.ctrlKey && [65, 67, 86, 88].indexOf(e.keyCode) !== -1) ||
				(e.keyCode >= 37 && e.keyCode <= 40)
			) {
				return
			}

			if (
				(e.shiftKey || e.keyCode < 48 || e.keyCode > 57) &&
				(e.keyCode < 96 || e.keyCode > 105)
			) {
				e.preventDefault()
			}
		},

		/**
		 * Применяет маску времени к введённому значению
		 */
		applyTimeMask(value) {
			let digits = value.replace(/\D/g, '')

			if (digits.length > 4) {
				digits = digits.substring(0, 4)
			}

			let formatted = ''
			if (digits.length > 0) {
				let hours = digits.substring(0, 2)
				if (hours.length === 2) {
					let hourNum = parseInt(hours)
					if (hourNum > 23) {
						hours = '23'
					}
					formatted = hours
				} else {
					formatted = hours
				}

				let minutes = digits.substring(2, 4)
				if (minutes.length === 2) {
					let minuteNum = parseInt(minutes)
					if (minuteNum > 59) {
						minutes = '59'
					}
					formatted += ':' + minutes
				} else if (minutes.length === 1) {
					formatted += ':' + minutes
				}
			}

			if (formatted.length <= 5) {
				this.accidentTime = formatted
			}
		},

		/**
		 * Сохраняет время аварии и отправляет запрос на сервер
		 */
		async saveAccidentTime() {
			if (!this.accidentTime) {
				this.$toast.error('Пожалуйста, введите время')
				return
			}

			if (!this.validateTime(this.accidentTime)) {
				this.$toast.error('Введите корректное время в формате ЧЧ:ММ')
				return
			}

			try {
				if (this.accidentMode === 'start') {
					if (this.accidentFormIndex === null) {
						this.$toast.error('Выберите форму для начала аварии')
						return
					}

          const actionType = this.mapActionTypeToApi(this.effectiveActionType)

					const payload = {
						shift_id: this.shiftIdAbc,
						stage: this.currentCircle,
						box_index: this.accidentFormIndex,
						time: this.accidentTime,
            type: actionType, // <-- важно
					}



					await httpServer.post(
						'/master_workplace/insert_mt_start_form',
						payload
					)


          if (this.selectedActionType === 'setup') this.$toast.success('Настройка начата')
          else if (this.selectedActionType === 'burn_transition') this.$toast.success('Переход (вжигание) начат')
          else this.$toast.success('Авария начата')

				} else if (this.accidentMode === 'end') {
					if (this.accidentFormIndex === null) {
						this.$toast.error('Выберите форму для завершения ремонта')
						return
					}

          const actionType = this.mapActionTypeToApi(this.effectiveActionType)

					const payload = {
						shift_id: this.shiftIdAbc,
						stage: this.currentCircle,
						box_index: this.accidentFormIndex,
						time: this.accidentTime,
            type: actionType,
					}

					await httpServer.post('/master_workplace/insert_mt_end_form', payload)
          if (this.effectiveActionType === 'setup') this.$toast.success('Настройка завершена')
          else if (this.effectiveActionType === 'burn_transition') this.$toast.success('Переход (вжигание) завершён')
          else this.$toast.success('Ремонт завершён')
				} else if (this.accidentMode === 'cancel') {
          const actionType = this.mapActionTypeToApi(this.currentActiveActionType)

          const payload = {
            shift_id: this.shiftIdAbc,
            stage: this.currentCircle,
            time: this.accidentTime,
            type: actionType,
          }

          await httpServer.post('/master_workplace/insert_mt_reset_form', payload)

          if (this.currentActiveActionType === 'setup') this.$toast.success('Настройка отменена')
          else if (this.currentActiveActionType === 'burn_transition') this.$toast.success('Переход отменён')
          else this.$toast.success('Авария отменена')
        }

				this.showAccidentTimeDialog = false
				this.isSelectingAccidentForm = false
				this.accidentFormIndex = null
				this.accidentMode = null
				this.isAccidentStarted = false
        this.selectedActionType = null


				await this.$emit('refreshCircleData')
			} catch (error) {
				console.error('Ошибка при обработке аварии:', error)
				this.$toast.error('Ошибка при обработке аварии')
			}
		},

		/**
		 * Валидирует формат времени HH:MM
		 */
		validateTime(time) {
			const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
			return timeRegex.test(time)
		},

		/**
		 * Обрабатывает клик по форме
		 */
		async handleFormClick(index) {
			if (this.isCurrentStageLocked && index >= this.firstColorMtIndex) {
				return
			}
			// Если выбираем форму для аварии (начало или завершение)
			if (
				this.isSelectingAccidentForm &&
				(this.accidentMode === 'start' || this.accidentMode === 'end')
			) {
				this.accidentFormIndex = index
        if (this.accidentMode === 'start') {
          this.actionStartIndex = index
          this.isActionPickingStart = false
          this.isAccidentStarted = true
        }
        if (this.accidentMode === 'end') {
          this.actionEndIndex = index
          this.isActionPickingEnd = false
        }
				this.isSelectingAccidentForm = false
				this.accidentTime = ''
				this.showAccidentTimeDialog = true
				return
			}

			// Если выбираем последнюю форму
			if (this.isChoosingLastForm) {
				this.isChoosingLastForm = false
				this.hoverIndex = -1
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

		/**
		 * Проверяет, является ли значение формы пустым
		 */
		isValueEmpty(value) {
			if (value === null) return true
			if (typeof value !== 'object') return false
		},

		/**
		 * Активирует режим выбора последней формы
		 */
		startChoosingLastForm() {
			this.isChoosingLastForm = true
		},

		/**
		 * Отменяет режим выбора последней формы
		 */
		cancelChoosing() {
			this.isChoosingLastForm = false
			this.hoverIndex = -1
		},

		/**
		 * Обрабатывает наведение курсора на форму
		 */
		handleMouseEnter(index) {
			if (this.isChoosingLastForm) {
				this.hoverIndex = index
			}
		},

		/**
		 * Сбрасывает выделение при уходе курсора
		 */
		handleMouseLeave() {
			if (this.isChoosingLastForm) {
				this.hoverIndex = -1
			}
		},

		/**
		 * Отменяет выбор последней формы через API
		 */
		async cancelLastForm() {
			this.isLoading = true
			try {
				await httpServer.post('master_workplace/delete_end_form', {
					shift_id: this.shiftIdAbc,
					stage: this.currentCircle,
				})
				await this.$emit('refreshCircleData')
				this.selectedLastIndex = -1
			} catch (error) {
				console.error('Ошибка при отмене последней формы:', error)
			} finally {
				this.isLoading = false
			}
		},

		/**
		 * Закрывает основной диалог
		 */
		closeDialog() {
      this.isLocalShowDialogChangingCircle = false
      this.isChoosingLastForm = false
      this.hoverIndex = -1
      this.isSelectingAccidentForm = false
      this.accidentFormIndex = null
      this.accidentMode = null
      this.isAccidentStarted = false
      this.selectedActionType = null
      this.showActionDialog = false
		},

		/**
		 * Сбрасывает поля диалога редактирования формы
		 */
		resetFormFields() {
			this.selectedFormType = 'skip'
			this.currentModel = null
			this.skipType = null
			this.skipModelId = null
			this.boxNumber = null
			this.editingFormIndex = -1
			this.isEditingForm = false
		},

		/**
		 * Синхронизирует localForm с данными текущего круга
		 */
		syncLocalForm() {
			const base = this.currentForm
			this.localForm = Array.isArray(base)
				? JSON.parse(JSON.stringify(base))
				: []
			this.dragSourceId = null
			this.hoverId = null
			this.droppedId = null
		},

		/**
		 * Открывает диалог редактирования формы
		 */
		openFormEdit(index) {
			if (
				!this.readOnly &&
				this.isCurrentStageLocked &&
				index >= this.firstColorMtIndex
			) {
				return
			}
			const item = this.localForm[index]
			if (!this.isSkipFormItem(item)) {
				this.$toast.info('Редактирование доступно только для пропускных форм')
				return
			}
			this.editingFormIndex = index
			this.boxNumber = item.id
			this.selectedFormType = 'skip'
			const v = item.value
			if (typeof v === 'object' && v != null) {
				this.skipType = v.type ? String(v.type).toLowerCase() : 'прочее'
				this.currentModel = this.resolveModelIdForSkipValue(v)
			} else if (typeof v === 'string') {
				const s = v.toLowerCase()
				if (['настройка', 'переход', 'развитие', 'прочее'].includes(s)) {
					this.skipType = s
				} else {
					this.skipType = 'прочее'
				}
				this.currentModel = this.resolveDefaultSkipModelId()
			} else {
				this.skipType = 'прочее'
				this.currentModel = this.resolveDefaultSkipModelId()
			}
			this.isEditingForm = true
		},

		/**
		 * Цепочка подбора id модели для пропуска (настройка / переход / развитие).
		 */
		resolveSkipTypeModelIdFromChain() {
			let modelIdToSave = null
			const v =
				this.editingFormItem &&
				this.editingFormItem.value &&
				typeof this.editingFormItem.value === 'object'
					? this.editingFormItem.value
					: null
			if (v) {
				modelIdToSave = this.resolveModelIdForSkipValue(v)
			}
			if (
				!modelIdToSave &&
				v &&
				v.model != null &&
				String(v.model).trim() !== ''
			) {
				modelIdToSave = this.resolveModelIdFromRawModelName(
					String(v.model).trim()
				)
			}
			if (!modelIdToSave) {
				modelIdToSave = this.resolveDefaultSkipModelId()
			}
			if (!modelIdToSave) {
				modelIdToSave = this.resolveModelIdFromDisplayedSkipItem(
					this.editingFormItem
				)
			}
			if (!modelIdToSave) {
				modelIdToSave = this.resolveModelIdFromAdjacentSeriesForm()
			}
			if (!modelIdToSave && this.readOnly) {
				modelIdToSave = this.resolveModelIdWhenSingleModelOnShift()
			}
			return modelIdToSave
		},

		/**
		 * Сохраняет изменения формы
		 */
		async saveForm() {
			if (!this.skipType) {
				this.$toast.error('Выберите тип пропуска')
				return
			}

			let modelIdToSave = this.currentModel
			if (
				this.skipType === 'настройка' ||
				this.skipType === 'переход' ||
				this.skipType === 'развитие'
			) {
				if (!modelIdToSave) {
					modelIdToSave = this.resolveSkipTypeModelIdFromChain()
				}
				if (!modelIdToSave && this.shiftIdAbc) {
					try {
						await this.$store.dispatch(
							'getModelToShift/getModelShiftInformation',
							{ shiftId: this.shiftIdAbc }
						)
					} catch (_e) {}
					try {
						await this.$store.dispatch(
							'getModelToShiftSAP/fetchModelShiftInformationSAP',
							{ shiftId: this.shiftIdAbc }
						)
					} catch (_e) {}
					await this.$nextTick()
					modelIdToSave = this.resolveSkipTypeModelIdFromChain()
				}
				if (!modelIdToSave && !this.readOnly) {
					this.$toast.error('Укажите название рецепта (модель в справочнике)')
					return
				}
			}

			const skipModelLabel =
				this.editingFormItem?.value &&
				typeof this.editingFormItem.value === 'object' &&
				this.editingFormItem.value.model != null &&
				String(this.editingFormItem.value.model).trim() !== ''
					? String(this.editingFormItem.value.model).trim()
					: null
			this.$emit(
				'saveForm',
				this.currentCircle,
				this.boxNumber,
				modelIdToSave,
				this.skipType,
				skipModelLabel
			)
			this.resetFormFields()
		},

		/**
		 * Переключает на предыдущий круг
		 */
		prevCircle() {
			if (this.currentCircle > 1) {
				this.currentCircle--
				this.selectedLastIndex = -this.syncLocalForm()
			}
		},
		/**
		 * Переключает на следующий круг
		 */
		nextCircle() {
			const maxStage = this.getMaxStage()
			if (this.currentCircle < maxStage) {
				this.currentCircle++
				this.selectedLastIndex = -1
				this.syncLocalForm()
			}
		},

		/**
		 * Определяет максимальное количество кругов
		 */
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

		/**
		 * Обработчик начала перетаскивания
		 */
		dragStart(event) {
			this.dragSourceId = event.oldIndex
		},

		/**
		 * Обработчик завершения перетаскивания
		 */
		dragEnd() {
			this.dragSourceId = null
			this.hoverId = null
		},

		onDragMove(evt) {
			if (!this.isCurrentStageLocked) return true
			if (this.firstColorMtIndex === null) return false
			const draggedIndex = evt.draggedContext?.index
			const relatedIndex = evt.relatedContext?.index
			if (draggedIndex == null) return true
			if (draggedIndex >= this.firstColorMtIndex) return false
			if (relatedIndex != null && relatedIndex >= this.firstColorMtIndex) {
				return false
			}
			return true
		},

		/**
		 * Обрабатывает изменение порядка форм
		 */
		async onDragChange(event) {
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

		/**
		 * Сохраняет изменения круга
		 */
		saveChanges() {
			if (this.currentStatus) return
			this.$emit('saveChanges', this.currentCircle)
			this.closeDialog()
		},

		/**
		 * Открывает подтверждение удаления последнего круга
		 */
		deleteCircle() {
			if (this.currentStatus) return
			this.isShowDeleteCircleConfirm = true
		},

		/**
		 * Подтверждённое удаление последнего круга
		 */
		confirmDeleteCircle() {
			this.isShowDeleteCircleConfirm = false
			this.$emit('deleteCircle', this.currentCircle)
			this.closeDialog()
		},

		/**
		 * Отправляет запрос на сервер для обновления позиции формы
		 */
		async savePositionToAPI(lastIndex, newIndex) {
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

		/**
		 * Определяет цвет карточки формы
		 */
		getCardColor(item, index) {
      // 1) режим "выбери старт" — все красные
      if (this.isActionPickingStart && this.actionStartIndex === null) {
        return '#FFCDD2'
      }

      // 2) если действие уже началось (start_mt задан) — красим хвост
      if (this.actionStartIndex !== null && this.actionEndIndex === null) {
        if (index >= this.actionStartIndex) return '#FFCDD2'
      }

      // 3) если выбираем "конец" — можно дополнительно подсветить выбранную карточку
      if (this.isActionPickingEnd && this.actionStartIndex !== null) {
        const end = this.actionEndIndex !== null ? this.actionEndIndex : this.hoverIndex
        if (end !== -1) {
          const min = Math.min(this.actionStartIndex, end)
          const max = Math.max(this.actionStartIndex, end)
          if (index >= min && index <= max) return '#FFCDD2'
        }
      }




			const isHoverInRange = this.isChoosingLastForm && this.hoverIndex >= index
			const isColorEnd = item.color_end === true
			const isColorStart = item.color_start === true
			const isSelectedRange = this.selectedLastIndex >= index
			const isAccidentForm =
				this.isSelectingAccidentForm && this.accidentFormIndex === index
      const isColorMt = item.color_mt === true
      const isActionActive = this.currentStage?.status_btn_mt_end === true

			if (isAccidentForm) {
				return '#FFCDD2'
			}
      if (isColorMt) {
        return '#FFCDD2'
      }

      if (
        (this.isCurrentStageLocked || this.currentStage?.status === true) &&
        this.firstColorMtIndex !== null &&
        !isActionActive
      ) {
        if (index >= this.firstColorMtIndex) {
          return '#3a3a3a'
        }
      }

			if (isColorStart) {
				return 'rgba(0, 0, 0, 0.05)'
			}

			if (isSelectedRange || isColorEnd) {
				return '#c8e6c9'
			}

			if (this.isChoosingLastForm && isHoverInRange) {
				return '#C8E6C9'
			}

			if (this.isValueEmpty(item.value)) {
				return '#f9f9f9'
			}

			if (typeof item.value === 'object' && item.value !== null) {
				const type = item.value.type?.toLowerCase()
				if (type === 'настройка') return '#EFD9B9'
				if (type === 'переход') return '#F3F6C5'
				if (type === 'развитие') return '#ddc3e0'
				if (type === 'прочее') return '#E0E0E0'
				return '#C5DBDD'
			}

			if (typeof item.value === 'string') {
				const type = item.value.toLowerCase()
				if (type === 'настройка') return '#EFD9B9'
				if (type === 'развитие') return '#ddc3e0'
				if (type === 'переход') return '#F3F6C5'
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

.green-label:not(.color-start) {
	box-shadow: 0 0 0 2px #4caf50 inset;
}

.color-start-label {
	background-color: rgba(0, 0, 0, 0.05) !important;
	box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.1) inset;
}

.accident-form {
	background-color: #ffb1b9 !important;
}

.locked-stage-bg {
	background-color: rgba(58, 58, 58, 0.5) !important;
	pointer-events: none;
}

.locked-stage-container {
	pointer-events: none;
	user-select: none;
	opacity: 0.85;
}
</style>
