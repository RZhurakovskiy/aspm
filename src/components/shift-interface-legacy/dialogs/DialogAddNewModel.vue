<template>
  <BaseDialog
    :value="localShowDialog"
    @input="(val) => (localShowDialog = val)"
  >
    <template #header>
      <div class="text-subtitle-1">Добавление новой модели</div>
    </template>

    <template #default>
      <div class="pa-4">
        <div class="d-flex justify-end">
          <v-switch
            color="#2d2d2d"
            label="Показать участки наработки"
            v-model="isShowAreas"
          ></v-switch>
        </div>

        <div v-if="isShowAreas">
          <div class="d-flex flex-wrap">
            <div
              v-for="area in areasData"
              :key="area.id"
              class="d-flex flex-wrap align-center"
              style="width: 25%"
            >
              <v-checkbox
                v-model="localSelectedAreas"
                :value="area.id"
                color="#983221"
              ></v-checkbox>
              <span class="text-caption">{{ area.area_title }}</span>
            </div>
          </div>
        </div>

        <v-form class="mt-5 text-caption">
          <v-row dense>
            <v-col cols="2">
              <div class="text-left">
                <span>Модель:</span>
              </div>
              <v-text-field
                v-model="model"
                outlined
                dense
                disabled
              ></v-text-field>
            </v-col>
            <v-col cols="2">
              <div class="text-left">
                <span>{{ isLocation ? "Артикль:" : "Парт номер:" }}</span>
              </div>

              <v-autocomplete
                v-model="article"
                :items="articleSuggestions"
                :search-input.sync="searchArticle"
                item-text="materialoldid"
                item-value="materialoldid"
                outlined
                dense
                clearable
                @change="onArticleSelected"
                :no-filter="isLocation"
              >
                <template v-slot:selection="{ item }">
                  {{ item.materialoldid }}
                </template>
                <template v-slot:item="{ item }">
                  <div>
                    <div>{{ item.materialoldid }}</div>
                    <div class="text--secondary caption">
                      {{ item.materialname }}
                    </div>
                    <div class="text--secondary caption">
                      <span
                        :class="[
                          item.type_article === 'Серия'
                            ? 'series-type'
                            : 'other-type',
                        ]"
                      >
                        {{ item.type_article }}</span
                      >
                    </div>
                  </div>
                </template>
              </v-autocomplete>
            </v-col>
            <v-col
              :cols="isLocation ? '3' : '1'"
              :class="isLocation ? 'mt-0' : 'mt-5'"
            >
              <div
                v-if="!isLocation && selectedTypeArticle"
                :class="[
                  selectedTypeArticle === 'Серия'
                    ? 'series-type-block'
                    : 'other-type-block',
                ]"
              >
                <span class="font-weight-bold"> {{ selectedTypeArticle }}</span>
              </div>

              <div v-if="isLocation">
                <div class="text-left">
                  <span>{{ seriesLabel }}</span>
                </div>
                <v-select
                  :items="seriesItems"
                  item-text="value"
                  item-value="apiTitle"
                  v-model="selectTypeOfModel"
                  outlined
                  dense
                ></v-select>
              </div>
            </v-col>

            <v-col
              cols="3"
              v-if="getModelInfoLabelObject.flag_two_way && isLocation"
            >
              <div class="text-left">
                <span>Выберите привязку модели</span>
              </div>
              <v-autocomplete
                no-data-text="Данные отстутсвуют"
                :items="relatedModel"
                item-text="model_article"
                item-value="id"
                v-model="relatedModelId"
                outlined
                dense
              ></v-autocomplete>
            </v-col>
          </v-row>

          <v-row dense>
            <v-col cols="2">
              <div class="text-left">
                <span>{{ isLocation ? "Бюджет Yield %:" : "Брак, %:" }}</span>
              </div>
              <v-text-field
                type="number"
                v-model="yeld"
                outlined
                dense
                :loading="isLoadingBudget"
                :disabled="isLoadingBudget"
                :class="{ 'budget-field-updated': budgetJustUpdated }"
              ></v-text-field>
            </v-col>
            <v-col cols="2">
              <div class="text-left">
                <span>{{
                  isLocation ? "Бюджет KU %:" : "Норма выработки, шт/час:"
                }}</span>
              </div>
              <v-text-field
                type="number"
                v-model="ku"
                outlined
                dense
                :loading="isLoadingBudget"
                :disabled="isLoadingBudget"
                :class="{ 'budget-field-updated': budgetJustUpdated }"
              ></v-text-field>
            </v-col>
            <v-col cols="2" v-if="isLocation">
              <div class="text-left">
                <span>Бюджет Speed шт. час:</span>
              </div>
              <v-text-field
                type="number"
                v-model="speed"
                outlined
                dense
                :loading="isLoadingBudget"
                :disabled="isLoadingBudget"
                :class="{ 'budget-field-updated': budgetJustUpdated }"
              ></v-text-field>
            </v-col>
            <v-col cols="2" v-if="isLocation">
              <div class="text-left">
                <span>NetPack:</span>
              </div>
              <v-text-field
                v-model="updateNetPackValue"
                type="number"
                outlined
                dense
                disabled
                :class="{ 'budget-field-updated': budgetJustUpdated }"
              ></v-text-field>
            </v-col>
            <v-col cols="2" v-if="!getModelInfoLabelObject.flag_18_way">
              <div class="text-left">
                <span>
                  {{
                    isLocation ? "Время работы в потоке:" : "Рабочее время мин."
                  }}</span
                >
              </div>
              <v-text-field
                v-model="workingHoursInStream"
                type="number"
                outlined
                dense
              ></v-text-field>
            </v-col>
          </v-row>
          <v-row v-if="isLocation" dense>
            <v-col cols="12" class="pt-0">
              <div class="text-caption budget-status-line">
                <span v-if="isLoadingBudget" class="grey--text text--darken-1">
                  <v-progress-circular
                    indeterminate
                    size="14"
                    width="2"
                    color="primary"
                    class="mr-1"
                  ></v-progress-circular>
                  Подтягиваем актуальный бюджет по артиклю из plant-report…
                </span>
                <span
                  v-else-if="budgetJustUpdated"
                  class="success--text text--darken-1"
                >
                  <v-icon size="14" color="success" class="mr-1"
                    >mdi-check-circle</v-icon
                  >
                  Yield/KU/Speed подставлены из plant-report (БЮДЖЕТ MODEL)
                </span>
              </div>
            </v-col>
          </v-row>

          <v-divider class="mb-5"></v-divider>

          <!-- Простои -->
          <div class="text-left">
            <span class="red--text" v-if="downTimes.length === 0">
              Добавьте данные при необходимости
            </span>
          </div>
          <v-row v-for="(value, index) in downTimes" :key="value.id" dense>
            <v-col cols="12">
              <v-card outlined class="mb-4" elevation="2">
                <v-card-text class="pa-4">
                  <div class="d-flex justify-space-between align-center mb-4">
                    <span class="font-weight-bold text-caption"
                      >Простой {{ index + 1 }}</span
                    >
                    <v-btn
                      text
                      small
                      @click="deleteDowntime(index)"
                      color="error"
                    >
                      <v-icon>mdi-delete</v-icon>
                      <span class="ml-1">Удалить</span>
                    </v-btn>
                  </div>

                  <div class="horizontal-scroll-container">
                    <v-row
                      dense
                      class="flex-nowrap"
                      style="min-width: fit-content"
                    >
                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Участок:</span>
                        </div>
                        <v-autocomplete
                          :items="areasData"
                          item-text="area_title"
                          item-value="area_title"
                          v-model="value.area"
                          outlined
                          dense
                          hide-details
                        ></v-autocomplete>
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Вид простоя:</span>
                        </div>
                        <v-autocomplete
                          :items="downtimeTypes"
                          item-text="title"
                          item-value="value"
                          v-model="value.typeDownTime"
                          outlined
                          dense
                          hide-details
                        ></v-autocomplete>
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Время простоя, мин.:</span>
                        </div>
                        <v-text-field
                          v-model="value.timeDownTime"
                          type="number"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        v-if="!isLocation"
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Начало простоя:</span>
                        </div>
                        <v-text-field
                          v-model="value.time_start"
                          type="time"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        v-if="!isLocation"
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Окончание простоя:</span>
                        </div>
                        <v-text-field
                          v-model="value.time_end"
                          type="time"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Потери в шт.:</span>
                        </div>
                        <v-text-field
                          v-model="value.losses"
                          type="number"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        v-if="!getModelInfoLabelObject.flag_18_way"
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Модели:</span>
                        </div>
                        <v-autocomplete
                          :items="getRelatedModelData"
                          item-text="model"
                          item-value="id"
                          v-model="value.relatedModel"
                          outlined
                          dense
                          hide-details
                        ></v-autocomplete>
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left field-label-with-help">
                          <span class="text-no-wrap">Описание:</span>
                          <v-tooltip v-if="isLocation" bottom max-width="360">
                            <template v-slot:activator="{ on, attrs }">
                              <v-icon
                                v-bind="attrs"
                                small
                                class="field-help-icon"
                                color="#8a94a6"
                                v-on="on"
                              >
                                mdi-information-outline
                              </v-icon>
                            </template>
                            <span>{{ downtimeFieldHints.description }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field
                          v-model="value.description"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left field-label-with-help">
                          <span class="text-no-wrap">Корневая причина:</span>
                          <v-tooltip v-if="isLocation" bottom max-width="360">
                            <template v-slot:activator="{ on, attrs }">
                              <v-icon
                                v-bind="attrs"
                                small
                                class="field-help-icon"
                                color="#8a94a6"
                                v-on="on"
                              >
                                mdi-information-outline
                              </v-icon>
                            </template>
                            <span>{{ downtimeFieldHints.rootCause }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field
                          v-model="value.rootCause"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left field-label-with-help">
                          <span class="text-no-wrap">Действия:</span>
                          <v-tooltip v-if="isLocation" bottom max-width="360">
                            <template v-slot:activator="{ on, attrs }">
                              <v-icon
                                v-bind="attrs"
                                small
                                class="field-help-icon"
                                color="#8a94a6"
                                v-on="on"
                              >
                                mdi-information-outline
                              </v-icon>
                            </template>
                            <span>{{ downtimeFieldHints.actions }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field
                          v-model="value.measuresTaken"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>
                    </v-row>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>

          <div class="d-flex align-center justify-end mt-3">
            <v-btn text small @click="addDowntime">
              <span class="mr-2">Добавить простой</span>
              <div class="icon-circle">
                <v-icon small class="white--text">mdi-plus</v-icon>
              </div>
            </v-btn>
          </div>

          <v-divider class="mt-5 mb-5"></v-divider>

          <!-- Дефекты -->
          <div class="text-left">
            <span class="font-weight-bold"
              >Итого дефектов: {{ totalDefects }} шт.</span
            >
          </div>
          <div class="text-left">
            <span class="red--text" v-if="defects.length === 0">
              Добавьте данные при необходимости
            </span>
          </div>

          <v-row v-for="(value, index) in defects" :key="value.id" dense>
            <v-col cols="12">
              <v-card outlined class="mb-4" elevation="2">
                <v-card-text class="pa-4">
                  <div class="d-flex justify-space-between align-center mb-4">
                    <span class="font-weight-bold text-caption"
                      >Дефект {{ index + 1 }}</span
                    >
                    <v-btn
                      text
                      small
                      @click="deleteDefect(index)"
                      color="error"
                    >
                      <v-icon>mdi-delete</v-icon>
                      <span class="ml-1">Удалить</span>
                    </v-btn>
                  </div>

                  <div class="horizontal-scroll-container">
                    <v-row
                      dense
                      class="flex-nowrap"
                      style="min-width: fit-content"
                    >
                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span>Дефект 1-го уровня:</span>
                        </div>
                        <v-autocomplete
                          :items="getDefectsFirstLevel"
                          item-text="title"
                          item-value="id"
                          v-model="value.defectFirstLevel"
                          @change="onDefectFirstLevelChange(value, $event)"
                          outlined
                          dense
                          clearable
                        />
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span>Дефект 2-го уровня:</span>
                        </div>
                        <v-autocomplete
                          :items="
                            value.defectFirstLevel != null
                              ? getAllDefectsSecondLevelFlat.filter(
                                  (d) => d.id_1lvl === value.defectFirstLevel,
                                )
                              : getAllDefectsSecondLevelFlat
                          "
                          item-text="title"
                          item-value="id"
                          v-model="value.defectSecondLevel"
                          @change="onDefectSecondLevelChange(value, $event)"
                          outlined
                          dense
                          clearable
                        />
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left"><span>Участок:</span></div>
                        <v-autocomplete
                          :items="areasData"
                          item-text="area_title"
                          item-value="id"
                          v-model="value.areaId"
                          outlined
                          dense
                          hide-details
                        />
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left"><span>Потери в шт.:</span></div>
                        <v-text-field
                          v-model="value.quantity"
                          type="number"
                          outlined
                          dense
                        />
                      </v-col>

                      <v-col
                        cols="1"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left">
                          <span>{{ isLocation ? "НП" : "Ремонт" }}/Брак:</span>
                        </div>
                        <v-autocomplete
                          :items="isNpOrScrap"
                          v-model="value.nrftOrScrap"
                          outlined
                          dense
                        />
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left field-label-with-help">
                          <span>Описание:</span>
                          <v-tooltip v-if="isLocation" bottom max-width="360">
                            <template v-slot:activator="{ on, attrs }">
                              <v-icon
                                v-bind="attrs"
                                small
                                class="field-help-icon"
                                color="#8a94a6"
                                v-on="on"
                              >
                                mdi-information-outline
                              </v-icon>
                            </template>
                            <span>{{ fieldHints.description }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field
                          v-model="value.description"
                          outlined
                          dense
                        />
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left field-label-with-help">
                          <span>Корневая причина:</span>
                          <v-tooltip v-if="isLocation" bottom max-width="360">
                            <template v-slot:activator="{ on, attrs }">
                              <v-icon
                                v-bind="attrs"
                                small
                                class="field-help-icon"
                                color="#8a94a6"
                                v-on="on"
                              >
                                mdi-information-outline
                              </v-icon>
                            </template>
                            <span>{{ fieldHints.rootCause }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field v-model="value.root" outlined dense />
                      </v-col>

                      <v-col
                        cols="2"
                        class="d-flex flex-column"
                        style="min-width: 0"
                      >
                        <div class="text-left field-label-with-help">
                          <span>Действия:</span>
                          <v-tooltip v-if="isLocation" bottom max-width="360">
                            <template v-slot:activator="{ on, attrs }">
                              <v-icon
                                v-bind="attrs"
                                small
                                class="field-help-icon"
                                color="#8a94a6"
                                v-on="on"
                              >
                                mdi-information-outline
                              </v-icon>
                            </template>
                            <span>{{ fieldHints.actions }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field v-model="value.measures" outlined dense />
                      </v-col>
                    </v-row>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>

          <div class="d-flex align-center justify-end mt-3">
            <v-btn text small @click="addDefect">
              <span class="mr-2">Добавить дефект</span>
              <div class="icon-circle">
                <v-icon small class="white--text">mdi-plus</v-icon>
              </div>
            </v-btn>
          </div>

          <v-divider class="mt-5 mb-5"></v-divider>

          <!--
						ЗАКОММЕНТИРОВАНО ПЕРЕД МЕРДЖЕМ В ОСНОВНУЮ ВЕТКУ - раскомментировать
						в новой отдельной ветке (закрывающий тег комментария в конце блока).

						Корректирующие действия - черновой блок (пункт из внешнего ТЗ,
						бэкенд под него пока не готов). Пока только на фронте - поля и
						вёрстка продублированы с блока «Простои». В payload сохранения
						модели не попадает - сохранять пока некуда.

					<div class="text-left">
						<span class="red--text" v-if="correctiveActions.length === 0">
							Добавьте данные при необходимости
						</span>
					</div>
					<v-row
						v-for="(value, index) in correctiveActions"
						:key="value.id"
						dense
					>
						<v-col cols="12">
							<v-card outlined class="mb-4" elevation="2">
								<v-card-text class="pa-4">
									<div class="d-flex justify-space-between align-center mb-4">
										<span class="font-weight-bold text-caption"
											>Корректирующее действие {{ index + 1 }}</span
										>
										<v-btn
											text
											small
											@click="deleteCorrectiveAction(index)"
											color="error"
										>
											<v-icon>mdi-delete</v-icon>
											<span class="ml-1">Удалить</span>
										</v-btn>
									</div>

									<div class="horizontal-scroll-container">
										<v-row
											dense
											class="flex-nowrap"
											style="min-width: fit-content"
										>
											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Участок:</span>
												</div>
												<v-autocomplete
													:items="areasData"
													item-text="area_title"
													item-value="area_title"
													v-model="value.area"
													outlined
													dense
													hide-details
												></v-autocomplete>
											</v-col>

											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Вид простоя:</span>
												</div>
												<v-autocomplete
													:items="downtimeTypes"
													item-text="title"
													item-value="value"
													v-model="value.typeDownTime"
													outlined
													dense
													hide-details
												></v-autocomplete>
											</v-col>

											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Время простоя, мин.:</span>
												</div>
												<v-text-field
													v-model="value.timeDownTime"
													type="number"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>

											<v-col
												v-if="!isLocation"
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Начало простоя:</span>
												</div>
												<v-text-field
													v-model="value.time_start"
													type="time"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>

											<v-col
												v-if="!isLocation"
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Окончание простоя:</span>
												</div>
												<v-text-field
													v-model="value.time_end"
													type="time"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>

											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Потери в шт.:</span>
												</div>
												<v-text-field
													v-model="value.losses"
													type="number"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>

											<v-col
												v-if="!getModelInfoLabelObject.flag_18_way"
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left">
													<span class="text-no-wrap">Модели:</span>
												</div>
												<v-autocomplete
													:items="getRelatedModelData"
													item-text="model"
													item-value="id"
													v-model="value.relatedModel"
													outlined
													dense
													hide-details
												></v-autocomplete>
											</v-col>

											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left field-label-with-help">
													<span class="text-no-wrap">Описание:</span>
													<v-tooltip v-if="isLocation" bottom max-width="360">
														<template v-slot:activator="{ on, attrs }">
															<v-icon
																v-bind="attrs"
																small
																class="field-help-icon"
																color="#8a94a6"
																v-on="on"
															>
																mdi-information-outline
															</v-icon>
														</template>
														<span>{{ downtimeFieldHints.description }}</span>
													</v-tooltip>
												</div>
												<v-text-field
													v-model="value.description"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>

											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left field-label-with-help">
													<span class="text-no-wrap">Корневая причина:</span>
													<v-tooltip v-if="isLocation" bottom max-width="360">
														<template v-slot:activator="{ on, attrs }">
															<v-icon
																v-bind="attrs"
																small
																class="field-help-icon"
																color="#8a94a6"
																v-on="on"
															>
																mdi-information-outline
															</v-icon>
														</template>
														<span>{{ downtimeFieldHints.rootCause }}</span>
													</v-tooltip>
												</div>
												<v-text-field
													v-model="value.rootCause"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>

											<v-col
												cols="2"
												class="d-flex flex-column"
												style="min-width: 0"
											>
												<div class="text-left field-label-with-help">
													<span class="text-no-wrap">Действия:</span>
													<v-tooltip v-if="isLocation" bottom max-width="360">
														<template v-slot:activator="{ on, attrs }">
															<v-icon
																v-bind="attrs"
																small
																class="field-help-icon"
																color="#8a94a6"
																v-on="on"
															>
																mdi-information-outline
															</v-icon>
														</template>
														<span>{{ downtimeFieldHints.actions }}</span>
													</v-tooltip>
												</div>
												<v-text-field
													v-model="value.measuresTaken"
													outlined
													dense
													hide-details
												></v-text-field>
											</v-col>
										</v-row>
									</div>
								</v-card-text>
							</v-card>
						</v-col>
					</v-row>

					<div class="d-flex align-center justify-end mt-3">
						<v-btn text small @click="addCorrectiveAction">
							<span class="mr-2">Добавить корректирующее действие</span>
							<div class="icon-circle">
								<v-icon small class="white--text">mdi-plus</v-icon>
							</div>
						</v-btn>
					</div>
					-->

          <!-- <v-divider class="mt-5 mb-5"></v-divider> -->

          <!-- Участки -->
          <div class="mt-3">
            <div class="text-left">
              <span
                class="font-weight-bold"
                :class="{ 'red--text': difference !== totalDefects }"
                >Разница: {{ difference }} шт.</span
              >
            </div>
          </div>
          <div class="text-left">
            <span class="red--text" v-if="areas.length === 0">
              Добавьте данные при необходимости
            </span>
          </div>
          <v-row v-for="(value, index) in areas" :key="value.id" dense>
            <v-col cols="12">
              <v-card outlined class="mb-4" elevation="2">
                <v-card-text class="pa-4">
                  <div class="d-flex justify-space-between align-center mb-4">
                    <span class="font-weight-bold text-caption"
                      >Участок {{ index + 1 }}</span
                    >
                    <v-btn
                      text
                      small
                      @click="deleteArea(index)"
                      color="error"
                      v-if="!disabledInOut"
                    >
                      <v-icon>mdi-delete</v-icon>
                      <span class="ml-1">Удалить</span>
                    </v-btn>
                  </div>

                  <v-row dense>
                    <v-col cols="3">
                      <div class="text-left">
                        <span>Участок:</span>
                      </div>
                      <v-autocomplete
                        :items="areasData"
                        item-text="area_title"
                        item-value="area_title"
                        v-model="value.area"
                        outlined
                        dense
                        :disabled="disabledInOut"
                      ></v-autocomplete>
                    </v-col>
                    <v-col cols="3">
                      <div class="text-left">
                        <span
                          >{{
                            isLocation
                              ? "Вход"
                              : "Общее количество произведенного, шт"
                          }}:</span
                        >
                      </div>
                      <v-text-field
                        v-model="value.in"
                        type="number"
                        outlined
                        dense
                        :disabled="disabledInOut"
                        persistent-hint
                      ></v-text-field>
                    </v-col>
                    <v-col cols="3">
                      <div class="text-left">
                        <span
                          >{{
                            isLocation
                              ? "Выход"
                              : "Общее количество годного, шт"
                          }}:</span
                        >
                      </div>
                      <v-text-field
                        v-model="value.out"
                        type="number"
                        outlined
                        dense
                        :disabled="disabledInOut"
                      ></v-text-field>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>

          <div class="d-flex align-center justify-end mt-3">
            <v-btn text small @click="addArea" v-if="!disabledInOut">
              <span class="mr-2">Добавить участок</span>
              <div class="icon-circle">
                <v-icon small class="white--text">mdi-plus</v-icon>
              </div>
            </v-btn>
          </div>
        </v-form>
      </div>
    </template>

    <template #footer>
      <div class="d-flex justify-end pa-4">
        <v-btn
          class="white--text"
          style="background-color: #718896"
          @click="closeDialog"
        >
          Отмена
        </v-btn>
        <v-btn
          class="ml-2 white--text"
          style="background-color: #2d2d2d"
          :disabled="!isFormValid"
          @click="saveModelData"
        >
          Сохранить
        </v-btn>
      </div>
    </template>
  </BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes";
import { mapGetters, mapState } from "vuex";
import shiftLegacyStoreMixin from "../shiftLegacyStoreMixin.js";
import { BASE_LOCATION } from "@/config/appEnv";

/**
 * @component AddNewModelDialog
 * @description Компонент диалога добавления новой модели
 */
export default {
  mixins: [shiftLegacyStoreMixin],
  components: {
    BaseDialog,
  },
  props: {
    /**
     * @prop {Boolean} isShowDialogNewModel - Флаг отображения диалога
     */
    isShowDialogNewModel: {
      type: Boolean,
      required: true,
    },
  },

  beforeDestroy() {
    clearTimeout(this._budgetFlashTimeout);
  },

  data() {
    return {
      selectedTypeArticle: null,
      /**
       * @data {Array} downTimes - Массив простоев
       */
      downTimes: [],
      /**
       * @data {Array} correctiveActions - Черновой блок «Корректирующие действия»,
       *   пока только на фронте - см. комментарий над вёрсткой блока. Не сохраняется
       *   на бэк, сбрасывается при закрытии/открытии диалога вместе с остальной формой.
       */
      correctiveActions: [],
      /**
       * @data {Array} defects - Массив дефектов
       */
      defects: [],
      /**
       * @data {Array} areas - Массив участков
       */
      areas: [],
      downtimeFieldHints: {
        description:
          "1. Заполнить описание простоя. Опишите суть остановки, участок или оборудование, где возник простой, и другие важные детали. Например: замятие на участке подачи, ожидание материала, поломка оснастки.",
        rootCause:
          "2. Укажите корневую причину простоя, если она известна. Если причина предполагаемая — отметьте это.",
        actions:
          "3. Опишите предпринятые действия. Например: устранение замятия, замена детали, вызов наладчика, передача информации мастеру.",
      },
      fieldHints: {
        description:
          "1. Заполнить описание дефекта. Обязательно надо описать модель, место дефекта, добавить еще детали, если есть. Например: недопрессовка в зоне коннектора, включение оловянное, царапина на расстоянии от верхней кромки и от боковой с указанием расстояния. Зафиксировать фото или оставить образец.",
        rootCause:
          "2. Если вы нашли корневую причину, укажите ее. Если причина потенциальная, укажите, что она потенциальная.",
        actions:
          "3. Опишите, что сделали. Например: в случае обнаружения царапин проверить потенциальные места возникновения, передать информацию для проверки мастерам с предыдущих участков, передать информацию о проблеме следующим участкам, настройка, корректировка режима и т.д.",
      },

      /**
       * @data {String|null} model - Название модели
       */
      model: null,
      /**
       * @data {String|null} article - Артикль
       */
      article: null,
      /**
       * @data {String|null} searchArticle - Поиск артиклей
       */
      searchArticle: null,
      /**
       * @data {Array} articleSuggestions - Подсказки артиклей
       */
      articleSuggestions: [],

      /**
       * @data {String|null} selectTypeOfModel - Тип модели
       */
      selectTypeOfModel: null,
      /**
       * @data {Boolean} isLoadingBudget - Идёт запрос бюджета по артиклю к plant-report
       */
      isLoadingBudget: false,
      /**
       * @data {Boolean} budgetJustUpdated - Флаг для кратковременной подсветки полей
       * сразу после того, как в них подставились значения из plant-report
       */
      budgetJustUpdated: false,
      /**
       * @data {Number|null} yeld - Бюджет Yield
       */
      yeld: 0,
      /**
       * @data {Number|null} ku - Бюджет KU
       */
      ku: 0,
      /**
       * @data {Number|null} speed - Бюджет Speed
       */
      speed: 0,
      /**
       * @data {Number|null} netPak - NetPack
       */
      netPak: null,
      /**
       * @data {Number|null} workingHoursInStream - Время работы в потоке
       */
      workingHoursInStream: null,

      /**
       * @data {Boolean} isShowAreas - Флаг отображения участков наработки
       */
      isShowAreas: false,
      /**
       * @data {Array} localSelectedAreas - Выбранные участки наработки
       */
      localSelectedAreas: [],

      /**
       * @data {Number|null} relatedModelId - ID связанной модели
       */
      relatedModelId: null,
    };
  },

  computed: {
    ...mapGetters("getAreasInDefects", [
      "getDefectsFirstLevel",
      "getAllDefectsSecondLevelFlat",
    ]),
    ...mapGetters("getAreaListModelWork", ["areasData", "selectedAreaID"]),
    ...mapGetters("getArticleBudgetDefaults", ["getArticleBudgetDefaults"]),

    flagTwoWay() {
      return this.shiftLegacyStoreState.flagTwoWay;
    },
    ...mapState("getRelatedModelNew", ["relatedModel"]),
    getModelInfoLabelObject() {
      return this.shiftLegacyGetter("getModelInfoLabelObject") || {};
    },

    getRelatedModelData() {
      return this.shiftLegacyGetter("getRelatedModelData") || [];
    },
    getFinanceData() {
      return this.shiftLegacyGetter("getFinanceData") || [];
    },
    getFlagSbs() {
      return this.shiftLegacyGetter("getFlagSbs") || false;
    },

    /**
     * @computed updateNetPackValue
     * @description Автоматический расчет значения NetPack
     * @returns {number|string} Рассчитанное значение NetPack
     */
    updateNetPackValue() {
      if (
        this.yeld === "" ||
        this.yeld === null ||
        this.yeld === undefined ||
        this.ku === "" ||
        this.ku === null ||
        this.ku === undefined ||
        this.speed === "" ||
        this.speed === null ||
        this.speed === undefined
      ) {
        return "";
      }

      const yeldNum = Number(this.yeld);
      const kuNum = Number(this.ku);
      const speedNum = Number(this.speed);

      if (isNaN(yeldNum) || isNaN(kuNum) || isNaN(speedNum)) {
        return "";
      }

      const result = (yeldNum * kuNum * speedNum) / 10000;
      return Number(result.toFixed(2));
    },

    /**
     * @computed localShowDialog
     * @description Двусторонняя привязка для управления диалогом
     */
    localShowDialog: {
      get() {
        return this.isShowDialogNewModel;
      },
      set(value) {
        this.$emit("update:isShowDialogNewModel", value);
      },
    },

    /**
     * @computed downtimeTypes
     * @description Типы простоев из констант
     * @returns {Array} Массив типов простоев
     */
    downtimeTypes() {
      return DOWNTIME_TYPES;
    },

    /**
     * @computed totalDefects
     * @description Общее количество дефектов
     * @returns {number} Сумма всех дефектов
     */
    totalDefects() {
      return this.defects.reduce((sum, defect) => {
        const value =
          defect.quantity === "" ||
          defect.quantity === null ||
          defect.quantity === undefined
            ? 0
            : Number(defect.quantity);
        return sum + value;
      }, 0);
    },

    /**
     * @computed difference
     * @description Разница между входом и выходом
     * @returns {number} Разница между максимальным входом и минимальным выходом
     */
    difference() {
      if (this.areas.length === 0) return 0;

      let maxIn = -Infinity;
      let minOut = Infinity;

      this.areas.forEach((area) => {
        const inVal =
          area.in === "" || area.in === null || area.in === undefined
            ? NaN
            : Number(area.in);
        const outVal =
          area.out === "" || area.out === null || area.out === undefined
            ? NaN
            : Number(area.out);

        if (!isNaN(inVal)) maxIn = Math.max(maxIn, inVal);
        if (!isNaN(outVal)) minOut = Math.min(minOut, outVal);
      });

      if (maxIn === -Infinity || minOut === Infinity) return 0;

      return maxIn - minOut;
    },

    /**
     * @computed isFormValid
     * @description Валидация обязательных полей и всех добавленных дефектов
     * @returns {boolean} Результат валидации
     */

    isFormValid() {
      const hasRequiredFieldsBor =
        this.model && this.article && this.selectTypeOfModel;
      const hasRequiredFieldsJSS = this.model && this.article;
      if (this.isLocation) {
        if (!hasRequiredFieldsBor) return false;
      } else {
        if (!hasRequiredFieldsJSS) return false;
      }

      if (this.defects.length === 0) return true;

      return this.defects.every((defect) => {
        return (
          defect.defectFirstLevel != null &&
          defect.defectSecondLevel != null &&
          defect.areaId != null
        );
      });
    },

    /**
     * @computed seriesItems
     * @description Опции для поля Серия/Развитие/Вжигание/SBS; SBS доступна только при getFlagSbs === true
     * @returns {Array<{value: string}>}
     */
    seriesItems() {
      if (this.isLocation) {
        const base = [
          {
            value: "Серия",
            apiTitle: "Серия",
          },
          {
            value: "Развитие",
            apiTitle: "Развитие",
          },
          {
            value: "Вжигание",
            apiTitle: "Вжигание",
          },
        ];
        return this.getFlagSbs ? [...base, "SBS"] : base;
      } else {
        return [
          {
            value: "Серия",
            apiTitle: "Серия",
          },
          {
            value: "Новый проект",
            apiTitle: "Развитие",
          },
        ];
      }
    },

    /**
     * @computed getLocation
     * @description получение env переменной для определения локации
     */
    isLocation() {
      return BASE_LOCATION === "Bor";
    },

    isNpOrScrap() {
      if (this.isLocation) {
        return ["НП", "Брак"];
      } else {
        return ["Ремонт", "Брак"];
      }
    },

    /**
     * @computed seriesLabel
     * @description Подпись для поля выбора; включает SBS только при getFlagSbs === true
     */
    seriesLabel() {
      if (this.isLocation) {
        if (this.getFlagSbs === true) {
          return "Серия/Развитие/Вжигание/SBS:";
        } else {
          return "Серия/Развитие/Вжигание:";
        }
      } else {
        return "Серия/Новый проект:";
      }
    },

    /**
     * @computed areaTitleNormalized
     * @description Нормализованное название участка (trim + lowerCase) c fallback из другого стора
     */
    areaTitleNormalized() {
      const fromMaster = this.getModelInfoLabelObject?.area_title;
      const fromShift = this.shiftLegacyGetter(
        "getModelInfoLabelObject",
      )?.area_title;
      const value = fromMaster || fromShift || "";
      return String(value);
    },

    disabledInOut() {
      return this.getModelInfoLabelObject?.flag_18_way === true ? true : false;
    },
  },

  methods: {
    // Локальное "ЧЧ:мм" из type="time"-инпута → ISO-строка
    // (эпоха-заглушка 1970-01-01, только время имеет смысл)
    timeStringToIso(timeString) {
      const [hours, minutes] = timeString.split(":").map(Number);
      return new Date(1970, 0, 1, hours, minutes, 0, 0).toISOString();
    },

    /**
     * Обработчик выбора дефекта второго уровня
     * Автоматически устанавливает соответствующий дефект первого уровня
     */
    onDefectSecondLevelChange(defectItem, selectedId) {
      if (!selectedId) {
        defectItem.defectFirstLevel = null;
        return;
      }

      const secondLevelDefect = this.getAllDefectsSecondLevelFlat.find(
        (d) => d.id === selectedId,
      );

      if (secondLevelDefect && secondLevelDefect.id_1lvl != null) {
        defectItem.defectFirstLevel = secondLevelDefect.id_1lvl;
      } else {
        defectItem.defectFirstLevel = null;
      }
    },
    onDefectFirstLevelChange(defectItem, selectedId) {
      defectItem.defectSecondLevel = null;
    },
    /**
     * @method setDefaultValues
     * @description Установка значений по умолчанию из финансовых данных
     */
    setDefaultValues() {
      if (this.isLocation) {
        if (this.getFinanceData) {
          this.yeld = this.getFinanceData.b_yield ?? 0;
          this.ku = this.getFinanceData.b_ku ?? 0;
          this.speed = this.getFinanceData.b_speed ?? 0;
        } else {
          this.yeld = this.yeld ?? 0;
          this.ku = this.ku ?? 0;
          this.speed = this.speed ?? 0;
        }
      } else {
        this.yeld = null;
        this.ku = null;
      }
    },

    /**
     * @method onArticleSelected
     * @description Обработчик выбора артикли. Для Bor дополнительно подтягивает
     * актуальные Yield/KU/Speed по этому артиклю из plant-report (getBudgetFlex_model);
     * при отсутствии данных остаётся на дефолтах из setDefaultValues()/getFinanceData.
     */
    async onArticleSelected() {
      if (this.article) {
        const selected = this.articleSuggestions.find(
          (item) => item.materialoldid === this.article,
        );
        if (selected) {
          this.model = selected.materialname;

          if (!this.isLocation) {
            this.yeld = selected.acceptable_marriage ?? null;
            this.ku = selected.production_rate ?? null;
            this.selectedTypeArticle = selected.type_article;
          }
        }

        if (this.isLocation) {
          // сброс к дефолтам смены перед подгрузкой бюджета нового артикля,
          // иначе при отсутствии бюджета у нового артикля остаются цифры предыдущего
          this.setDefaultValues();
          this.isLoadingBudget = true;
          try {
            const budget = await this.$store.dispatch(
              "getArticleBudgetDefaults/fetchArticleBudgetDefaults",
              { article: this.article },
            );
            if (budget) {
              this.yeld = budget.yeld ?? this.yeld;
              this.ku = budget.ku ?? this.ku;
              this.speed = budget.speed ?? this.speed;
              this.flashBudgetUpdated();
            }
          } finally {
            this.isLoadingBudget = false;
          }
        }
      } else {
        this.model = null;
        if (!this.isLocation) {
          this.yeld = null;
          this.ku = null;
        } else {
          this.setDefaultValues();
        }
      }
    },

    /**
     * @method flashBudgetUpdated
     * @description Кратковременно подсвечивает поля Yield/KU/Speed/NetPack сразу
     * после автоподстановки значений из plant-report
     */
    flashBudgetUpdated() {
      this.budgetJustUpdated = true;
      clearTimeout(this._budgetFlashTimeout);
      this._budgetFlashTimeout = setTimeout(() => {
        this.budgetJustUpdated = false;
      }, 1500);
    },
    /**
     * @method downtimeGroup
     * @description Создание нового элемента простоя
     * @returns {Object} Объект нового простоя
     */
    downtimeGroup() {
      return {
        id: Date.now() + Math.random(),
        area: null,
        typeDownTime: null,
        timeDownTime: null,
        losses: null,
        relatedModel: null,
        description: "",
        rootCause: "",
        measuresTaken: "",
        time_start: null,
        time_end: null,
      };
    },

    /**
     * @method defectGroup
     * @description Создание нового элемента дефекта
     * @returns {Object} Объект нового дефекта
     */
    defectGroup() {
      return {
        id: Date.now() + Math.random(),
        areaId: null,
        defectFirstLevel: null,
        defectSecondLevel: null,
        quantity: null,
        nrftOrScrap: null,
        description: null,
        root: "",
        measures: "",
      };
    },

    /**
     * @method areasGroup
     * @description Создание нового элемента участка
     * @returns {Object} Объект нового участка
     */
    areasGroup() {
      return {
        id: Date.now() + Math.random(),
        area: null,
        in: null,
        out: null,
      };
    },

    /**
     * @method addDowntime
     * @description Добавление нового простоя
     */
    addDowntime() {
      this.downTimes.push(this.downtimeGroup());
    },

    /**
     * @method correctiveActionGroup
     * @description Создание нового элемента черновика «Корректирующие действия» -
     *   поля продублированы с downtimeGroup(), см. комментарий над вёрсткой блока.
     * @returns {Object} Объект новой карточки
     */
    correctiveActionGroup() {
      return {
        id: Date.now() + Math.random(),
        area: null,
        typeDownTime: null,
        timeDownTime: null,
        losses: null,
        relatedModel: null,
        description: "",
        rootCause: "",
        measuresTaken: "",
        time_start: null,
        time_end: null,
      };
    },

    /**
     * @method addCorrectiveAction
     * @description Добавление новой карточки в черновой блок «Корректирующие действия»
     */
    addCorrectiveAction() {
      this.correctiveActions.push(this.correctiveActionGroup());
    },

    /**
     * @method deleteCorrectiveAction
     * @description Удаление карточки из чернового блока «Корректирующие действия»
     * @param {number} index - Индекс удаляемой карточки
     */
    deleteCorrectiveAction(index) {
      this.correctiveActions.splice(index, 1);
    },

    /**
     * @method deleteDowntime
     * @description Удаление простоя
     * @param {number} index - Индекс удаляемого простоя
     */
    deleteDowntime(index) {
      this.downTimes.splice(index, 1);
    },

    /**
     * @method addDefect
     * @description Добавление нового дефекта
     */
    addDefect() {
      this.defects.push(this.defectGroup());
    },

    /**
     * @method deleteDefect
     * @description Удаление дефекта
     * @param {number} index - Индекс удаляемого дефекта
     */
    deleteDefect(index) {
      this.defects.splice(index, 1);
    },

    /**
     * @method addArea
     * @description Добавление нового участка
     */
    addArea() {
      const lastArea = this.areas[this.areas.length - 1];
      const nextInValue = lastArea && lastArea.out ? lastArea.out : "";

      if (this.areas.length === 0) {
        this.areas.push({
          id: Date.now() + Math.random(),
          area: null,
          in: nextInValue,
          out: null,
          inLocked: false,
        });
      } else {
        this.$set(this.areas[this.areas.length - 1], "inLocked", false);

        this.areas.push({
          id: Date.now() + Math.random(),
          area: null,
          in: nextInValue,
          out: null,
          inLocked: true,
        });
      }
    },

    /**
     * @method deleteArea
     * @description Удаление участка
     * @param {number} index - Индекс удаляемого участка
     */
    deleteArea(index) {
      this.areas.splice(index, 1);
    },

    /**
     * @method closeDialog
     * @description Закрытие диалога
     */
    closeDialog() {
      this.localShowDialog = false;
    },

    /**
     * @method saveModelData
     * @description Сохранение данных модели
     * @async
     */
    async saveModelData() {
      const payload = {
        id_shift: this.$route.params.id,
        model: this.model,
        article: this.article,
        Series_Development: this.isLocation
          ? this.selectTypeOfModel
          : this.selectedTypeArticle,
        related_model_id: this.relatedModelId,
        yield_bud: this.yeld,
        ku_bud: this.ku,
        speed_bud: this.speed,
        NetPack: this.updateNetPackValue,
        time: this.workingHoursInStream,

        defects: this.defects.map((defect) => ({
          new_id_area: defect.areaId,
          new_id_defect_1lvl: defect.defectFirstLevel,
          new_id_defect_2lvl: defect.defectSecondLevel,
          quant: defect.quantity,
          type_defect: this.isLocation
            ? defect.nrftOrScrap === "НП"
              ? "nrft"
              : "scrap"
            : defect.nrftOrScrap === "Ремонт"
            ? "nrft"
            : "scrap",
          description: defect.description,
          reason: defect.root,
          measures: defect.measures,
        })),

        down_timers: this.downTimes.map((downTime) => ({
          area: downTime.area,
          type_downtime: downTime.typeDownTime,
          time_downtime: downTime.timeDownTime,
          losses: downTime.losses,
          brl4_brl6_connection: "",
          description: downTime.description,
          root_cause: downTime.rootCause,
          measures_taken: downTime.measuresTaken,
          time_start: downTime.time_start
            ? this.timeStringToIso(downTime.time_start)
            : null,
          time_end: downTime.time_end
            ? this.timeStringToIso(downTime.time_end)
            : null,
          status_auto: false,
        })),

        area_in_out: this.areas.map((area) => ({
          area: area.area,
          in: area.in,
          out: area.out,
        })),

        area_list_work: this.localSelectedAreas,
      };

      this.$emit("saveModelData", payload);
      this.resetForm();

      this.localShowDialog = false;
    },

    /**
     * @method handleCheckboxChange
     * @description Обработчик изменения чекбоксов участков наработки
     * @param {number} id - ID участка
     * @param {boolean} value - Значение чекбокса
     */
    handleCheckboxChange(id, value) {
      const index = this.localSelectedAreas.indexOf(id);

      if (value && index === -1) {
        this.localSelectedAreas.push(id);
      } else if (!value && index !== -1) {
        this.localSelectedAreas.splice(index, 1);
      }
    },

    /**
     * @method initializeSelectedAreas
     * @description Инициализация выбранных участков наработки
     */
    initializeSelectedAreas() {
      if (this.areasData.length > 0) {
        this.localSelectedAreas = [...this.selectedAreaID];
      }
    },

    /**
     * @method resetForm
     * @description Сброс всех полей формы к начальным значениям
     */
    resetForm() {
      this.model = null;
      this.article = null;
      this.searchArticle = null;
      this.selectTypeOfModel = null;
      this.yeld = 0;
      this.ku = 0;
      this.speed = 0;
      this.netPak = 0;
      this.workingHoursInStream = 0;
      this.relatedModelId = null;

      // Сброс массивов
      this.downTimes = [];
      this.correctiveActions = [];
      this.defects = [];
      this.areas = [];
      this.localSelectedAreas = [];
      this.articleSuggestions = [];

      this.isShowAreas = false;
    },

    async getModelsByArticle() {
      try {
        const suggestions = await this.$store.dispatch(
          "getModelByArticle/fetchModelByArticle",
          "",
        );
        this.articleSuggestions = suggestions;
      } catch (error) {
        console.log(error);
      }
    },
  },

  watch: {
    /**
     * @watch selectTypeOfModel
     * @description Загрузка связанных моделей при изменении типа модели
     */
    selectTypeOfModel(value) {
      if (this.getModelInfoLabelObject.flag_two_way === true) {
        this.$store.dispatch("getRelatedModelNew/fetchRelatedModel", {
          shiftId: this.$route.params.id,
          seriesDevelopment: value,
        });
      }
    },

    /**
     * @watch areas
     * @description Автоматическое обновление значений входа при изменении участков
     */
    areas: {
      handler() {
        this.areas.forEach((area, index) => {
          if (index === 0) return;

          const prevArea = this.areas[index - 1];
          const expectedIn =
            prevArea && prevArea.out !== "" && prevArea.out != null
              ? prevArea.out
              : "";

          if (area.in !== expectedIn) {
            this.$set(area, "in", expectedIn);
          }
        });
      },
      deep: true,
      immediate: false,
    },

    /**
     * @watch localShowDialog
     * @description Инициализация данных при открытии диалога
     */
    async localShowDialog(isOpen) {
      if (isOpen) {
        try {
          this.setDefaultValues();

          this.$nextTick(() => {
            if (!this.isLocation) {
              this.getModelsByArticle();
            }

            this.initializeSelectedAreas();
          });
        } catch (error) {
          console.error("Ошибка при загрузке данных по умолчанию:", error);
        }
      }
    },

    /**
     * @watch areasData
     * @description Инициализация выбранных участков при изменении данных
     */
    areasData: {
      handler() {
        if (this.localShowDialog) {
          this.initializeSelectedAreas();
        }
      },
      deep: true,
    },

    /**
     * @watch article
     * @description Подстановка данных при выборе артикля
     */
    article() {
      this.onArticleSelected();
    },

    /**
     * @watch searchArticle
     * @description Поиск артиклей при изменении значения поиска
     */
    async searchArticle(value) {
      if (value && value.length >= 7) {
        try {
          const suggestions = await this.$store.dispatch(
            "getModelByArticle/fetchModelByArticle",
            value,
          );
          this.articleSuggestions = suggestions;
        } catch (error) {
          this.articleSuggestions = [];
          console.error("Ошибка загрузки артиклей:", error);
        }
      } else {
        this.articleSuggestions = [];
      }
    },
  },
};
</script>

<style scoped>
.budget-status-line {
  min-height: 20px;
  display: flex;
  align-items: center;
}

.budget-field-updated >>> .v-input__slot {
  animation: budget-field-flash 1.5s ease-out;
}

@keyframes budget-field-flash {
  0% {
    background-color: rgba(76, 175, 80, 0.25);
  }
  100% {
    background-color: transparent;
  }
}

.field-label-with-help {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.field-help-icon {
  cursor: help;
}

.icon-circle {
  background-color: #2d2d2d;
  width: 25px;
  height: 25px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.horizontal-scroll-container {
  overflow-x: auto;
  padding: 8px 0;
  margin: -8px -8px 8px; /* компенсируем отступы, если нужно */
}

.text-no-wrap {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.horizontal-scroll-container::-webkit-scrollbar {
  height: 6px;
}

.horizontal-scroll-container::-webkit-scrollbar-thumb {
  background: #ccc;
  border-radius: 3px;
}

.horizontal-scroll-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.series-type {
  color: #7c98d9 !important;
}

.other-type {
  color: #915ec8 !important;
}

.series-type-block {
  background-color: #7c98d9 !important;
  padding: 8px;
  border-radius: 5px;
  color: #f1f1f1;
}

.other-type-block {
  background-color: #915ec8 !important;
  padding: 10px;
  color: #f1f1f1;
  border-radius: 5px;
}
</style>
