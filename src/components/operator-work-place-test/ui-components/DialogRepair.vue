<template>
  <div class="text-caption">
    <!-- Основная модалка -->
    <BaseDialog v-model="isLocalDialogVisible" width="95%">
      <template #header>
        <div class="d-flex align-center justify-space-between">
          <span class="text-subtitle-2">Ремонт11</span>
          <div class="mr-10">
            <v-btn text @click="openPdf">
              <v-icon color="#fff">mdi-help-box-multiple</v-icon>
            </v-btn>
            <v-btn icon small @click="toggleMinimize" dark>
              <v-icon>{{
                isMinimized ? "mdi-arrow-expand-up" : "mdi-arrow-expand-down"
              }}</v-icon>
            </v-btn>
          </div>
        </div>
      </template>

      <template #default>
        <v-card-text>
          <v-container fluid>
            <div v-if="showButtons" class="text-left mb-4">
              <v-btn
                v-for="(button, index) in buttons"
                :key="button.buttonTitle"
                :style="
                  button.active
                    ? { backgroundColor: '#2D2D2D', color: '#FFF' }
                    : {}
                "
                class="mr-3 text-caption"
                width="400"
                :disabled="button.disabled"
                @click="handleButtonClick(index, button.buttonTitle)"
              >
                {{ button.buttonTitle }}
              </v-btn>
            </div>

            <div v-if="isShowTimer" class="text-center mb-4">
              <v-sheet
                color="#718896"
                class="white--text d-flex align-center justify-center text-caption"
                width="400"
                height="40"
              >
                <span class="mr-2">{{ currentLabel }}:</span>
                <span>{{ formatTime(localTimer) }} мин.</span>
              </v-sheet>
            </div>
          </v-container>

          <div class="d-flex" ref="timeFieldsContainer">
            <div style="width: 95%" class="pa-2">
              <div class="text-left">
                <span class="font-weight-bold">Время возникновения:</span>
              </div>
              <div class="d-flex mt-5">
                <div class="mr-2">
                  <span class="ml-7">Ч.</span>
                  <v-text-field
                    class="mt-1 mr-2"
                    v-model.number="localCurrentHours"
                    type="number"
                    solo
                    outlined
                    dense
                    :disabled="isIncidentTimeDisabled"
                    @input="validateHours"
                  ></v-text-field>
                </div>
                <div class="mr-2">
                  <span class="ml-7">М.</span>
                  <v-text-field
                    class="mt-1 mr-2"
                    v-model.number="localCurrentMinutes"
                    type="number"
                    solo
                    outlined
                    dense
                    :disabled="isIncidentTimeDisabled"
                    @input="validateMinutes"
                  ></v-text-field>
                </div>
                <div class="mr-2">
                  <span class="ml-7">Д.</span>
                  <v-text-field
                    class="mt-1 mr-2"
                    v-model="localCurrentDay"
                    type="number"
                    solo
                    outlined
                    dense
                    :disabled="isIncidentTimeDisabled"
                    @input="validateDay"
                  ></v-text-field>
                </div>
                <div class="mr-2">
                  <span class="ml-7">М.</span>
                  <v-text-field
                    class="mt-1 mr-2"
                    v-model="localCurrentMonth"
                    type="number"
                    solo
                    outlined
                    dense
                    :disabled="isIncidentTimeDisabled"
                    @input="validateMonth"
                  ></v-text-field>
                </div>
                <div>
                  <span class="ml-7">Г.</span>
                  <v-autocomplete
                    class="mt-1 mr-2"
                    :items="availableYears"
                    item-text="title"
                    item-value="year"
                    v-model="localCurrentYear"
                    solo
                    dense
                    :disabled="isIncidentTimeDisabled"
                    @input="validateYear"
                  ></v-autocomplete>
                </div>
              </div>
            </div>
          </div>

          <div v-if="isIncidentTimeInvalid" class="red--text text-caption mt-2">
            Введенная дата и время не могут быть позже текущих!
          </div>

          <v-divider class="my-5"></v-divider>

          <!-- Панель "Заполняется оператором" -->
          <div class="custom-expansion-panel mb-5">
            <div
              class="custom-expansion-header"
              :style="{ backgroundColor: '#2d2d2d' }"
              @click="isOperatorPanelOpen = !isOperatorPanelOpen"
            >
              <span class="white--text text-caption"
                >Заполняется оператором</span
              >
              <v-icon color="white">{{
                isOperatorPanelOpen ? "mdi-chevron-up" : "mdi-chevron-down"
              }}</v-icon>
            </div>
            <div v-show="isOperatorPanelOpen" class="custom-expansion-content">
              <div class="d-flex mt-2">
                <div style="width: 40%">
                  <div class="mr-3">
                    <div class="text-left">
                      <span class="font-weight-bold mb-2 text-caption">
                        Добавить оборудование:
                      </span>
                    </div>
                    <v-autocomplete
                      :items="equipmentsListStruct"
                      item-text="prod_equipment_title"
                      item-value="id"
                      v-model="localEquipment"
                      solo
                      dense
                      :class="{ 'has-error': highlightedFields.equipment }"
                      @input="clearFieldHighlight('equipment')"
                    ></v-autocomplete>
                  </div>
                </div>
                <div style="width: 40%" class="mr-3">
                  <div class="text-left">
                    <span class="font-weight-bold mb-2 text-caption">
                      Открыл наряд заказ:
                    </span>
                  </div>
                  <v-autocomplete
                    :items="workers"
                    item-text="fullname"
                    item-value="id"
                    v-model="localWorker"
                    solo
                    dense
                    :class="{ 'has-error': highlightedFields.worker }"
                    @input="clearFieldHighlight('worker')"
                  ></v-autocomplete>
                </div>
                <div style="width: 14.5%">
                  <div class="text-left">
                    <span class="font-weight-bold mb-2 text-caption">
                      Выбор смены:
                    </span>
                  </div>
                  <v-autocomplete
                    solo
                    dense
                    :items="shiftNumbers"
                    item-text="shift"
                    item-value="shiftValue"
                    v-model="localShiftValue"
                    :class="{ 'has-error': highlightedFields.shift }"
                    @input="clearFieldHighlight('shift')"
                  ></v-autocomplete>
                </div>
              </div>
              <div style="width: 95%" class="mt-4">
                <div class="text-left">
                  <span class="font-weight-bold mb-2 text-caption">
                    Описание проблемы:
                  </span>
                </div>
                <v-textarea
                  solo
                  dense
                  auto-grow
                  rows="2"
                  v-model="localProblemDescription"
                  :class="{ 'has-error': highlightedFields.problemDescription }"
                  @input="clearFieldHighlight('problemDescription')"
                ></v-textarea>
              </div>
              <div class="d-flex mt-4" style="gap: 5px">
                <div style="width: 47.3%">
                  <div class="text-left">
                    <span class="font-weight-bold mb-2 text-caption">
                      Укажите состояние линии на момент аварии:
                    </span>
                  </div>
                  <v-autocomplete
                    solo
                    dense
                    :items="downtimesList"
                    item-text="title"
                    item-value="value"
                    v-model="localDowntimeValue"
                    :class="{ 'has-error': highlightedFields.downtimeValue }"
                    @input="clearFieldHighlight('downtimeValue')"
                  ></v-autocomplete>
                </div>
                <div style="width: 47.3%">
                  <div class="text-left">
                    <span class="font-weight-bold mb-2 text-caption">
                      Продукция:
                    </span>
                  </div>
                  <v-text-field
                    solo
                    dense
                    auto-grow
                    rows="2"
                    v-model="localModelGlass"
                    :class="{ 'has-error': highlightedFields.modelGlass }"
                    @input="clearFieldHighlight('modelGlass')"
                  ></v-text-field>
                </div>
              </div>
            </div>
          </div>

          <v-divider
            v-if="
              statusShowFields === 'end_repair' ||
              statusShowFields === 'start_line'
            "
            class="my-2"
          ></v-divider>

          <!-- Панель "Заполняется дежурным" -->
          <div
            v-if="
              statusShowFields === 'end_repair' ||
              statusShowFields === 'start_line'
            "
            class="custom-expansion-panel mb-5"
          >
            <div
              class="custom-expansion-header"
              :style="{ backgroundColor: '#2d2d2d' }"
              @click="isOnCallPanelOpen = !isOnCallPanelOpen"
            >
              <span class="white--text text-caption">Заполняется дежурным</span>
              <v-icon color="white">{{
                isOnCallPanelOpen ? "mdi-chevron-up" : "mdi-chevron-down"
              }}</v-icon>
            </div>
            <div v-show="isOnCallPanelOpen" class="custom-expansion-content">
              <div style="width: 95%" class="mb-4">
                <div class="text-left">
                  <span class="font-weight-bold mb-2 text-caption">
                    Количество человек:
                  </span>
                </div>
                <v-text-field
                  solo
                  dense
                  auto-grow
                  type="number"
                  rows="2"
                  v-model.number="localHumanQnt"
                  :class="{ 'has-error': highlightedFields.humanQnt }"
                  @input="clearFieldHighlight('humanQnt')"
                ></v-text-field>
              </div>
              <div style="width: 95%" class="mb-4">
                <div class="text-left">
                  <span class="font-weight-bold mb-2 text-caption">
                    Трудозатраты (человеко-часы):
                  </span>
                </div>
                <v-text-field
                  solo
                  dense
                  auto-grow
                  type="number"
                  rows="2"
                  v-model.number="localHumanHours"
                  :class="{ 'has-error': highlightedFields.humanHours }"
                  @input="clearFieldHighlight('humanHours')"
                ></v-text-field>
              </div>
              <div style="width: 95%" class="mb-4">
                <div class="text-left">
                  <span class="font-weight-bold mb-2 text-caption">
                    Корневая причина:
                  </span>
                </div>
                <v-textarea
                  solo
                  dense
                  auto-grow
                  rows="2"
                  v-model="localRootCause"
                  :class="{ 'has-error': highlightedFields.rootCause }"
                  @input="clearFieldHighlight('rootCause')"
                ></v-textarea>
              </div>
              <div style="width: 95%" class="mb-4">
                <div class="text-left">
                  <span class="font-weight-bold mb-2 text-caption">
                    Краткосрочные действия:
                  </span>
                </div>
                <v-textarea
                  solo
                  dense
                  auto-grow
                  rows="2"
                  v-model="localShortTermActions"
                  :class="{ 'has-error': highlightedFields.shortTermActions }"
                  @input="clearFieldHighlight('shortTermActions')"
                ></v-textarea>
              </div>
              <div style="width: 95%" class="mb-4">
                <div class="text-left">
                  <span class="font-weight-bold mb-2 text-caption">
                    Неисправность:
                  </span>
                </div>
                <v-textarea
                  solo
                  dense
                  auto-grow
                  rows="2"
                  v-model="localMalfunction"
                  :class="{ 'has-error': highlightedFields.malfunction }"
                  @input="clearFieldHighlight('malfunction')"
                ></v-textarea>
              </div>
            </div>
          </div>

          <v-divider
            v-if="
              statusShowFields === 'end_repair' ||
              statusShowFields === 'start_line'
            "
            class="my-2"
          ></v-divider>

          <!-- Панель "Используемые материалы" -->
          <div
            v-if="
              statusShowFields === 'end_repair' ||
              statusShowFields === 'start_line'
            "
            class="custom-expansion-panel mb-5"
          >
            <div
              class="custom-expansion-header"
              :style="{ backgroundColor: '#2d2d2d' }"
              @click="isMaterialsPanelOpen = !isMaterialsPanelOpen"
            >
              <span class="white--text text-caption"
                >Используемые материалы</span
              >
              <v-icon color="white">{{
                isMaterialsPanelOpen ? "mdi-chevron-up" : "mdi-chevron-down"
              }}</v-icon>
            </div>
            <div v-show="isMaterialsPanelOpen" class="custom-expansion-content">
              <v-card>
                <v-card-text>
                  <v-container>
                    <div
                      v-for="(item, index) in localUsedParts"
                      :key="index"
                      class="d-flex align-center"
                      style="column-gap: 5px"
                    >
                      <div style="width: 32%">
                        <div class="text-left">
                          <span class="font-weight-bold mb-2 text-caption">
                            SAP номер:
                          </span>
                        </div>
                        <v-text-field
                          solo
                          dense
                          v-model.number="item.sapNumber"
                          type="number"
                          :class="{
                            'has-error':
                              highlightedFields[`sapNumber_${index}`],
                          }"
                          @input="clearFieldHighlight(`sapNumber_${index}`)"
                        ></v-text-field>
                      </div>
                      <div style="width: 32%">
                        <div class="text-left">
                          <span class="font-weight-bold mb-2 text-caption">
                            Наименование:
                          </span>
                        </div>
                        <v-text-field
                          solo
                          dense
                          v-model="item.name"
                          :class="{
                            'has-error': highlightedFields[`name_${index}`],
                          }"
                          @input="clearFieldHighlight(`name_${index}`)"
                        ></v-text-field>
                      </div>
                      <div style="width: 32%">
                        <div class="text-left">
                          <span class="font-weight-bold mb-2 text-caption">
                            Количество запчастей шт.:
                          </span>
                        </div>
                        <v-text-field
                          type="number"
                          solo
                          dense
                          v-model.number="item.value"
                          :class="{
                            'has-error': highlightedFields[`value_${index}`],
                          }"
                          @input="clearFieldHighlight(`value_${index}`)"
                        ></v-text-field>
                      </div>
                      <div>
                        <v-btn text small @click="deletePartsGroup(index)">
                          <v-icon>mdi-delete-forever</v-icon>
                        </v-btn>
                      </div>
                    </div>
                    <div class="text-right mt-3">
                      <v-btn
                        color="#718896"
                        small
                        class="white--text"
                        @click="addUsedParts"
                      >
                        Добавить материал
                      </v-btn>
                    </div>
                  </v-container>
                </v-card-text>
              </v-card>
            </div>
          </div>

          <!-- Панель "Влияние на ОЕЕ / Аварийный брак" -->
          <div
            v-if="statusShowFields === 'start_line'"
            class="custom-expansion-panel mb-5"
          >
            <div
              class="custom-expansion-header"
              :style="{ backgroundColor: '#2d2d2d' }"
              @click="isOeePanelOpen = !isOeePanelOpen"
            >
              <span class="white--text text-caption"
                >Влияние на ОЕЕ / Аварийный брак</span
              >
              <v-icon color="white">{{
                isOeePanelOpen ? "mdi-chevron-up" : "mdi-chevron-down"
              }}</v-icon>
            </div>
            <div v-show="isOeePanelOpen" class="custom-expansion-content">
              <v-card>
                <v-card-text>
                  <v-container>
                    <div style="width: 95%" class="mb-4">
                      <div class="text-left">
                        <span class="font-weight-bold mb-2 text-caption">
                          Влияние на OEE мин.:
                        </span>
                      </div>
                      <v-text-field
                        solo
                        dense
                        auto-grow
                        type="number"
                        rows="2"
                        v-model.number="localImpactOee"
                        :class="{ 'has-error': highlightedFields.impactOee }"
                        @input="clearFieldHighlight('impactOee')"
                      ></v-text-field>
                    </div>
                    <div style="width: 95%">
                      <div class="text-left">
                        <span class="font-weight-bold mb-2 text-caption">
                          Аварийный брак шт.:
                        </span>
                      </div>
                      <v-text-field
                        solo
                        dense
                        auto-grow
                        type="number"
                        rows="2"
                        v-model.number="localEmergencyMarriage"
                        :class="{
                          'has-error': highlightedFields.emergencyMarriage,
                        }"
                        @input="clearFieldHighlight('emergencyMarriage')"
                      ></v-text-field>
                    </div>
                  </v-container>
                </v-card-text>
              </v-card>
            </div>
          </div>
        </v-card-text>
      </template>

      <template #footer>
        <v-card-actions class="d-flex justify-space-around pt-4 pb-4">
          <v-btn
            class="white--text pt-3 pb-3"
            width="160px"
            :style="{ backgroundColor: accentBackground }"
            @click="closeDialogRepair()"
          >
            ОТМЕНИТЬ
          </v-btn>
          <v-btn
            class="white--text pt-3 pb-3"
            :style="{ backgroundColor: accentBackground }"
            @click="saveMaitanence()"
            :disabled="!isFormValid || isIncidentTimeInvalid"
          >
            запустить в поток и деактивировать простой
          </v-btn>
        </v-card-actions>
      </template>
    </BaseDialog>

    <!-- Модалка подтверждения закрытия -->
    <BaseDialog v-model="isShowDialogConfrim" :width="600">
      <template #header> Подтвердить закрытие окна? </template>
      <template #footer>
        <div class="d-flex justify-center">
          <v-btn
            class="white--text mr-2"
            width="160px"
            color="#2d2d2d"
            @click="isShowDialogConfrim = false"
          >
            ОТМЕНИТЬ
          </v-btn>
          <v-btn
            class="white--text pt-3 pb-3"
            :style="{ backgroundColor: accentBackground }"
            width="160px"
            @click="confrimClose()"
          >
            подтвердить
          </v-btn>
        </div>
      </template>
    </BaseDialog>

    <!-- Модалка с незаполненными полями -->
    <BaseDialog v-model="showEmptyFieldsDialog" :width="600">
      <template #header>
        <div class="text-subtitle-1 white--text">
          Информация о незаполненных полях:
        </div>
      </template>
      <template #default>
        <div class="d-flex justify-center align-center">
          <v-icon class="mr-2">mdi-alert</v-icon>
          <span class="text-subtitle-1 red--text"
            >У вас есть незаполненные поля</span
          >
        </div>
        <v-divider class="mt-2 mb-2"></v-divider>
        <ul class="text-left">
          <li
            v-for="(field, index) in emptyFields"
            :key="index"
            class="mb-1 red--text"
          >
            {{ field }}
          </li>
        </ul>
        <v-divider class="mt-2 mb-2"></v-divider>
        <div>
          <span class="font-weight-bold">
            Вы уверены, что хотите запустить линию в поток?
          </span>
        </div>
      </template>

      <template #footer>
        <div class="d-flex justify-end">
          <v-btn
            color="#718896"
            class="mr-2"
            dark
            @click="showEmptyFieldsDialog = false"
            >Отмена</v-btn
          >
          <v-btn color="#2D2D2D" dark @click="confirmEmptyFields"
            >Подтвердить</v-btn
          >
        </div>
      </template>
    </BaseDialog>
  </div>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import { mapState } from "vuex";

export default {
  name: "RepairDialog",
  components: {
    BaseDialog,
  },
  props: {
    isShowDialogRepair: { type: Boolean, default: false },
    accentBackground: { type: String, default: "#2D2D2D" },
    accentBackgroundColor: { type: String, default: "#2D2D2D" },
    showButtons: { type: Boolean, default: false },
    isShowTimer: { type: Boolean, default: false },
    buttons: { type: Array, default: () => [] },
    currentLabel: { type: String, default: "" },
    statusShowFields: { type: String, default: "" },
    problemDescription: { type: String, default: "" },
    shortTermActions: { type: String, default: "" },
    rootCause: { type: String, default: "" },
    timer: { type: Number, default: 0 },
    workers: { type: Array, default: () => [] },
    worker: { type: [String, Number], default: "" },
    equipmentsListStruct: { type: Array, default: () => [] },
    equipment: { type: [String, Number], default: "" },
    formatTime: { type: Function, required: true },
    shiftNumbers: { type: Array, default: () => [] },
    shiftValue: { type: [Number, String], default: null },
    downtimesList: { type: Array, default: () => [] },
    malfunction: { type: String, default: "" },
    downtimeValue: { type: [String, Number], default: "" },
    modelGlass: { type: String, default: "" },
    usedParts: { type: Array, default: () => [] },
    humanHours: { type: [Number, String], default: null },
    humanQnt: { type: [Number, String], default: null },
    impactOee: { type: [Number, String], default: "" },
    emergencyMarriage: { type: [Number, String], default: "" },
    currentHours: { type: [Number, String], default: "" },
    currentMinutes: { type: [Number, String], default: "" },
    currentDay: { type: [Number, String], default: "" },
    currentMonth: { type: [Number, String], default: "" },
    currentYear: { type: [Number, String], default: "" },
    isIncidentTimeDisabled: { type: Boolean, default: false },
  },
  data() {
    return {
      localImpactOee:
        this.impactOee ?? this.getFromLocalStorage("localImpactOee") ?? 0,
      localEmergencyMarriage:
        this.emergencyMarriage ??
        this.getFromLocalStorage("localEmergencyMarriage") ??
        0,
      localHumanHours:
        this.humanHours || this.getFromLocalStorage("humanHours"),
      localMalfunction:
        this.malfunction || this.getFromLocalStorage("malfunction"),
      localDowntimeValue:
        this.downtimeValue || this.getFromLocalStorage("downtimeValue"),
      localModelGlass:
        this.modelGlass || this.getFromLocalStorage("modelGlass"),
      isLocalDialogVisible:
        this.isShowDialogRepair || this.getFromLocalStorage("isDialogVisible"),
      localProblemDescription:
        this.problemDescription ||
        this.getFromLocalStorage("localProblemDescription"),
      localShortTermActions:
        this.shortTermActions ||
        this.getFromLocalStorage("localShortTermActions"),
      localRootCause:
        this.rootCause || this.getFromLocalStorage("localRootCause"),
      localWorker: this.worker || this.getFromLocalStorage("localWorker"),
      localCurrentHours: this.getFromLocalStorage("localCurrentHours"),
      localCurrentMinutes: this.getFromLocalStorage("localCurrentMinutes"),
      localCurrentDay: this.getFromLocalStorage("localCurrentDay"),
      localCurrentMonth: this.getFromLocalStorage("localCurrentMonth"),
      localCurrentYear: this.getFromLocalStorage("localCurrentYear"),
      localEquipment: this.getFromLocalStorage("localEquipment"),
      localTimer: this.timer || this.getFromLocalStorage("localTimer"),
      intervalId: null,
      buttonTitle: "",
      localShiftValue:
        this.shiftValue || this.getFromLocalStorage("shiftValue"),
      isShowDialogConfrim: false,
      localUsedParts:
        this.usedParts || this.getFromLocalStorage("localUsedParts"),
      localHumanQnt: this.humanQnt || this.getFromLocalStorage("humanQnt"),
      isIncidentTimeInvalid: false,
      highlightedFields: {},
      emptyFields: [],
      showEmptyFieldsDialog: false,
      isOperatorPanelOpen: true,
      isOnCallPanelOpen: false,
      isMaterialsPanelOpen: false,
      isOeePanelOpen: false,
    };
  },
  mounted() {
    const routeId = this.$route.params.id;
    const savedInvalidState = localStorage.getItem(
      `incidentTimeInvalid_${routeId}`,
    );
    this.isIncidentTimeInvalid = savedInvalidState === "true";
    this.highlightTimeFields(this.isIncidentTimeInvalid);
    if (this.isLocalDialogVisible) {
      this.startInterval();
    }
  },
  beforeDestroy() {
    this.stopInterval();
  },
  watch: {
    isShowDialogRepair(newVal) {
      this.isLocalDialogVisible = newVal;
    },
    isLocalDialogVisible(newVal) {
      if (newVal) {
        this.startInterval();
      } else {
        this.stopInterval();
      }
      this.$emit("update:isShowDialogRepair", newVal);
      this.saveToLocalStorage("isDialogVisible", newVal);
    },
    impactOee(newVal) {
      this.localImpactOee = newVal;
    },
    localImpactOee(newVal) {
      const value = newVal === null || newVal === "" ? 0 : newVal;
      this.localImpactOee = value;
      this.saveToLocalStorage("localImpactOee", value);
      this.$emit("update:impactOee", value);
    },
    localEmergencyMarriage(newVal) {
      const value = newVal === null || newVal === "" ? 0 : newVal;
      this.localEmergencyMarriage = value;
      this.saveToLocalStorage("localEmergencyMarriage", value);
      this.$emit("update:emergencyMarriage", value);
    },
    usedParts(newVal) {
      this.localUsedParts = newVal;
    },
    localUsedParts: {
      handler(newVal) {
        this.saveToLocalStorage("localUsedParts", newVal);
        this.$emit("update:usedParts", newVal);
      },
      deep: true,
    },
    localProblemDescription(newVal) {
      this.saveToLocalStorage("localProblemDescription", newVal);
    },
    localShortTermActions(newVal) {
      this.saveToLocalStorage("localShortTermActions", newVal);
    },
    localRootCause(newVal) {
      this.saveToLocalStorage("localRootCause", newVal);
    },
    currentHours(newVal) {
      this.localCurrentHours = newVal;
      this.saveToLocalStorage("localCurrentHours", newVal);
    },
    localCurrentHours(newVal) {
      this.validateIncidentTime();
      this.saveToLocalStorage("localCurrentHours", newVal);
    },
    currentMinutes(newVal) {
      this.localCurrentMinutes = newVal;
      this.saveToLocalStorage("localCurrentMinutes", newVal);
    },
    localCurrentMinutes(newVal) {
      this.validateIncidentTime();
      this.saveToLocalStorage("localCurrentMinutes", newVal);
    },
    currentDay(newVal) {
      this.localCurrentDay = newVal;
      this.saveToLocalStorage("localCurrentDay", newVal);
    },
    localCurrentDay(newVal) {
      this.validateIncidentTime();
      this.saveToLocalStorage("localCurrentDay", newVal);
    },
    currentMonth(newVal) {
      this.localCurrentMonth = newVal;
      this.saveToLocalStorage("localCurrentMonth", newVal);
    },
    localCurrentMonth(newVal) {
      this.validateIncidentTime();
      this.saveToLocalStorage("localCurrentMonth", newVal);
    },
    currentYear(newVal) {
      this.localCurrentYear = newVal;
      this.validateIncidentTime();
      this.saveToLocalStorage("localCurrentYear", newVal);
    },
    localCurrentYear(newVal) {
      this.validateIncidentTime();
      this.saveToLocalStorage("localCurrentYear", newVal);
    },
    localWorker(newVal) {
      this.saveToLocalStorage("localWorker", newVal);
    },
    localEquipment(newVal) {
      this.saveToLocalStorage("localEquipment", newVal);
    },
    timer(newVal) {
      this.localTimer = newVal;
    },
    localTimer(newVal) {
      this.saveToLocalStorage("localTimer", newVal);
    },
    localShiftValue(newVal) {
      this.saveToLocalStorage("shiftValue", newVal);
    },
    localMalfunction(newVal) {
      this.saveToLocalStorage("malfunction", newVal);
    },
    localHumanHours(newVal) {
      this.saveToLocalStorage("humanHours", newVal);
    },
    localDowntimeValue(newVal) {
      this.saveToLocalStorage("downtimeValue", newVal);
    },
    modelGlass(newVal) {
      if (newVal !== undefined && newVal !== this.localModelGlass) {
        this.localModelGlass = newVal;
        this.saveToLocalStorage("modelGlass", newVal);
      }
    },
    localModelGlass(newVal) {
      this.saveToLocalStorage("modelGlass", newVal);
      this.$emit("update:modelGlass", newVal);
    },
    downtimeValue(newVal) {
      this.localDowntimeValue = newVal;
      this.saveToLocalStorage("downtimeValue", newVal);
    },
    humanQnt(newVal) {
      this.localHumanQnt = newVal;
      this.saveToLocalStorage("humanQnt", newVal);
    },
    localHumanQnt(newVal) {
      this.saveToLocalStorage("humanQnt", newVal);
    },
  },
  methods: {
    toggleMinimize() {
      this.$store.dispatch("stateDialogSettings/toggleMinimize");
    },
    openPdf() {
      window.open("/instruction/instruction-maitanence.pdf", "_blank");
    },
    validateHours(value) {
      if (value < 0 || value > 23) {
        this.localCurrentHours = 23;
      }
    },
    validateMinutes(value) {
      if (value < 0 || value > 59) {
        this.localCurrentMinutes = 59;
      }
    },
    validateDay(value) {
      const day = parseInt(value, 10);
      const month = parseInt(this.localCurrentMonth, 10);
      const year = parseInt(this.localCurrentYear, 10);
      if (isNaN(day) || day < 1) {
        this.localCurrentDay = 1;
        return;
      }
      const maxDaysInMonth = new Date(year, month, 0).getDate();
      if (day > maxDaysInMonth) {
        this.localCurrentDay = maxDaysInMonth;
      } else {
        this.localCurrentDay = day;
      }
    },
    validateMonth(value) {
      const month = parseInt(value, 10);
      if (month < 1 || month > 12) {
        this.localCurrentMonth = 12;
      }
    },
    validateYear(value) {
      const currentYear = new Date().getFullYear();
      if (value > currentYear) {
        this.localCurrentYear = currentYear;
      }
      if (currentYear - 2 > value) {
        this.localCurrentYear = currentYear - 1;
      }
    },
    validateIncidentTime() {
      const hours = parseInt(this.localCurrentHours, 10);
      const minutes = parseInt(this.localCurrentMinutes, 10);
      const day = parseInt(this.localCurrentDay, 10);
      const month = parseInt(this.localCurrentMonth, 10) - 1;
      const year = parseInt(this.localCurrentYear, 10);
      if (
        isNaN(hours) ||
        isNaN(minutes) ||
        isNaN(day) ||
        isNaN(month) ||
        isNaN(year)
      ) {
        this.isIncidentTimeInvalid = true;
      } else {
        const userDate = new Date(year, month, day, hours, minutes);
        const now = new Date();
        this.isIncidentTimeInvalid = userDate > now;
      }
      const routeId = this.$route.params.id;
      localStorage.setItem(
        `incidentTimeInvalid_${routeId}`,
        this.isIncidentTimeInvalid,
      );
      this.highlightTimeFields(this.isIncidentTimeInvalid);
    },
    highlightTimeFields(highlight) {
      if (this.$refs.timeFieldsContainer) {
        this.$refs.timeFieldsContainer.style.border = highlight
          ? "1px solid red"
          : "";
        this.$refs.timeFieldsContainer.style.backgroundColor = highlight
          ? "#ffe6e6"
          : "";
      }
    },
    deletePartsGroup(index) {
      this.$emit("deletePartsGroup", index);
    },
    addUsedParts() {
      this.$emit("addUsedParts");
    },
    startInterval() {
      if (!this.intervalId) {
        this.intervalId = setInterval(() => {
          this.localTimer++;
        }, 1000);
      }
    },
    stopInterval() {
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    },
    handleButtonClick(index, buttonTitle) {
      this.buttonTitle = buttonTitle;
      this.localTimer = 0;
      this.$emit("handleButtonClick", index, buttonTitle);
    },
    saveMaitanence() {
      this.emptyFields = [];
      this.highlightedFields = {};

      if (!this.localProblemDescription) {
        this.emptyFields.push("Описание проблемы");
        this.highlightedFields.problemDescription = true;
      }
      if (!this.localWorker) {
        this.emptyFields.push("Открыл наряд заказ");
        this.highlightedFields.worker = true;
      }
      if (!this.localShiftValue && this.localShiftValue !== 0) {
        this.emptyFields.push("Выбор смены");
        this.highlightedFields.shift = true;
      }
      if (!this.localCurrentHours && this.localCurrentHours !== 0) {
        this.emptyFields.push("Часы времени возникновения");
        this.highlightedFields.hours = true;
      }
      if (!this.localCurrentMinutes && this.localCurrentMinutes !== 0) {
        this.emptyFields.push("Минуты времени возникновения");
        this.highlightedFields.minutes = true;
      }
      if (!this.localCurrentDay) {
        this.emptyFields.push("День времени возникновения");
        this.highlightedFields.day = true;
      }
      if (!this.localCurrentMonth) {
        this.emptyFields.push("Месяц времени возникновения");
        this.highlightedFields.month = true;
      }
      if (!this.localCurrentYear) {
        this.emptyFields.push("Год времени возникновения");
        this.highlightedFields.year = true;
      }

      if (["end_repair", "start_line"].includes(this.statusShowFields)) {
        if (!this.localHumanQnt && this.localHumanQnt !== 0) {
          this.emptyFields.push("Количество человек");
          this.highlightedFields.humanQnt = true;
        }
        if (!this.localHumanHours && this.localHumanHours !== 0) {
          this.emptyFields.push("Трудозатраты (человеко-часы)");
          this.highlightedFields.humanHours = true;
        }
        if (!this.localRootCause) {
          this.emptyFields.push("Корневая причина");
          this.highlightedFields.rootCause = true;
        }
        if (!this.localShortTermActions) {
          this.emptyFields.push("Краткосрочные действия");
          this.highlightedFields.shortTermActions = true;
        }
        if (!this.localMalfunction) {
          this.emptyFields.push("Неисправность");
          this.highlightedFields.malfunction = true;
        }
      }

      if (
        ["end_repair", "start_line"].includes(this.statusShowFields) &&
        Array.isArray(this.localUsedParts)
      ) {
        this.localUsedParts.forEach((part, index) => {
          if (!part.sapNumber && part.sapNumber !== 0) {
            this.emptyFields.push("SAP номер");
            this.highlightedFields[`sapNumber_${index}`] = true;
          }
          if (!part.name) {
            this.emptyFields.push("Наименование");
            this.highlightedFields[`name_${index}`] = true;
          }
          if (!part.value && part.value !== 0) {
            this.emptyFields.push("Количество запчастей шт.");
            this.highlightedFields[`value_${index}`] = true;
          }
        });
      }

      if (this.statusShowFields === "start_line") {
        if (!this.localImpactOee && this.localImpactOee !== 0) {
          this.emptyFields.push("Влияние на OEE мин.");
          this.highlightedFields.impactOee = true;
        }
        if (!this.localEmergencyMarriage && this.localEmergencyMarriage !== 0) {
          this.emptyFields.push("Аварийный брак шт.");
          this.highlightedFields.emergencyMarriage = true;
        }
      }

      if (this.emptyFields.length > 0) {
        this.showEmptyFieldsDialog = true;
        return;
      }
      this.confirmEmptyFields();
    },
    confirmEmptyFields() {
      const hours = parseInt(this.localCurrentHours, 10);
      const minutes = parseInt(this.localCurrentMinutes, 10);
      const day = parseInt(this.localCurrentDay, 10);
      const month = parseInt(this.localCurrentMonth, 10) - 1;
      const year = parseInt(this.localCurrentYear, 10);
      const date = new Date(year, month, day, hours, minutes);

      this.$emit(
        "saveMaitanence",
        this.localProblemDescription,
        this.localRootCause,
        this.localShortTermActions,
        this.localWorker,
        this.localEquipment,
        date,
        this.localShiftValue,
        this.localModelGlass,
        this.localDowntimeValue,
        this.localMalfunction,
        this.localUsedParts,
        this.localHumanHours,
        this.localImpactOee,
        this.localEmergencyMarriage,
      );

      this.stopInterval();
      this.localTimer = 0;
      this.isLocalDialogVisible = false;
      this.showEmptyFieldsDialog = false;

      const routeId = this.$route.params.id;
      Object.keys(localStorage)
        .filter((key) => key.includes(`_${routeId}`))
        .forEach((key) => localStorage.removeItem(key));
      localStorage.removeItem("saveProblemId");

      this.resetFormFields();
    },
    getFromLocalStorage(key) {
      const routeId = this.$route.params.id;
      const fullKey = `${key}_${routeId}`;
      const item = localStorage.getItem(fullKey);
      return item ? JSON.parse(item) : null;
    },
    saveToLocalStorage(key, value) {
      const routeId = this.$route.params.id;
      const fullKey = `${key}_${routeId}`;
      if (value !== null && value !== undefined) {
        localStorage.setItem(fullKey, JSON.stringify(value));
      } else {
        localStorage.removeItem(fullKey);
      }
    },
    closeDialogRepair() {
      this.isShowDialogConfrim = true;
    },
    confrimClose() {
      this.isShowDialogConfrim = false;
      this.isLocalDialogVisible = false;
      this.stopInterval();
      this.resetFormFields();
      this.$emit("confrimClose");

      const routeId = this.$route.params.id;
      Object.keys(localStorage)
        .filter((key) => key.includes(`_${routeId}`))
        .forEach((key) => localStorage.removeItem(key));
    },
    resetFormFields() {
      const now = new Date();
      this.localImpactOee = "";
      this.localEmergencyMarriage = "";
      this.localHumanHours = null;
      this.localMalfunction = "";
      this.localDowntimeValue = "";
      this.localModelGlass = "";
      this.localRootCause = "";
      this.localShortTermActions = "";
      this.localProblemDescription = "";
      this.localWorker = "";
      this.localEquipment = "";
      this.localShiftValue = null;
      this.localHumanQnt = null;
      this.localUsedParts = [{ sapNumber: "", name: "", value: "" }];

      this.localCurrentHours = String(now.getHours()).padStart(2, "0");
      this.localCurrentMinutes = String(now.getMinutes()).padStart(2, "0");
      this.localCurrentDay = String(now.getDate()).padStart(2, "0");
      this.localCurrentMonth = String(now.getMonth() + 1).padStart(2, "0");
      this.localCurrentYear = now.getFullYear();

      this.localTimer = 0;
      this.isIncidentTimeInvalid = false;
      this.highlightTimeFields(false);
    },
    clearFieldHighlight(fieldKey) {
      this.$set(this.highlightedFields, fieldKey, false);
    },
  },
  computed: {
    ...mapState("stateDialogSettings", ["isMinimized"]),
    availableYears() {
      const currentYear = new Date().getFullYear();
      return [
        { year: currentYear, title: currentYear },
        { year: currentYear - 1, title: currentYear - 1 },
      ];
    },
    isFormValid() {
      const hours = parseInt(this.localCurrentHours, 10);
      const minutes = parseInt(this.localCurrentMinutes, 10);
      const day = parseInt(this.localCurrentDay, 10);
      const month = parseInt(this.localCurrentMonth, 10);
      const year = parseInt(this.localCurrentYear, 10);
      const timeFieldsFilled =
        !isNaN(hours) &&
        !isNaN(minutes) &&
        !isNaN(day) &&
        !isNaN(month) &&
        !isNaN(year);

      return (
        !!this.localWorker &&
        !!this.localProblemDescription &&
        !!this.localShiftValue &&
        timeFieldsFilled &&
        !this.isIncidentTimeInvalid &&
        this.statusShowFields === "start_line"
      );
    },
  },
};
</script>

<style scoped>
.custom-expansion-panel {
  border: 1px solid #ccc;
  border-radius: 4px;
  overflow: hidden;
}

.custom-expansion-header {
  background-color: #2d2d2d;
  color: white;
  padding: 12px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.custom-expansion-content {
  padding: 16px;
  background: white;
}

::v-deep .v-input__control .v-input__slot {
  transition: all 0.3s ease !important;
}

.has-error ::v-deep .v-input__control .v-input__slot {
  border: 1px solid red !important;
  background-color: #ffe6e6 !important;
  box-shadow: 0 0 0 2px rgba(255, 0, 0, 0.2) !important;
}

::v-deep .base-dialog {
  z-index: 9999;
}
</style>
