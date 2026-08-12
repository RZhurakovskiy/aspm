<template>
  <div>
    <BaseDialog
      :value="localShowDialog"
      @input="(val) => (localShowDialog = val)"
      class="text-caption"
    >
      <template #header>
        <div class="text-subtitle-1">Редактирование модели</div>
      </template>

      <template #default>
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
              v-for="area in getAreaWorkBatch"
              :key="area.id"
              class="d-flex flex-wrap align-center"
              style="width: 25%"
            >
              <v-checkbox
                :disabled="area.status_work_batch_disable"
                v-model="localSelectedAreas"
                :value="area.id"
                color="#983221"
              ></v-checkbox>

              <span class="text-caption">{{ area.area_title }}</span>
            </div>
          </div>
        </div>

        <v-form class="mt-5">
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
                placeholder="Введите артикль"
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
                v-if="
                  !isLocation && (selectedTypeArticle || initialTypeArticle)
                "
                :class="[
                  (selectedTypeArticle || initialTypeArticle) === 'Серия'
                    ? 'series-type-block'
                    : 'other-type-block',
                ]"
              >
                <span class="font-weight-bold text-caption">
                  {{
                    (selectedTypeArticle || initialTypeArticle) === "Развитие"
                      ? "Новый проект"
                      : selectedTypeArticle || initialTypeArticle
                  }}
                </span>
              </div>
              <div v-if="isLocation">
                <div class="text-left">
                  <span>{{ seriesLabel }}</span>
                </div>
                <v-select
                  :items="seriesItems"
                  item-text="value"
                  item-value="value"
                  v-model="selectTypeOfModel"
                  outlined
                  dense
                  :disabled="getStatusWork"
                ></v-select>
              </div>
            </v-col>

            <v-col
              cols="3"
              v-if="
                getStatusRelated === false &&
                getModelInfoLabelObject.flag_two_way &&
                isLocation
              "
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
                :disabled="getStatusWork"
                outlined
                dense
              ></v-autocomplete>
            </v-col>

            <v-col v-if="getStatusRelated === true">
              <div class="text-left">
                <span>Модель привязана к: </span>
              </div>
              <div class="d-flex">
                <p>{{ relatedArticleModel }}</p>
                <v-btn
                  :disabled="getStatusWork"
                  @click="deleteRelatedModel()"
                  class="ml-2"
                  small
                  text
                >
                  <v-icon>mdi-close</v-icon>
                </v-btn>
              </div>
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
              ></v-text-field>
            </v-col>
            <v-col cols="2" v-if="isLocation">
              <div class="text-left">
                <span>NetPack:</span>
              </div>
              <v-text-field
                v-model="updateNetPackValue"
                outlined
                dense
                disabled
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
                type="number"
                v-model="workingHoursInStream"
                outlined
                dense
              ></v-text-field>
            </v-col>
          </v-row>

          <v-divider class="mb-5"></v-divider>

          <!-- Простои -->

          <div>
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
                    <div class="d-flex align-center" style="gap: 4px">
                      <v-menu
                        v-if="canMergeWithAny(index)"
                        offset-y
                        :close-on-content-click="true"
                      >
                        <template v-slot:activator="{ on, attrs }">
                          <v-btn
                            v-bind="attrs"
                            v-on="on"
                            text
                            small
                            color="#2d2d2d"
                          >
                            <v-icon small>mdi-merge</v-icon>
                            <span class="ml-1">Объединить</span>
                          </v-btn>
                        </template>
                        <v-list dense>
                          <v-list-item
                            v-for="item in getMergeableDowntimes(index)"
                            :key="item.index"
                            @click="mergeWith(index, item.index)"
                          >
                            <v-list-item-content>
                              <v-list-item-title>
                                {{ item.label }}
                              </v-list-item-title>
                              <v-list-item-subtitle
                                v-if="item.gapMinutes != null"
                              >
                                разрыв {{ item.gapMinutes }} мин
                              </v-list-item-subtitle>
                            </v-list-item-content>
                          </v-list-item>
                        </v-list>
                      </v-menu>
                      <v-btn
                        v-if="value.statusAuto"
                        text
                        small
                        color="#2d2d2d"
                        @click="openSplitDowntime(index)"
                      >
                        <v-icon small>mdi-call-split</v-icon>
                        <span class="ml-1">Разделить</span>
                      </v-btn>
                      <v-btn
                        v-else
                        text
                        small
                        @click="deleteDowntime(index)"
                        color="error"
                      >
                        <v-icon small>mdi-delete</v-icon>
                        <span class="ml-1">Удалить</span>
                      </v-btn>
                    </div>
                  </div>

                  <div class="horizontal-scroll-container">
                    <v-row
                      dense
                      class="flex-nowrap"
                      style="min-width: fit-content"
                    >
                      <v-col cols="2" class="flex-col-min">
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

                      <v-col cols="2" class="flex-col-min">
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

                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Время простоя, мин.:</span>
                        </div>
                        <v-text-field
                          v-model="value.timeDownTime"
                          type="number"
                          :disabled="value.statusAuto"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col v-if="!isLocation" cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Начало простоя:</span>
                        </div>
                        <v-text-field
                          v-model="value.time_start"
                          type="time"
                          :disabled="value.statusAuto"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col v-if="!isLocation" cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Окончание простоя:</span>
                        </div>
                        <v-text-field
                          v-model="value.time_end"
                          type="time"
                          :disabled="value.statusAuto"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col cols="2" class="flex-col-min">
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
                        v-if="getModelInfoLabelObject.flag_18_way"
                        cols="2"
                        class="flex-col-min"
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

                      <v-col cols="2" class="flex-col-min">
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

                      <v-col cols="2" class="flex-col-min">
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

                      <v-col cols="2" class="flex-col-min">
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

          <div
            v-if="!getModelInfoLabelObject.flag_auto_downtime"
            class="d-flex align-center justify-end mt-3"
          >
            <v-btn text small @click="addDowntime">
              <span class="mr-2">Добавить простой</span>
              <div class="icon-circle">
                <v-icon small class="white--text">mdi-plus</v-icon>
              </div>
            </v-btn>
          </div>
          <div v-else class="text-right mt-3 text-caption grey--text">
            Простои на этом участке фиксируются автоматически — ручное
            добавление отключено
          </div>

          <v-divider class="mt-5 mb-5"></v-divider>
          <!-- Дефекты -->
          <div>
            <span class="font-weight-bold"
              >Итого дефектов: {{ totalDefects }} шт.</span
            >
          </div>
          <div>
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
                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Дефект 1-го уровня:</span>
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
                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Дефект 2-го уровня:</span>
                        </div>
                        <v-autocomplete
                          :key="value.defectFirstLevel"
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
                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Участок:</span>
                        </div>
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
                      <v-col cols="1" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Потери в шт:</span>
                        </div>
                        <v-text-field
                          v-model="value.quantity"
                          type="number"
                          outlined
                          dense
                        />
                      </v-col>
                      <v-col cols="1" class="flex-col-min">
                        <div class="text-left">
                          <span>{{ isLocation ? "НП" : "Ремонт" }}/Брак:</span>
                        </div>
                        <v-autocomplete
                          :items="isNpOrScrap"
                          item-text="value"
                          item-value="value"
                          v-model="value.nrftOrScrap"
                          outlined
                          dense
                        />
                      </v-col>
                      <v-col cols="2" class="flex-col-min">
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
                            <span>{{ fieldHints.description }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field
                          v-model="value.description"
                          outlined
                          dense
                        />
                      </v-col>
                      <v-col cols="2" class="flex-col-min">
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
                            <span>{{ fieldHints.rootCause }}</span>
                          </v-tooltip>
                        </div>
                        <v-text-field v-model="value.root" outlined dense />
                      </v-col>
                      <v-col cols="2" class="flex-col-min">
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

          <v-row v-if="hasCorrectiveActionDiscrepancy" dense>
            <v-col cols="12">
              <v-card outlined class="mb-4" elevation="2">
                <v-card-text class="pa-4">
                  <div class="d-flex justify-space-between align-center mb-4">
                    <span class="font-weight-bold text-caption"
                      >Потери по времени</span
                    >
                  </div>

                  <div class="horizontal-scroll-container">
                    <v-row
                      dense
                      class="flex-nowrap"
                      style="min-width: fit-content"
                    >
                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Участок:</span>
                        </div>
                        <v-autocomplete
                          :items="areasData"
                          item-text="area_title"
                          item-value="id"
                          v-model="correctiveActions[0].areaId"
                          outlined
                          dense
                          hide-details
                        ></v-autocomplete>
                      </v-col>

                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Норма план, шт/час:</span>
                        </div>
                        <v-text-field
                          :value="
                            formatCorrectiveActionNumber(
                              Number(planProductionRate),
                            )
                          "
                          readonly
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                        <div class="text-left mt-2">
                          <span class="text-no-wrap">Цикл тайм план, сек:</span>
                        </div>
                        <v-text-field
                          :value="
                            formatCorrectiveActionNumber(
                              cycleTimeSeconds(planProductionRate),
                            )
                          "
                          readonly
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Норма факт, шт/час:</span>
                        </div>
                        <v-text-field
                          :value="formatCorrectiveActionNumber(Number(ku))"
                          readonly
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                        <div class="text-left mt-2">
                          <span class="text-no-wrap">Цикл тайм факт, сек:</span>
                        </div>
                        <v-text-field
                          :value="
                            formatCorrectiveActionNumber(cycleTimeSeconds(ku))
                          "
                          readonly
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col
                        cols="2"
                        class="flex-col-min"
                        style="position: relative"
                      >
                        <div class="text-left">
                          <span class="text-no-wrap">Потери в шт.:</span>
                        </div>
                        <v-text-field
                          :value="
                            formatCorrectiveActionNumber(
                              correctiveActionLossPieces(),
                            )
                          "
                          readonly
                          outlined
                          dense
                          hide-details
                          :class="{
                            'time-loss-field--ahead':
                              isCorrectiveActionTimeLossNegative(),
                          }"
                        ></v-text-field>
                        <div class="text-left mt-2">
                          <span class="text-no-wrap"
                            >Потеря по времени, мин:</span
                          >
                        </div>
                        <v-text-field
                          :value="
                            formatCorrectiveActionNumber(
                              correctiveActionTimeLossMinutes(),
                            )
                          "
                          readonly
                          outlined
                          dense
                          hide-details
                          :class="{
                            'time-loss-field--ahead':
                              isCorrectiveActionTimeLossNegative(),
                          }"
                        ></v-text-field>
                      </v-col>

                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Описание:</span>
                        </div>
                        <v-text-field
                          v-model="correctiveActions[0].description"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Причина:</span>
                        </div>
                        <v-text-field
                          v-model="correctiveActions[0].reason"
                          outlined
                          dense
                          hide-details
                        ></v-text-field>
                      </v-col>

                      <v-col cols="2" class="flex-col-min">
                        <div class="text-left">
                          <span class="text-no-wrap">Действия:</span>
                        </div>
                        <v-text-field
                          v-model="correctiveActions[0].measures"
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

          <v-divider
            v-if="hasCorrectiveActionDiscrepancy"
            class="mt-5 mb-5"
          ></v-divider>

          <!-- Участки -->
          <div class="mt-3">
            <div>
              <span
                class="font-weight-bold"
                :class="{ 'red--text': difference !== totalDefects }"
                >Разница: {{ difference }} шт.</span
              >
            </div>
          </div>
          <div>
            <span class="red--text" v-if="areas.length === 0">
              Добавьте данные при необходимости
            </span>
          </div>
          <v-row v-for="(value, index) in areas" :key="value.id" dense>
            <v-col cols="12">
              <v-card outlined class="mb-4" elevation="2">
                <v-card-text class="pa-4">
                  <div class="d-flex justify-space-between align-center mb-4">
                    <div class="text-left">
                      <span class="font-weight-bold text-caption"
                        >Участок {{ index + 1 }}</span
                      >
                    </div>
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
                        persistent-hint
                        :disabled="disabledInOut"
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

          <div
            class="d-flex align-center justify-end mt-3"
            v-if="!disabledInOut"
          >
            <v-btn text small @click="addArea">
              <span class="mr-2">Добавить участок</span>
              <div class="icon-circle">
                <v-icon small class="white--text">mdi-plus</v-icon>
              </div>
            </v-btn>
          </div>
        </v-form>
      </template>

      <template #footer>
        <div class="d-flex justify-end pa-4">
          <v-btn
            class="white--text"
            style="background-color: #718896"
            @click="closeDialog"
            >Отмена</v-btn
          ><v-btn
            class="ml-2 white--text"
            style="background-color: #2d2d2d"
            @click="updateModelData"
            :disabled="!isFormValid"
          >
            Сохранить изменения
          </v-btn>
        </div>
      </template>
    </BaseDialog>

    <BaseDialog
      :value="isSplitDowntimeDialogOpen"
      @input="(val) => (isSplitDowntimeDialogOpen = val)"
      :width="1280"
      :max-width="1280"
    >
      <template #header>
        <div class="text-subtitle-1">Разделить автоматический простой</div>
      </template>

      <template #default>
        <div class="split-downtime">
          <v-card outlined class="split-downtime-summary" elevation="0">
            <div
              class="split-downtime-summary__label text-caption text--secondary"
            >
              Доступно для распределения
            </div>
            <div
              class="split-downtime-summary__value split-downtime-summary__value--static"
              :class="{
                'split-downtime-summary__value--error':
                  splitDowntimeDurationMs < 0,
              }"
            >
              {{
                splitDowntimeDurationMinutes != null
                  ? splitDowntimeDurationMinutes + " мин."
                  : splitDowntimeDurationText
              }}
            </div>
            <div
              v-if="splitIntervals.length > 0"
              class="split-downtime-summary__distributed mt-3 pt-3"
              style="border-top: 1px solid rgba(0, 0, 0, 0.08)"
            >
              <div class="text-caption text--secondary">
                Распределено по интервалам
              </div>
              <div
                v-if="hasAnyIntervalEndBeforeStart"
                class="split-downtime-summary__warning mt-1"
              >
                <v-icon small color="warning" class="mr-1"
                  >mdi-alert-outline</v-icon
                >
                <span class="text-caption">
                  Время окончания не может быть раньше времени начала
                </span>
              </div>
              <div
                v-else
                class="split-downtime-summary__value mt-1"
                :class="{
                  'split-downtime-summary__value--error':
                    splitIntervalsTotalMinutes >
                    (splitDowntimeDurationMinutes || 0),
                }"
              >
                {{ splitIntervalsTotalMinutes }} мин.
              </div>
            </div>
          </v-card>

          <div class="split-downtime-row split-downtime-row--readonly mt-3">
            <div class="split-downtime-field">
              <span class="text-caption text--secondary d-block mb-1">
                Время начала простоя
              </span>
              <v-text-field
                :value="formatDowntimeDateTime(splitSourceDowntime?.time_start)"
                disabled
                outlined
                dense
                hide-details
                readonly
              ></v-text-field>
            </div>
            <div class="split-downtime-field">
              <span class="text-caption text--secondary d-block mb-1">
                Время окончания
              </span>
              <v-text-field
                :value="formatDowntimeDateTime(splitSourceDowntime?.time_end)"
                disabled
                outlined
                dense
                hide-details
                readonly
              ></v-text-field>
            </div>
          </div>

          <div class="split-downtime-edit-fields mt-4">
            <div class="text-caption text--secondary mb-3">
              Начало — формат ДД.ММ.ГГГГ, ЧЧ:мм:сс. Окончание — дата по клику
              (дата первой группы / следующий день), время в формате ЧЧ:мм.
            </div>

            <div
              v-for="(interval, index) in splitIntervals"
              :key="interval.id"
              class="split-downtime-interval-card"
            >
              <div class="split-downtime-interval-card__header">
                <div class="split-downtime-interval-card__header-left">
                  <span class="split-downtime-interval-card__number">
                    {{ index + 1 }}
                  </span>
                  <span class="split-downtime-interval-card__title">
                    Часть простоя {{ index + 1 }}
                  </span>
                </div>
                <div class="split-downtime-interval-card__duration">
                  <v-icon
                    x-small
                    class="split-downtime-interval-card__duration-icon"
                    >mdi-clock-outline</v-icon
                  >
                  <span class="split-downtime-interval-card__duration-text">
                    {{ getIntervalDurationText(interval) }}
                  </span>
                </div>
              </div>
              <div class="split-downtime-row split-downtime-interval-row">
                <div class="split-downtime-field">
                  <span class="text-caption text--secondary d-block mb-1">
                    Начало (дата и время)
                  </span>
                  <v-text-field
                    :value="interval.start"
                    disabled
                    readonly
                    outlined
                    dense
                    hide-details
                    placeholder="ДД.ММ.ГГГГ, ЧЧ:мм:сс"
                  ></v-text-field>
                </div>
                <div class="split-downtime-interval-separator">
                  <div class="split-downtime-interval-separator__line"></div>
                  <v-icon small class="split-downtime-interval-separator__icon">
                    mdi-arrow-right
                  </v-icon>
                  <div class="split-downtime-interval-separator__line"></div>
                </div>
                <div class="split-downtime-field split-downtime-field-end">
                  <span class="text-caption text--secondary d-block mb-1">
                    Окончание (дата и время)
                  </span>
                  <div
                    v-if="isIntervalEndBeforeStart(interval)"
                    class="split-downtime-field-warning mb-1"
                  >
                    <v-icon x-small color="error" class="mr-1"
                      >mdi-alert-circle-outline</v-icon
                    >
                    <span class="text-caption error--text">
                      Время окончания не может быть раньше времени начала
                    </span>
                  </div>
                  <div ref="endDatePickerWrap" class="split-downtime-end-row">
                    <div
                      class="split-downtime-end-date-wrap"
                      :class="{
                        'split-downtime-end-date-wrap--disabled':
                          index === splitIntervals.length - 1,
                      }"
                    >
                      <div
                        v-if="index !== splitIntervals.length - 1"
                        class="split-downtime-end-date-trigger"
                        @click="openEndDatePicker(index)"
                      >
                        {{ getEndDateString(interval) }}
                        <v-icon small class="ml-1">mdi-calendar</v-icon>
                      </div>
                      <div
                        v-else
                        class="split-downtime-end-date-trigger split-downtime-end-date-trigger--readonly"
                      >
                        {{ getEndDateString(interval) }}
                      </div>
                      <transition name="fade">
                        <v-card
                          v-if="endDatePickerOpenIndex === index"
                          class="split-downtime-date-card"
                          elevation="4"
                          @click.stop
                        >
                          <div class="split-downtime-date-card__title">
                            Выберите дату
                          </div>
                          <div class="split-downtime-date-card__options">
                            <v-btn
                              block
                              outlined
                              class="split-downtime-date-card__btn"
                              :class="{
                                'split-downtime-date-card__btn--active':
                                  interval.endDateChoice === 'start',
                              }"
                              @click="selectEndDate(interval, 'start')"
                            >
                              {{ getFirstStartDateString() }}
                            </v-btn>
                            <v-btn
                              block
                              outlined
                              class="split-downtime-date-card__btn"
                              :class="{
                                'split-downtime-date-card__btn--active':
                                  interval.endDateChoice === 'tomorrow',
                              }"
                              @click="selectEndDate(interval, 'tomorrow')"
                            >
                              {{ getFirstStartDatePlusOneString() }}
                            </v-btn>
                          </div>
                        </v-card>
                      </transition>
                    </div>
                    <v-text-field
                      :value="interval.endTime"
                      :disabled="index === splitIntervals.length - 1"
                      :error="isIntervalEndBeforeStart(interval)"
                      hide-details
                      outlined
                      dense
                      placeholder="ЧЧ:мм"
                      maxlength="5"
                      class="split-downtime-end-time-field"
                      @input="onEndTimeInput($event, interval, index)"
                      @keydown="onEndTimeKeydown($event, interval, index)"
                    ></v-text-field>
                  </div>
                </div>
                <div class="split-downtime-field">
                  <span class="text-caption text--secondary d-block mb-1">
                    Вид простоя
                  </span>
                  <v-autocomplete
                    v-model="interval.typeDownTime"
                    :items="downtimeTypes"
                    item-text="title"
                    item-value="value"
                    outlined
                    dense
                    hide-details
                    clearable
                    placeholder="Выберите вид простоя"
                  ></v-autocomplete>
                </div>
              </div>
              <div class="split-downtime-interval-card__actions">
                <v-btn
                  text
                  small
                  color="error"
                  class="split-downtime-btn-delete"
                  @click="removeSplitInterval(index)"
                >
                  <v-icon small left>mdi-delete-outline</v-icon>
                  Удалить интервал
                </v-btn>
                <v-btn
                  v-if="index === splitIntervals.length - 1"
                  text
                  small
                  color="#2d2d2d"
                  class="split-downtime-btn-split"
                  @click="addSplitInterval"
                >
                  <v-icon small left>mdi-call-split</v-icon>
                  Добавить интервал
                </v-btn>
              </div>
            </div>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="d-flex justify-end pa-4">
          <v-btn
            class="white--text"
            style="background-color: #718896"
            @click="trySaveAndCloseSplit"
          >
            Сохранить и закрыть
          </v-btn>
        </div>
      </template>
    </BaseDialog>

    <BaseDialog
      :value="showSplitValidationDialog"
      @input="(val) => (showSplitValidationDialog = val)"
      :width="480"
      :max-width="480"
      class="split-validation-dialog"
    >
      <template #header>
        <div class="d-flex align-center">
          <v-icon color="warning" class="mr-2">mdi-alert-circle-outline</v-icon>
          <span class="text-subtitle-1">Проверьте данные</span>
        </div>
      </template>
      <template #default>
        <p class="split-validation-dialog__intro text-body-2 mb-3">
          Не все доступные поля заполнены. Заполните указанные пункты перед
          сохранением.
        </p>
        <ul class="split-validation-dialog__list">
          <li
            v-for="(err, idx) in splitValidationErrors"
            :key="idx"
            class="split-validation-dialog__item"
          >
            <v-icon x-small color="error" class="mr-2">mdi-circle-small</v-icon>
            {{ err }}
          </li>
        </ul>
      </template>
      <template #footer>
        <div class="d-flex justify-end pa-4">
          <v-btn
            class="white--text"
            style="background-color: #2d2d2d"
            @click="showSplitValidationDialog = false"
          >
            Понятно
          </v-btn>
        </div>
      </template>
    </BaseDialog>
  </div>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes";
import {
  applyDateTimeMask,
  applyTimeMask,
  formatDateTimeToMask,
  parseDateTimeMask,
} from "@/utils/dateTimeMask";
import { mapGetters, mapState } from "vuex";
import shiftLegacyStoreMixin from "../shiftLegacyStoreMixin.js";
import { BASE_LOCATION } from "@/config/appEnv";
/**
 * @component EditModelDialog
 * @description Компонент диалога редактирования модели
 */
export default {
  mixins: [shiftLegacyStoreMixin],
  components: {
    BaseDialog,
  },
  props: {
    /**
     * @prop {Boolean} isShowDialogEditModel - Флаг отображения диалога редактирования
     */
    isShowDialogEditModel: {
      type: Boolean,
      required: true,
    },

    /**
     * @prop {Object} modelData - Данные модели для редактирования
     */
    modelData: {
      type: Object,
      default: null,
    },
    /**
     * @prop {Number|String} modelId - ID модели
     */
    modelId: {
      type: [Number, String],
      default: null,
    },
    /**
     * @prop {Number|String} shiftId - ID смены
     */
    shiftId: {
      type: [Number, String],
      default: null,
    },

    /**
     * @prop {Boolean} getStatusRelated - Статус привязки
     */
    getStatusRelated: Boolean,

    /**
     * @prop {Boolean} getStatusWork - Статус находится ли модель в работе
     */
    getStatusWork: Boolean,

    /**
     * @prop {Array} getAreaWorkBatch - Массив участков для привязки планшетов
     */
    getAreaWorkBatch: Array,
  },

  data() {
    return {
      selectedTypeArticle: null,
      initialTypeArticle: null,
      relatedArticleModel: null,

      /**
       * @data {Array} downTimes - Массив простоев
       */
      downTimes: [],
      /**
       * @data {Array} correctiveActions - «Потери по времени» - авто-появляющаяся карточка
       *   (не более одной), заводится сама при расхождении план/факт нормы выработки, без
       *   участия пользователя. См. fillFormFromData/hasCorrectiveActionDiscrepancy.
       */
      correctiveActions: [],
      /**
       * @data {number|null} planProductionRate - план нормы выработки (data.speed) для
       *   карточки «Потери по времени» - сравнивается с фактом, которым здесь считается
       *   this.ku (то самое поле «Норма выработки, шт/час»/«Норма факт» в карточке).
       *   Не путать с ku_budget - это отдельная история, тут своя пара план/факт по
       *   явному решению пользователя. Только не-Бор, см. fillFormFromData.
       */
      planProductionRate: null,
      /**
       * @data {Array} defects - Массив дефектов
       */
      defects: [],
      /**
       * @data {Array} areas - Массив участков (вход/выход)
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
       * @data {String|null} selectTypeOfModel - Тип модели (Серия/Развитие/Вжигание)
       */
      selectTypeOfModel: null,
      /**
       * @data {Number|null} yeld - Бюджет Yield
       */
      yeld: null,
      /**
       * @data {Number|null} ku - Бюджет KU
       */
      ku: null,
      /**
       * @data {Number|null} speed - Бюджет Speed
       */
      speed: null,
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
      /**
       * @data {Boolean} isSplitDowntimeDialogOpen - Флаг отображения окна разделения простоя
       */
      isSplitDowntimeDialogOpen: false,
      /**
       * @data {Number|null} splitDowntimeIndex - Индекс простоя, который разделяем
       */
      splitDowntimeIndex: null,
      /**
       * @data {Array} splitIntervals - Массив интервалов при разделении простоя (начальное и конечное время в минутах)
       */
      splitIntervals: [],
      /**
       * @data {Boolean} showSplitValidationDialog - Показать диалог с предупреждением о незаполненных полях
       */
      showSplitValidationDialog: false,
      /**
       * @data {Array} splitValidationErrors - Список ошибок валидации при сохранении разделения простоя
       */
      splitValidationErrors: [],
      /**
       * @data {Number|null} endDatePickerOpenIndex - Индекс интервала, у которого открыта карточка выбора даты окончания
       */
      endDatePickerOpenIndex: null,
    };
  },

  watch: {
    /**
     * @watch selectTypeOfModel
     * @description Загрузка связанных моделей при изменении типа модели
     */
    selectTypeOfModel: {
      handler(value) {
        if (
          this.getModelInfoLabelObject &&
          this.getModelInfoLabelObject.flag_two_way === true &&
          value &&
          this.localShowDialog &&
          this.modelId
        ) {
          this.$store.dispatch("getRelatedModelEdit/fetchRelatedModel", {
            shiftId: this.$route.params.id,
            idModel: this.modelId,
            seriesDevelopment: value,
          });
        }
      },
      immediate: false,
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
      if (isOpen && this.modelData && this.modelId) {
        try {
          await this.loadRequiredData();
          this.populateFormData();

          this.$nextTick(() => {
            if (!this.isLocation) {
              this.getModelsByArticle();
            }
            this.initializeSelectedAreas();
          });
        } catch (error) {
          console.error(
            "Ошибка при загрузке данных для редактирования:",
            error,
          );
        }
      } else if (!isOpen) {
        this.resetFormData();
      }
    },
    /**
     * @watch areasData
     * @description Инициализация выбранных участков при изменении данных
     */
    areasData: {
      handler() {
        if (this.localShowDialog && this.areasData) {
          this.initializeSelectedAreas();
        }
      },
      deep: true,
    },

    /**
     * @watch searchArticle
     * @description Поиск артиклей при изменении значения поиска
     */
    async searchArticle(value) {
      if (!this.isLocation) {
        return;
      }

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

    /** @watch isSplitDowntimeDialogOpen — при закрытии диалога закрыть карточку выбора даты. */
    isSplitDowntimeDialogOpen(open) {
      if (!open) this.closeEndDatePicker();
    },

    /** @watch endDatePickerOpenIndex — подписка/отписка клика вне области карточки выбора даты. */
    endDatePickerOpenIndex(open) {
      if (open !== null) {
        this.$nextTick(() => {
          document.addEventListener("click", this.handleClickOutsideEndDate);
        });
      } else {
        document.removeEventListener("click", this.handleClickOutsideEndDate);
      }
    },
  },

  beforeDestroy() {
    document.removeEventListener("click", this.handleClickOutsideEndDate);
  },

  methods: {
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
    onDefectFirstLevelChange(defectItem, selectedId) {
      defectItem.defectSecondLevel = null;
    },

    onDefectSecondLevelChange(defectItem, selectedId) {
      if (!selectedId) {
        defectItem.defectFirstLevel = null;
        return;
      }

      const secondLevelDefect = this.getAllDefectsSecondLevelFlat.find(
        (d) => d.id === selectedId,
      );
      if (secondLevelDefect?.id_1lvl != null) {
        defectItem.defectFirstLevel = secondLevelDefect.id_1lvl;
      } else {
        defectItem.defectFirstLevel = null;
      }
    },

    /**
     * @method deleteRelatedModel
     * @description Удаление привязки к модели
     * @async
     * @returns {Promise<void>}
     */
    async deleteRelatedModel() {
      await this.$store.dispatch(
        "deleteRelatedModel/deleteRelatedModel",
        this.modelData.id,
      );

      await this.$store.dispatch(
        "getCurrentModelData/fetchCurrentModelData",
        this.modelData.id,
      );

      this.relatedModelId = null;
    },

    /**
     * @method loadRequiredData
     * @description Загрузка необходимых данных для формы
     * @async
     * @returns {Promise<void>}
     */
    async loadRequiredData() {
      if (!this.getModelInfoLabelObject) return;

      await this.$store.dispatch("getAreasInDefects/fetchDefectsFirstLevel", {
        areaId: this.getModelInfoLabelObject.area_id,
      });

      await this.$store.dispatch("getAreasInDefects/fetchDefectsSecondLevel", {
        areaId: this.getModelInfoLabelObject.area_id,
        parentId: null,
      });
      await this.$store.dispatch(
        "getAreaListModelWork/fetchAreaListModelWork",
        {
          layoutId: this.getModelInfoLabelObject.id_layouts,
          areaId: this.getModelInfoLabelObject.area_id,
        },
      );

      if (
        !this.getModelInfoLabelObject.flag_two_way &&
        this.selectTypeOfModel
      ) {
        this.$store.dispatch("getRelatedModelEdit/fetchRelatedModel", {
          shiftId: this.$route.params.id,
          seriesDevelopment: this.selectTypeOfModel,
          idModel: this.modelId,
        });
      }
    },

    /**
     * @method populateFormData
     * @description Заполнение формы данными из переданной модели
     */
    populateFormData() {
      if (!this.modelData || !this.modelId) return;

      const data = this.modelData;

      this.relatedArticleModel =
        data.related_model_article + "-" + data.related_model_title;

      this.model = data.model || null;
      this.article = data.article || null;
      this.selectTypeOfModel = data.Series_Development || null;
      this.relatedModelId = data.related_model_id || null;
      this.initialTypeArticle = data.Series_Development || null;
      this.selectedTypeArticle = data.Series_Development || null;
      this.yeld = data.yield_budget ?? 0;
      this.ku = data.ku_budget ?? 0;
      this.speed = data.speed_budget ?? 0;
      this.netPak = data.np_budget ?? 0;
      this.workingHoursInStream = data.work_time ?? 0;

      if (this.article && this.model) {
        const exists = this.articleSuggestions.some(
          (item) => item.materialoldid === this.article,
        );

        if (!exists) {
          this.articleSuggestions.unshift({
            materialoldid: this.article,
            materialname: this.model,
          });
        }
      }

      this.downTimes =
        data.down_timers?.map((dt, index) => ({
          id: Date.now() + Math.random() + index,
          area: dt.area || null,
          typeDownTime: dt.type_downtime || null,
          timeDownTime: dt.time_downtime || null,
          time_start: dt.time_start
            ? this.isLocation
              ? dt.time_start
              : this.toTimeString(dt.time_start)
            : null,
          time_end: dt.time_end
            ? this.isLocation
              ? dt.time_end
              : this.toTimeString(dt.time_end)
            : null,
          losses: dt.losses || null,
          description: dt.description || dt.comment || "",
          rootCause: dt.root_cause || "",
          measuresTaken: dt.measures_taken || "",
          statusAuto: dt.status_auto ?? null,
        })) || [];

      this.defects =
        data.array_defects?.map((defect, index) => {
          return {
            id: Date.now() + Math.random() + index,
            defectFirstLevel: defect.new_id_defect_1lvl || null,
            defectSecondLevel: defect.new_id_defect_2lvl || null,
            areaId: Number(defect.new_id_area) || null,
            quantity: defect.quant || null,
            nrftOrScrap:
              defect.type_defect === "nrft"
                ? this.isLocation
                  ? "НП"
                  : "Ремонт"
                : "Брак",
            description: defect.description || "",
            root: defect.reason || "",
            measures: defect.measures || "",
          };
        }) || [];

      // План нормы выработки для блока «Потери по времени» - только не-Бор (см.
      // hasCorrectiveActionDiscrepancy: на Боре блок не показывается вообще, потому что
      // ku/ku_budget там - это % использования оборудования, а не штук в час, сравнивать
      // с ними «норму выработки» бессмысленно - решение пользователя). Факт в этой
      // карточке - живое поле this.ku (то же, что «Норма выработки, шт/час» вверху формы),
      // не отдельная переменная - по явному решению пользователя план/факт здесь заведены
      // наоборот относительно ku_budget/data.speed, см. комментарий у data.planProductionRate.
      this.planProductionRate = this.isLocation ? null : data.speed ?? null;

      this.correctiveActions =
        data.corrective_actions?.map((ca, index) => ({
          id: Date.now() + Math.random() + index,
          areaId: Number(ca.new_id_area) || null,
          normPlan: ca.norm_plan ?? null,
          normFact: ca.norm_fact ?? null,
          losses: ca.losses ?? null,
          description: ca.description || "",
          reason: ca.reason || "",
          measures: ca.measures || "",
        })) || [];

      // Автопоявление «Потери по времени» - только не-Бор, если бэк ещё не прислал
      // сохранённую карточку и план/факт нормы выработки расходятся, заводим ровно одну
      // карточку сами, без участия пользователя (без кнопок добавить/удалить - см. план).
      if (
        !this.isLocation &&
        this.correctiveActions.length === 0 &&
        data.ku_budget != null &&
        this.planProductionRate != null &&
        Number(data.ku_budget) !== Number(this.planProductionRate)
      ) {
        this.correctiveActions = [
          {
            id: Date.now() + Math.random(),
            areaId: this.getModelInfoLabelObject?.area_id ?? null,
            normPlan: this.planProductionRate,
            normFact: data.ku_budget,
            losses: null,
            description: "",
            reason: "",
            measures: "",
          },
        ];
      }

      this.areas =
        data.area_in_out?.map((area, index) => ({
          id: Date.now() + Math.random() + index,
          area: area.area || null,
          in: area.in || null,
          out: area.out || null,
          inLocked: index > 0,
        })) || [];

      this.localSelectedAreas = data.area_list_work || [];
    },

    /**
     * @method resetFormData
     * @description Сброс формы при закрытии
     */
    resetFormData() {
      this.downTimes = [];
      this.correctiveActions = [];
      this.planProductionRate = null;
      this.defects = [];
      this.areas = [];

      this.model = null;
      this.article = null;
      this.searchArticle = null;
      this.articleSuggestions = [];

      this.selectTypeOfModel = null;
      this.yeld = 0;
      this.ku = 0;
      this.speed = 0;
      this.netPak = 0;
      this.workingHoursInStream = 0;

      this.isShowAreas = false;
      this.localSelectedAreas = [];

      this.relatedModelId = null;
    },

    /**
     * @method onArticleSelected
     * @description Обработчик выбора артикли
     */
    onArticleSelected() {
      if (this.article) {
        const selected = this.articleSuggestions.find(
          (item) => item.materialoldid === this.article,
        );
        if (selected) {
          this.model = selected.materialname;
          this.selectedTypeArticle = selected.type_article;
          this.initialTypeArticle = selected.type_article;

          if (!this.isLocation) {
            this.yeld = selected.acceptable_marriage ?? null;
            this.ku = selected.production_rate ?? null;
          }
        }
      } else {
        this.model = null;
        this.selectedTypeArticle = null;
        if (!this.isLocation) {
          this.yeld = null;
          this.ku = null;
        }
      }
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
        statusAuto: false,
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
        areaId: null,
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
     * @method deleteDowntime
     * @description Удаление простоя
     * @param {number} index - Индекс удаляемого простоя
     */
    deleteDowntime(index) {
      this.downTimes.splice(index, 1);
    },

    /**
     * @method cycleTimeSeconds
     * @description Время цикла в секундах по норме выработки в штуках в час
     *   (3600 / норма). Используется для «Цикл тайм план/факт» в карточке
     *   «Потери по времени» - см. CORRECTIVE_ACTIONS_AUTO_TRIGGER_PLAN.md.
     * @param {number|string|null} ratePerHour - норма выработки, шт/час
     * @returns {number|null} секунд на деталь, либо null, если норма не задана/некорректна
     */
    cycleTimeSeconds(ratePerHour) {
      const rate = Number(ratePerHour);
      if (!rate || rate <= 0) return null;
      return 3600 / rate;
    },

    /**
     * @method correctiveActionTimeLossMinutes
     * @description Потеря по времени, мин - на сколько дольше (или быстрее, если
     *   отрицательное) отработали за рабочее время смены из-за расхождения план/факт
     *   по норме выработки. План = this.planProductionRate (data.speed), факт = this.ku
     *   (то самое поле «Норма выработки, шт/час» вверху формы) - живые значения формы, а
     *   не из отдельно хранимой копии в correctiveActions[0] - пользователь попросил,
     *   чтобы карточка всегда отражала актуальные план/факт, а не застывший снимок на
     *   момент открытия диалога. Количество произведённого в этой форме не отслеживается,
     *   поэтому формула выражена через рабочее время, что математически эквивалентно:
     *   потеря = рабочее_время × (1 − норма_факт / норма_план).
     * @returns {number|null}
     */
    correctiveActionTimeLossMinutes() {
      const plan = Number(this.planProductionRate);
      const fact = Number(this.ku);
      const workTime = Number(this.workingHoursInStream);
      if (!plan || plan <= 0 || !workTime) return null;
      return workTime * (1 - fact / plan);
    },

    /**
     * @method correctiveActionLossPieces
     * @description Потери в штуках - эквивалент correctiveActionTimeLossMinutes, но в
     *   штуках, а не в минутах: сколько деталей недосчитались (или сделали сверх плана,
     *   если отрицательное) за рабочее время смены из-за расхождения план/факт.
     *   потери_шт = потеря_мин × норма_план / 60.
     * @returns {number|null}
     */
    correctiveActionLossPieces() {
      const lossMinutes = this.correctiveActionTimeLossMinutes();
      const plan = Number(this.planProductionRate);
      if (lossMinutes == null || !plan) return null;
      return (lossMinutes * plan) / 60;
    },

    /**
     * @method isCorrectiveActionTimeLossNegative
     * @description Отрицательная «Потеря по времени» значит факт опередил план (успели
     *   больше, чем планировали) - не реальная потеря. Подсвечивается зелёным + текст-
     *   пояснение вместо обычного вида поля, см. вёрстку карточки «Потери по времени».
     * @returns {boolean}
     */
    isCorrectiveActionTimeLossNegative() {
      const loss = this.correctiveActionTimeLossMinutes();
      return loss != null && loss < 0;
    },

    /**
     * @method formatCorrectiveActionNumber
     * @description Форматирование расчётных read-only полей карточки «Потери по
     *   времени» - 2 знака после запятой, либо «—», если посчитать не удалось.
     * @param {number|null} value
     * @returns {string}
     */
    formatCorrectiveActionNumber(value) {
      return value == null || isNaN(value) ? "–" : value.toFixed(2);
    },

    /**
     * @method canMergeWithAny
     * @description Можно ли объединить текущий простой с каким-либо другим: есть хотя бы один простой, разрыв с которым минута или меньше (≤ 1 мин).
     * @param {number} index - Индекс простоя в массиве downTimes
     * @returns {boolean}
     */
    canMergeWithAny(index) {
      return this.getMergeableDowntimes(index).length > 0;
    },

    /**
     * @method getMergeableDowntimes
     * @description Список простоев, с которыми можно объединить текущий (разрыв между интервалами минута или меньше).
     * @param {number} index - Индекс простоя в массиве downTimes
     * @returns {Array<{ index: number, label: string, gapMinutes: number }>}
     */
    getMergeableDowntimes(index) {
      if (index < 0 || index >= this.downTimes.length) return [];
      const current = this.downTimes[index];
      const startA = current?.time_start
        ? new Date(current.time_start).getTime()
        : null;
      const endA = current?.time_end
        ? new Date(current.time_end).getTime()
        : null;
      if (
        startA == null ||
        !Number.isFinite(startA) ||
        endA == null ||
        !Number.isFinite(endA)
      )
        return [];
      const result = [];
      for (let j = 0; j < this.downTimes.length; j++) {
        if (j === index) continue;
        const other = this.downTimes[j];
        const startB = other?.time_start
          ? new Date(other.time_start).getTime()
          : null;
        const endB = other?.time_end
          ? new Date(other.time_end).getTime()
          : null;
        if (
          startB == null ||
          !Number.isFinite(startB) ||
          endB == null ||
          !Number.isFinite(endB)
        )
          continue;
        let gapMs = null;
        if (endA <= startB) {
          gapMs = startB - endA;
        } else if (endB <= startA) {
          gapMs = startA - endB;
        }
        if (gapMs == null || gapMs < 0 || gapMs > 60000) continue;
        const gapMinutes = Math.round(gapMs / 60000);
        const label = `Простой ${j + 1} (${this.formatDowntimeDateTime(
          other.time_start,
        )} — ${this.formatDowntimeDateTime(other.time_end)})`;
        result.push({ index: j, label, gapMinutes });
      }
      return result;
    },

    /**
     * @method mergeWith
     * @description Объединяет родительский простой (по которому нажали «Объединить») с выбранным. Вид простоя и прочие поля берутся от родительского; интервал — от мин(начала) до макс(конца).
     * @param {number} parentIndex - Индекс родительского простоя (остаётся в списке)
     * @param {number} otherIndex - Индекс простоя, с которым объединяем (удаляется из списка)
     */
    mergeWith(parentIndex, otherIndex) {
      const list = this.getMergeableDowntimes(parentIndex);
      if (!list.some((item) => item.index === otherIndex)) return;
      const parent = this.downTimes[parentIndex];
      const other = this.downTimes[otherIndex];
      const startA = new Date(parent.time_start).getTime();
      const endA = new Date(parent.time_end).getTime();
      const startB = new Date(other.time_start).getTime();
      const endB = new Date(other.time_end).getTime();
      const mergedStart = new Date(Math.min(startA, startB));
      const mergedEnd = new Date(Math.max(endA, endB));
      parent.time_start = mergedStart.toISOString();
      parent.time_end = mergedEnd.toISOString();
      parent.timeDownTime = Math.round(
        (mergedEnd.getTime() - mergedStart.getTime()) / 60000,
      );
      parent.losses =
        (Number(parent.losses) || 0) + (Number(other.losses) || 0);
      this.downTimes.splice(otherIndex, 1);
    },

    /**
     * @method openSplitDowntime
     * @description Открыть окно разделения простоя для выбранной строки
     * @param {number} index - Индекс простоя в массиве downTimes
     */
    openSplitDowntime(index) {
      this.splitDowntimeIndex = index;
      const source = this.downTimes[index];
      const firstInterval = this.createSplitInterval();
      const timeStartFormatted = formatDateTimeToMask(source?.time_start);
      if (timeStartFormatted) firstInterval.start = timeStartFormatted;
      const lastInterval = this.createSplitInterval();
      const endDate = source?.time_end ? new Date(source.time_end) : null;
      if (endDate && Number.isFinite(endDate.getTime())) {
        lastInterval.endDateChoice = this.isSourceEndSameDayAsStart(source)
          ? "start"
          : "tomorrow";
        lastInterval.endTime = this.getTimeFromDate(endDate);
      }
      this.splitIntervals = [firstInterval, lastInterval];
      this.isSplitDowntimeDialogOpen = true;
    },

    /**
     * @description Проверка заполненности полей перед сохранением разделения простоя.
     * @returns {{ valid: boolean, errors: string[] }}
     */
    validateSplitIntervals() {
      const errors = [];
      if (!this.splitIntervals || this.splitIntervals.length === 0) {
        return { valid: true, errors: [] };
      }
      const lastIndex = this.splitIntervals.length - 1;
      this.splitIntervals.forEach((interval, index) => {
        const partNum = index + 1;
        const partLabel = `Часть простоя ${partNum}`;

        if (index > 0) {
          const startStr = (interval.start || "").trim();
          if (!startStr) {
            errors.push(`${partLabel}: не указано начало (дата и время)`);
          } else if (!parseDateTimeMask(startStr)) {
            errors.push(
              `${partLabel}: начало указано неверно (формат ДД.ММ.ГГГГ, ЧЧ:мм:сс)`,
            );
          }
        }

        if (index < lastIndex) {
          const endStr = this.getIntervalEndFull(interval).trim();
          if (!endStr || !(interval.endTime || "").trim()) {
            errors.push(`${partLabel}: не указано окончание (дата и время)`);
          } else if (!parseDateTimeMask(endStr)) {
            errors.push(
              `${partLabel}: окончание указано неверно (формат ДД.ММ.ГГГГ, ЧЧ:мм)`,
            );
          }
        }

        if (
          interval.typeDownTime === null ||
          interval.typeDownTime === undefined ||
          String(interval.typeDownTime).trim() === ""
        ) {
          errors.push(`${partLabel}: не выбран вид простоя`);
        }

        if (this.isIntervalEndBeforeStart(interval)) {
          errors.push(
            `${partLabel}: время окончания не может быть раньше времени начала`,
          );
        }
      });
      return {
        valid: errors.length === 0,
        errors,
      };
    },

    /**
     * @description Сохранить и закрыть окно разделения простоя; при незаполненных полях показать предупреждение.
     */
    trySaveAndCloseSplit() {
      const { valid, errors } = this.validateSplitIntervals();
      if (!valid) {
        this.splitValidationErrors = errors;
        this.showSplitValidationDialog = true;
        return;
      }
      this.applySplitToDownTimes();
      this.$toast.success("Время автоматического простоя распределено");
      this.closeSplitDowntimeDialog();
    },

    /**
     * Применяет результат разделения простоя: заменяет исходный простой на записи по интервалам.
     * В окне «Редактирование модели» в списке простоев появляются новые записи с данными из окна разделения.
     */
    applySplitToDownTimes() {
      if (
        this.splitDowntimeIndex == null ||
        !this.splitIntervals ||
        this.splitIntervals.length === 0
      ) {
        return;
      }
      const source = this.downTimes[this.splitDowntimeIndex];
      if (!source) return;

      const newDownTimes = this.splitIntervals.map((interval, index) => {
        const startDate = parseDateTimeMask(interval.start);
        const endDate = parseDateTimeMask(this.getIntervalEndFull(interval));
        const timeStartIso =
          startDate && Number.isFinite(startDate.getTime())
            ? startDate.toISOString()
            : null;
        const timeEndIso =
          endDate && Number.isFinite(endDate.getTime())
            ? endDate.toISOString()
            : null;
        let timeDownTime = null;
        if (startDate && endDate && endDate.getTime() > startDate.getTime()) {
          timeDownTime = Math.round(
            (endDate.getTime() - startDate.getTime()) / 60000,
          );
        }

        return {
          id: Date.now() + Math.random() + index,
          area: source.area ?? null,
          typeDownTime: interval.typeDownTime ?? null,
          timeDownTime,
          time_start: timeStartIso,
          time_end: timeEndIso,
          losses: source.losses ?? null,
          description: source.description ?? "",
          rootCause: source.rootCause ?? "",
          measuresTaken: source.measuresTaken ?? "",
          statusAuto: true,
        };
      });

      this.downTimes.splice(this.splitDowntimeIndex, 1, ...newDownTimes);
    },

    /**
     * @method closeSplitDowntimeDialog
     * @description Закрыть окно разделения простоя и сбросить временные значения
     */
    closeSplitDowntimeDialog() {
      this.isSplitDowntimeDialogOpen = false;
      this.splitDowntimeIndex = null;
      this.splitIntervals = [];
      this.closeEndDatePicker();
    },

    /**
     * @description Дата начала первой группы интервалов в формате ДД.ММ.ГГГГ.
     * @returns {string}
     */
    getFirstStartDateString() {
      const first = this.splitIntervals && this.splitIntervals[0];
      if (!first || !first.start) return this.todayDateString;
      const startDate = parseDateTimeMask(first.start);
      if (!startDate || !Number.isFinite(startDate.getTime()))
        return this.todayDateString;
      return `${String(startDate.getDate()).padStart(2, "0")}.${String(
        startDate.getMonth() + 1,
      ).padStart(2, "0")}.${startDate.getFullYear()}`;
    },

    /**
     * @description Следующий день после даты начала первой группы в формате ДД.ММ.ГГГГ.
     * @returns {string}
     */
    getFirstStartDatePlusOneString() {
      const first = this.splitIntervals && this.splitIntervals[0];
      if (!first || !first.start) return this.tomorrowDateString;
      const startDate = parseDateTimeMask(first.start);
      if (!startDate || !Number.isFinite(startDate.getTime()))
        return this.tomorrowDateString;
      const next = new Date(startDate);
      next.setDate(next.getDate() + 1);
      return `${String(next.getDate()).padStart(2, "0")}.${String(
        next.getMonth() + 1,
      ).padStart(2, "0")}.${next.getFullYear()}`;
    },

    /**
     * @description Строка даты окончания интервала по выбору (дата первой группы или следующий день).
     * @param {Object} interval - Объект интервала
     * @returns {string}
     */
    getEndDateString(interval) {
      if (!interval) return this.todayDateString;
      const choice = interval.endDateChoice || "start";
      if (choice === "tomorrow") return this.getFirstStartDatePlusOneString();
      return this.getFirstStartDateString();
    },

    /**
     * @description Полная строка окончания интервала «ДД.ММ.ГГГГ, ЧЧ:мм» для парсинга.
     * @param {Object} interval - Объект интервала
     * @returns {string}
     */
    getIntervalEndFull(interval) {
      if (!interval) return "";
      const dateStr = this.getEndDateString(interval);
      const timeStr = (interval.endTime || "").trim();
      return timeStr ? `${dateStr}, ${timeStr}` : "";
    },

    /**
     * @description Время из даты в формате ЧЧ:мм.
     * @param {Date|string|number} date - Дата
     * @returns {string}
     */
    getTimeFromDate(date) {
      if (!date || !Number.isFinite(new Date(date).getTime())) return "";
      const d = new Date(date);
      return `${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes(),
      ).padStart(2, "0")}`;
    },

    /**
     * @description Один ли день у времени начала и окончания исходного простоя.
     * @param {Object} source - Исходная запись простоя
     * @returns {boolean}
     */
    isSourceEndSameDayAsStart(source) {
      if (!source?.time_start || !source?.time_end) return true;
      const start = new Date(source.time_start);
      const end = new Date(source.time_end);
      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()))
        return true;
      return (
        start.getDate() === end.getDate() &&
        start.getMonth() === end.getMonth() &&
        start.getFullYear() === end.getFullYear()
      );
    },

    /** @description Открыть/закрыть карточку выбора даты окончания по индексу интервала. */
    openEndDatePicker(index) {
      this.endDatePickerOpenIndex =
        this.endDatePickerOpenIndex === index ? null : index;
    },

    /** @description Закрыть карточку выбора даты окончания. */
    closeEndDatePicker() {
      this.endDatePickerOpenIndex = null;
    },

    /**
     * @description Выбрать дату окончания (start — дата первой группы, tomorrow — следующий день).
     * @param {Object} interval - Объект интервала
     * @param {'start'|'tomorrow'} choice - Ключ выбора
     */
    selectEndDate(interval, choice) {
      this.$set(interval, "endDateChoice", choice);
      this.closeEndDatePicker();
    },

    /**
     * @description Закрыть карточку выбора даты при клике вне области.
     * @param {Event} event - Событие клика
     */
    handleClickOutsideEndDate(event) {
      const refs = this.$refs.endDatePickerWrap;
      const wraps = Array.isArray(refs) ? refs : refs ? [refs] : [];
      if (wraps.some((w) => w && w.contains(event.target))) return;
      this.closeEndDatePicker();
    },

    /**
     * @description Обработчик ввода времени окончания (маска ЧЧ:мм); подставляет начало следующего интервала.
     * @param {string|Event} value - Значение из поля
     * @param {Object} interval - Объект интервала
     * @param {number} intervalIndex - Индекс интервала
     */
    onEndTimeInput(value, interval, intervalIndex) {
      const raw =
        typeof value === "string"
          ? value
          : (value && value.target && value.target.value) || "";
      const masked = applyTimeMask(raw);
      this.$set(interval, "endTime", masked);
      if (
        intervalIndex != null &&
        intervalIndex >= 0 &&
        intervalIndex < this.splitIntervals.length - 1
      ) {
        const nextStart = this.getIntervalEndFull(interval);
        if (nextStart) {
          this.$set(this.splitIntervals[intervalIndex + 1], "start", nextStart);
        }
      }
    },

    /**
     * @description Обработчик keydown для поля времени окончания (маска ЧЧ:мм).
     * @param {KeyboardEvent} event - Событие
     * @param {Object} interval - Объект интервала
     * @param {number} intervalIndex - Индекс интервала
     */
    onEndTimeKeydown(event, interval, intervalIndex) {
      const current = interval.endTime || "";
      const digits = current.replace(/\D/g, "");
      if (digits.length !== 4) return;
      const key = event.key;
      if (!/^\d$/.test(key)) return;
      event.preventDefault();
      const masked = applyTimeMask(current + key);
      this.$set(interval, "endTime", masked);
      if (
        intervalIndex != null &&
        intervalIndex >= 0 &&
        intervalIndex < this.splitIntervals.length - 1
      ) {
        const nextStart = this.getIntervalEndFull(interval);
        if (nextStart) {
          this.$set(this.splitIntervals[intervalIndex + 1], "start", nextStart);
        }
      }
    },

    /**
     * @description Возвращает текст длительности интервала для отображения (например «15 мин» или «1 ч 15 мин»).
     * @param {Object} interval - Объект интервала с полями start, endDateChoice, endTime
     * @returns {string}
     */
    getIntervalDurationText(interval) {
      if (!interval || !interval.start) return "—";
      const endFull = this.getIntervalEndFull(interval);
      if (!endFull || !interval.endTime) return "—";
      const startDate = parseDateTimeMask(interval.start);
      const endDate = parseDateTimeMask(endFull);
      if (!startDate || !endDate) return "—";
      if (endDate.getTime() <= startDate.getTime()) return "—";
      const minutes = Math.round(
        (endDate.getTime() - startDate.getTime()) / 60000,
      );
      if (minutes < 60) return `${minutes} мин`;
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return mins > 0 ? `${hours} ч ${mins} мин` : `${hours} ч`;
    },

    /**
     * @description Проверяет, что в интервале время окончания раньше времени начала (некорректно).
     * @param {Object} interval - Объект интервала с полями start, endDateChoice, endTime
     * @returns {boolean}
     */
    isIntervalEndBeforeStart(interval) {
      if (!interval || !interval.start) return false;
      const endFull = this.getIntervalEndFull(interval);
      if (!endFull || !interval.endTime) return false;
      const startDate = parseDateTimeMask(interval.start);
      const endDate = parseDateTimeMask(endFull);
      if (!startDate || !endDate) return false;
      return endDate.getTime() < startDate.getTime();
    },

    /**
     * @description Обработчик ввода в поле даты/времени интервала: применяет маску; при вводе «Окончание» подставляет значение в «Начало» следующей группы.
     * @param {string|Event} value - Значение из поля (event или строка)
     * @param {Object} interval - Объект интервала
     * @param {'start'|'end'} field - Поле: start или end
     * @param {number} intervalIndex - Индекс интервала в splitIntervals
     */
    onIntervalDateTimeInput(value, interval, field, intervalIndex) {
      const raw =
        typeof value === "string"
          ? value
          : (value && value.target && value.target.value) || "";
      const masked = applyDateTimeMask(raw);
      this.$set(interval, field, masked);
      if (
        field === "end" &&
        intervalIndex != null &&
        intervalIndex >= 0 &&
        intervalIndex < this.splitIntervals.length - 1
      ) {
        this.$set(this.splitIntervals[intervalIndex + 1], "start", masked);
      }
    },

    /**
     * @description Обработчик keydown: при 13 цифрах ввод 14-й цифры (секунды) обрабатывается вручную.
     */
    onIntervalDateTimeKeydown(event, interval, field, intervalIndex) {
      const current = interval[field] || "";
      const digits = current.replace(/\D/g, "");
      if (digits.length !== 13) return;
      const key = event.key;
      if (!/^\d$/.test(key)) return;
      event.preventDefault();
      const masked = applyDateTimeMask(current + key);
      this.$set(interval, field, masked);
      if (
        field === "end" &&
        intervalIndex != null &&
        intervalIndex >= 0 &&
        intervalIndex < this.splitIntervals.length - 1
      ) {
        this.$set(this.splitIntervals[intervalIndex + 1], "start", masked);
      }
    },

    /**
     * @method createSplitInterval
     * @description Создает новый пустой интервал (начало, окончание по дате выбора + время ЧЧ:мм, вид простоя).
     * @returns {{id: number, start: string, endDateChoice: string, endTime: string, typeDownTime: null}}
     */
    createSplitInterval() {
      return {
        id: Date.now() + Math.random(),
        start: "",
        endDateChoice: "start",
        endTime: "",
        typeDownTime: null,
      };
    },

    /**
     * @method addSplitInterval
     * @description Добавляет новую группу полей (начальное и конечное время) при нажатии «Разделить»
     */
    addSplitInterval() {
      const source = this.splitSourceDowntime;
      this.$set(
        this.splitIntervals[this.splitIntervals.length - 1],
        "endTime",
        "",
      );
      this.$set(
        this.splitIntervals[this.splitIntervals.length - 1],
        "endDateChoice",
        "start",
      );
      this.splitIntervals.push(this.createSplitInterval());
      if (source?.time_end) {
        const last = this.splitIntervals[this.splitIntervals.length - 1];
        const endDate = new Date(source.time_end);
        if (Number.isFinite(endDate.getTime())) {
          last.endDateChoice = this.isSourceEndSameDayAsStart(source)
            ? "start"
            : "tomorrow";
          last.endTime = this.getTimeFromDate(endDate);
        }
      }
    },

    /**
     * @method removeSplitInterval
     * @description Удаляет интервал по индексу; при удалении последнего оставляет один пустой
     * @param {number} index - Индекс удаляемого интервала
     */
    removeSplitInterval(index) {
      this.splitIntervals.splice(index, 1);
      this.closeEndDatePicker();
      if (this.splitIntervals.length === 0) {
        this.splitIntervals = [
          this.createSplitInterval(),
          this.createSplitInterval(),
        ];
        const source = this.downTimes[this.splitDowntimeIndex];
        const timeStartFormatted = formatDateTimeToMask(source?.time_start);
        if (timeStartFormatted)
          this.splitIntervals[0].start = timeStartFormatted;
        const endDate = source?.time_end ? new Date(source.time_end) : null;
        if (endDate && Number.isFinite(endDate.getTime())) {
          this.splitIntervals[1].endDateChoice = this.isSourceEndSameDayAsStart(
            source,
          )
            ? "start"
            : "tomorrow";
          this.splitIntervals[1].endTime = this.getTimeFromDate(endDate);
        }
      } else {
        const source = this.splitSourceDowntime;
        const endDate = source?.time_end ? new Date(source.time_end) : null;
        const last = this.splitIntervals[this.splitIntervals.length - 1];
        if (endDate && Number.isFinite(endDate.getTime())) {
          last.endDateChoice = this.isSourceEndSameDayAsStart(source)
            ? "start"
            : "tomorrow";
          last.endTime = this.getTimeFromDate(endDate);
        }
      }
    },

    /**
     * @method formatDowntimeDateTime
     * @description Форматирование времени начала/окончания простоя для отображения
     * @param {string|number|null|undefined} value - ISO-строка, timestamp или пустое значение
     * @returns {string} Отформатированная строка даты и времени (DD.MM.YYYY, HH:mm) или прочерк
     */
    formatDowntimeDateTime(value) {
      if (value == null || value === "") return "—";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "—";
      return date.toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    },

    toDatetimeLocal(value) {
      if (!value) return null;
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return null;
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
        d.getDate(),
      )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },

    toTimeString(value) {
      if (!value) return null;
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return null;
      const pad = (n) => String(n).padStart(2, "0");
      return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },

    // Обратная операция для toTimeString: локальное "ЧЧ:мм" → ISO-строка
    // (эпоха-заглушка 1970-01-01, только время имеет смысл)
    timeStringToIso(timeString) {
      const [hours, minutes] = timeString.split(":").map(Number);
      return new Date(1970, 0, 1, hours, minutes, 0, 0).toISOString();
    },

    /**
     * @method formatDurationMs
     * @description Форматирует длительность (мс) в "ч мин сек"
     * @param {number|null} ms
     * @returns {string}
     */
    formatDurationMs(ms) {
      if (ms == null) return "—";
      if (!Number.isFinite(ms)) return "—";
      if (ms < 0) return "Некорректный диапазон";

      const totalSeconds = Math.floor(ms / 1000);
      const seconds = totalSeconds % 60;
      const totalMinutes = Math.floor(totalSeconds / 60);
      const minutes = totalMinutes % 60;
      const hours = Math.floor(totalMinutes / 60);

      if (hours > 0)
        return `${hours} ч ${String(minutes).padStart(2, "0")} мин`;
      if (minutes > 0)
        return `${minutes} мин ${String(seconds).padStart(2, "0")} с`;
      return `${seconds} с`;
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
     * @method updateModelData
     * @description Обновление данных модели
     * @async
     * @returns {Promise<void>}
     */
    async updateModelData() {
      if (!this.modelId) {
        console.error("ID модели не указан");
        return;
      }

      const payload = {
        id: this.modelId,
        id_shift: this.shiftId || this.$route.params.id,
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
          time_start: downTime.time_start
            ? this.isLocation
              ? downTime.time_start
              : this.timeStringToIso(downTime.time_start)
            : null,
          time_end: downTime.time_end
            ? this.isLocation
              ? downTime.time_end
              : this.timeStringToIso(downTime.time_end)
            : null,
          losses: downTime.losses,
          brl4_brl6_connection: "",
          description: downTime.description,
          root_cause: downTime.rootCause,
          measures_taken: downTime.measuresTaken,
          status_auto: downTime.statusAuto,
        })),

        corrective_actions: this.correctiveActions.map((action) => ({
          new_id_area: action.areaId,
          norm_plan: this.planProductionRate,
          norm_fact: this.ku,
          losses: this.correctiveActionLossPieces(),
          description: action.description,
          reason: action.reason,
          measures: action.measures,
        })),

        area_in_out: this.areas.map((area) => ({
          area: area.area,
          in: area.in,
          out: area.out,
        })),

        area_list_work: this.localSelectedAreas,
      };

      this.$emit("updateModelData", payload);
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
      if (this.areasData && this.areasData.length > 0) {
        this.localSelectedAreas = [...this.selectedAreaID] || [];
      }
    },
  },

  computed: {
    /**
     * @computed splitSourceDowntime
     * @description Исходная запись простоя, выбранная для разделения (для отображения времени в диалоге)
     * @returns {Object|null}
     */
    splitSourceDowntime() {
      if (this.splitDowntimeIndex == null) return null;
      return this.downTimes[this.splitDowntimeIndex] || null;
    },

    splitDowntimeDurationMs() {
      const start = this.splitSourceDowntime?.time_start;
      const end = this.splitSourceDowntime?.time_end;
      if (start == null || end == null || start === "" || end === "")
        return null;
      const startDate = new Date(start);
      const endDate = new Date(end);
      const startMs = startDate.getTime();
      const endMs = endDate.getTime();
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
      return endMs - startMs;
    },

    splitDowntimeDurationMinutes() {
      if (this.splitDowntimeDurationMs == null) return null;
      if (this.splitDowntimeDurationMs < 0) return null;
      return Math.round(this.splitDowntimeDurationMs / 60000);
    },

    splitDowntimeDurationText() {
      return this.formatDurationMs(this.splitDowntimeDurationMs);
    },

    /**
     * @description Сумма минут по всем интервалам (дата/время конца − дата/время начала).
     */
    splitIntervalsTotalMinutes() {
      if (!this.splitIntervals || this.splitIntervals.length === 0) return 0;
      return this.splitIntervals.reduce((sum, interval) => {
        const startDate = parseDateTimeMask(interval.start);
        const endDate = parseDateTimeMask(this.getIntervalEndFull(interval));
        if (!startDate || !endDate) return sum;
        if (endDate.getTime() <= startDate.getTime()) return sum;
        return (
          sum + Math.round((endDate.getTime() - startDate.getTime()) / 60000)
        );
      }, 0);
    },

    /**
     * @description Есть ли хотя бы один интервал, где время окончания раньше времени начала.
     */
    hasAnyIntervalEndBeforeStart() {
      if (!this.splitIntervals || this.splitIntervals.length === 0)
        return false;
      return this.splitIntervals.some((interval) =>
        this.isIntervalEndBeforeStart(interval),
      );
    },
    /** @description Дата сегодня в формате ДД.ММ.ГГГГ (fallback для выбора даты окончания). */
    todayDateString() {
      const d = new Date();
      return `${String(d.getDate()).padStart(2, "0")}.${String(
        d.getMonth() + 1,
      ).padStart(2, "0")}.${d.getFullYear()}`;
    },
    /** @description Дата завтра в формате ДД.ММ.ГГГГ (fallback для выбора даты окончания). */
    tomorrowDateString() {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      return `${String(d.getDate()).padStart(2, "0")}.${String(
        d.getMonth() + 1,
      ).padStart(2, "0")}.${d.getFullYear()}`;
    },
    ...mapGetters("getAreasInDefects", [
      "getDefectsFirstLevel",
      "getAllDefectsSecondLevelFlat",
    ]),
    ...mapState("getAreaListModelWork", ["areasData"]),
    ...mapState("getDefaultValueArea", ["financeData"]),
    flagTwoWay() {
      return this.shiftLegacyStoreState.flagTwoWay;
    },
    ...mapState("getRelatedModelEdit", ["relatedModel"]),

    ...mapGetters("getCurrentModelData", ["selectedAreaID"]),

    getRelatedModelData() {
      return this.shiftLegacyGetter("getRelatedModelData") || [];
    },
    getLoadingData() {
      return this.shiftLegacyGetter("getLoadingData") || false;
    },
    getModelInfoLabelObject() {
      return this.shiftLegacyGetter("getModelInfoLabelObject") || {};
    },
    getFlagSbs() {
      return this.shiftLegacyGetter("getFlagSbs") || false;
    },
    isLocation() {
      return BASE_LOCATION === "Bor";
    },

    /**
     * @computed hasCorrectiveActionDiscrepancy
     * @description Показывать ли карточку «Потери по времени» - решается один раз при
     *   заполнении формы (fillFormFromData), не пересчитывается на лету при правке полей
     *   самой карточки пользователем (см. план CORRECTIVE_ACTIONS_AUTO_TRIGGER_PLAN.md).
     *   На Боре блок не показывается никогда - гейт на всякий случай продублирован и
     *   здесь (не только в fillFormFromData), чтобы не показать блок, даже если в
     *   correctiveActions что-то попало с бэка (ku/ku_budget там - % использования
     *   оборудования, не штук в час, сравнивать с ними «норму выработки» бессмысленно).
     * @returns {boolean}
     */
    hasCorrectiveActionDiscrepancy() {
      if (this.isLocation) return false;
      return this.correctiveActions.length > 0;
    },

    isNpOrScrap() {
      return this.isLocation ? ["НП", "Брак"] : ["Ремонт", "Брак"];
    },

    isFormValid() {
      const hasRequiredFields =
        this.model && this.article && this.selectTypeOfModel;
      if (!hasRequiredFields) return false;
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
     * @computed updateNetPackValue
     * @description Автоматический расчет значения NetPack на основе yield, ku и speed
     * @returns {number|string} Рассчитанное значение NetPack или пустая строка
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
     * @computed seriesItems
     * @description Опции для поля Серия/Развитие/Вжигание/SBS; SBS доступна только при getFlagSbs === true
     * @returns {Array<string>}
     */
    seriesItems() {
      if (this.isLocation) {
        const base = ["Серия", "Развитие", "Вжигание"];
        return this.getFlagSbs ? [...base, "SBS"] : base;
      } else {
        return ["Серия", "Новый проект"];
      }
    },

    /**
     * @computed seriesLabel
     * @description Подпись для поля выбора; включает SBS только при getFlagSbs === true
     */
    seriesLabel() {
      if (this.isLocation) {
        return this.getFlagSbs
          ? "Серия/Развитие/Вжигание/SBS:"
          : "Серия/Развитие/Вжигание:";
      } else {
        return "Серия/Новый проект:";
      }
    },

    /**
     * @computed layoutTitleNormalized
     * @description Нормализованное название участка (trim + lowerCase) c fallback из другого стора
     */
    layoutTitleNormalized() {
      const fromMaster = this.getModelInfoLabelObject?.area_title;
      const fromShift = this.shiftLegacyGetter(
        "getModelInfoLabelObject",
      )?.layouts_title;
      const value = fromMaster || fromShift || "";
      return String(value).trim().toLowerCase();
    },

    /**
     * @computed localShowDialog
     * @description Двусторонняя привязка для управления отображением диалога
     */
    localShowDialog: {
      get() {
        return this.isShowDialogEditModel;
      },
      set(value) {
        this.$emit("update:isShowDialogEditModel", value);
      },
    },

    /**
     * @computed downtimeTypes
     * @description Получение типов простоев из констант
     * @returns {Array} Массив типов простоев
     */
    downtimeTypes() {
      return DOWNTIME_TYPES;
    },

    /**
     * @computed totalDefects
     * @description Расчет общего количества дефектов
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
     * @description Расчет разницы между максимальным входом и минимальным выходом
     * @returns {number} Разница между входом и выходом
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

    disabledInOut() {
      return this.getModelInfoLabelObject?.flag_18_way === true ? true : false;
    },
  },
};
</script>

<style scoped>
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
  /* Явно visible - иначе браузер по спецификации CSS сам подставляет overflow-y: auto
     раз overflow-x не visible (правило вычисленного значения overflow), и карточка
     «Потери по времени» (два ряда полей в колонке, выше остальных блоков) начинает
     скроллиться вертикально сама по себе, что не нужно - тут нужен только горизонтальный
     скролл, как и было для остальных карточек (Простои/Дефекты). */
  overflow-y: visible;
  padding: 8px 0;
  position: relative;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
}

.horizontal-scroll-container::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 30px;
  background: linear-gradient(to right, transparent, rgba(255, 255, 255, 0.8));
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s;
  z-index: 2;
}

.horizontal-scroll-container:hover::after {
  opacity: 1;
}

.text-no-wrap {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.flex-col-min {
  display: flex;
  flex-direction: column;
  min-width: 0;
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

.split-downtime {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.split-downtime-summary {
  padding: 14px 16px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: linear-gradient(
    180deg,
    rgba(45, 45, 45, 0.04),
    rgba(45, 45, 45, 0.02)
  );
}

.split-downtime-summary__label {
  letter-spacing: 0.02em;
}

.split-downtime-summary__value {
  margin-top: 4px;
  font-size: 28px;
  line-height: 34px;
  font-weight: 700;
  color: #2d2d2d;
}

.split-downtime-summary__value--error {
  color: #b00020;
}

.split-downtime-summary__warning {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ed6c02;
}

.split-downtime-summary__hint {
  margin-top: 2px;
}

.split-downtime-field-warning {
  display: flex;
  align-items: center;
}

.split-downtime-field-warning .text-caption {
  line-height: 1.2;
}

.split-downtime-row {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  width: 100%;
}

.split-downtime-field {
  flex: 1;
  min-width: 0;
}

.split-downtime-interval-card {
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
  background: #fafafa;
  padding: 0;
  margin-bottom: 12px;
  overflow: visible;
}

.split-downtime-interval-card:last-child {
  margin-bottom: 0;
}

.split-downtime-interval-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  margin-bottom: 0;
  background: linear-gradient(
    135deg,
    rgba(45, 45, 45, 0.06) 0%,
    rgba(45, 45, 45, 0.02) 100%
  );
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  border-left: 3px solid #2d2d2d;
}

.split-downtime-interval-card__header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.split-downtime-interval-card__duration {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 4px 10px;
  background: rgba(45, 45, 45, 0.08);
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #2d2d2d;
  letter-spacing: 0.02em;
}

.split-downtime-interval-card__duration-icon {
  color: rgba(45, 45, 45, 0.6) !important;
}

.split-downtime-interval-card__duration-text {
  line-height: 1.2;
}

.split-downtime-interval-card__number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fff;
  background: #2d2d2d;
  border-radius: 6px;
  line-height: 1;
}

.split-downtime-interval-card__title {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #2d2d2d;
  letter-spacing: 0.02em;
}

.split-downtime-interval-row {
  padding: 14px 16px;
}

.split-downtime-interval-row {
  margin-bottom: 0;
}

.split-downtime-interval-card__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 0;
  padding: 12px 16px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(0, 0, 0, 0.02);
}

.split-downtime-btn-split,
.split-downtime-btn-delete {
  text-transform: none;
  letter-spacing: 0.02em;
}

.split-downtime-edit-fields {
  padding-top: 4px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
}

.split-downtime-interval-separator {
  display: flex;
  align-items: center;
  align-self: flex-end;
  gap: 8px;
  padding-bottom: 8px;
  flex-shrink: 0;
}

.split-downtime-interval-separator__line {
  width: 24px;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(45, 45, 45, 0.25) 20%,
    rgba(45, 45, 45, 0.35) 50%,
    rgba(45, 45, 45, 0.25) 80%,
    transparent
  );
  border-radius: 1px;
}

.split-downtime-interval-separator__icon {
  color: rgba(45, 45, 45, 0.5) !important;
  flex-shrink: 0;
}

.split-downtime-field-end {
  position: relative;
}

.split-downtime-end-row {
  display: flex;
  align-items: stretch;
  gap: 12px;
}

.split-downtime-end-date-wrap {
  position: relative;
  flex: 0 0 auto;
  min-width: 140px;
  overflow: visible;
}

.split-downtime-end-date-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  padding: 0 16px;
  border: 1px solid rgba(0, 0, 0, 0.38);
  border-radius: 4px;
  background: #fff;
  font-size: 0.875rem;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.split-downtime-end-date-trigger:hover:not(
    .split-downtime-end-date-trigger--readonly
  ) {
  border-color: rgba(0, 0, 0, 0.87);
}

.split-downtime-end-date-trigger--readonly {
  cursor: default;
  background: #f5f5f5;
  color: rgba(0, 0, 0, 0.38);
}

.split-downtime-end-time-field {
  flex: 1;
  min-width: 0;
}

.split-downtime-date-card {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 1000;
  margin-top: 4px;
  padding: 12px 16px;
  min-width: 220px;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.split-downtime-date-card__title {
  font-size: 0.75rem;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 10px;
}

.split-downtime-date-card__options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.split-downtime-date-card__btn {
  justify-content: flex-start;
  text-transform: none;
  letter-spacing: 0.02em;
}

.split-downtime-date-card__btn--active {
  background: rgba(45, 45, 45, 0.08) !important;
  border-color: #2d2d2d !important;
  color: #2d2d2d !important;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter,
.fade-leave-to {
  opacity: 0;
}

.split-validation-dialog__intro {
  color: rgba(0, 0, 0, 0.7);
  line-height: 1.5;
}

.split-validation-dialog__list {
  margin: 0;
  padding-left: 20px;
  list-style: none;
}

.split-validation-dialog__item {
  display: flex;
  align-items: flex-start;
  padding: 6px 0;
  font-size: 0.875rem;
  line-height: 1.4;
  color: #2d2d2d;
}

.split-validation-dialog__item .v-icon {
  flex-shrink: 0;
  margin-top: 2px;
}

/*
 * Отрицательная «Потеря по времени» (факт опередил план) - подсветка зелёным вместо
 * обычного вида readonly-поля, см. isCorrectiveActionTimeLossNegative.
 */
.time-loss-field--ahead ::v-deep .v-input__slot {
  background: rgba(76, 175, 80, 0.1);
}

.time-loss-field--ahead ::v-deep fieldset {
  border-color: #4caf50 !important;
}

.time-loss-field--ahead ::v-deep input {
  color: #2e7d32;
  font-weight: 700;
}

/*
 * Подпись «Работали быстрее плана» выведена из потока (position: absolute) - иначе её
 * текст делает эту колонку выше соседних (Норма план/Норма факт) и весь ряд карточки
 * визуально "едет" (см. правку пользователя).
 */
.time-loss-hint {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  font-size: 0.75rem;
  white-space: nowrap;
}
</style>
