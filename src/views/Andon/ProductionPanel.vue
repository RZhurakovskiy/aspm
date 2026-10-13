<template>
  <div class="production-panel">
    <ProductionPanelHeader
      :area-id="areaId"
      @logout="logOut"
      @show-model-list="isModelListDialogOpen = true"
    />

    <ModelListDialog
      v-model="isModelListDialogOpen"
      :models="getAllModelListData"
    />

    <PrintLabelsDialog
      v-model="isPrintLabelsDialogOpen"
      :models="printLabelsModels"
    />

    <WorkBatchPanel
      :area-title="getAreaTitle"
      :shift-data="getShiftData"
      :loading="isLoadingWorkBatchStatus"
      :planned-downtime="getPlannedDowntime"
      :unplanned-downtime="getUnplannedDowntime"
      :downtime-loading="isLoadingShiftDowntimeTotals"
      :has-in-work-model="hasInWorkModel"
      @open-production-output="isProductionOutputDialogOpen = true"
      @print-standard-tare="openPrintLabels('standard')"
      @print-non-standard-tare="openPrintLabels('non_standard')"
    />

    <DialogProductionOutput
      v-model="isProductionOutputDialogOpen"
      @changed="onProductionOutputChanged"
    />

    <CompletedModelsDialog
      v-model="isCompletedModelsDialogOpen"
      :in-out-models="inOutModelData"
      @save-in-out="saveInOut"
    />

    <DowntimesPanel
      :downtimes="downtimesList"
      :current-time="currentTime"
      :loading="isLoadingDowntimesList"
      @card-click="onDowntimeCardClick"
    />

    <ShiftTimeline
      v-if="isShiftTimelineVisible"
      :shift-data="getShiftTimelineData"
      :model-production-data="getModelProductionData"
      :current-time="currentTime"
      :on-save-downtime-type="onSaveTimelineDowntimeType"
      @status-change="onTimelineStatusChange"
    />

    <AutoDowntimeDialog
      v-model="isAutoDowntimeDialogOpen"
      :downtime-start-time="autoDowntimeStartTime"
      :options="autoDowntimeOptions"
      :selected-key="autoDowntimeSelectedKey"
      @select-option="onAutoDowntimeSelect"
    />

    <DowntimeCommentDialog
      v-model="isDowntimeCommentDialogOpen"
      @save="onSaveDowntimeComment"
    />

    <DowntimeRepairDialog
      v-model="isDowntimeRepairDialogOpen"
      :status-show-fields="statusShowFields"
      :show-timer="isRepairDialogTimerVisible"
      :workers="workers"
      :equipments-list-struct="equipmentsListStruct"
      :storage-key="areaId"
      :initial-incident-time="repairDialogIncidentTime"
      :incident-time-disabled="repairDialogIncidentTimeDisabled"
      @duty-button-click="onDutyButtonClick"
      @save="onSaveRepairDialog"
      @cancel-repair="onCancelRepairDialog"
    />

    <div class="production-panel__cancel-last">
      <button
        type="button"
        class="pp-button pp-button--secondary"
        @click="onCancelLastDefect"
      >
        ОТМЕНИТЬ ПОСЛЕДНЕЕ
      </button>
      <span class="production-panel__cancel-last-hint">
        Отменяет последнее зафиксированное действие - общее для Брака и
        Доработки
      </span>
    </div>

    <DefectRegistrationPanel
      defect-type="scrap"
      :catalog-active="getDefectsCatalogActive"
      :catalog-not-active="getDefectsCatalogNotActive"
      :counts-by-id="defectCountsById"
      :total-count="getDefectsScrapCount"
      :loading="isLoadingDefects"
      @register-defect="(item) => onRegisterDefect('scrap', item)"
      @mass-defect="onMassDefect('scrap')"
    />

    <DefectRegistrationPanel
      defect-type="nrft"
      :catalog-active="getDefectsCatalogActive"
      :catalog-not-active="getDefectsCatalogNotActive"
      :counts-by-id="defectCountsById"
      :total-count="getDefectsNrftCount"
      :loading="isLoadingDefects"
      @register-defect="(item) => onRegisterDefect('nrft', item)"
      @mass-defect="onMassDefect('nrft')"
    />

    <MassDefectDialog
      v-model="isMassDefectDialogOpen"
      :defect-type="massDefectType"
      :defect-catalog="getDefectsCatalog"
      @save="onSaveMassDefect"
    />
  </div>
</template>

<script>
/**
 * @fileoverview
 * Главный компонент нового объединённого экрана «Наработка + Простои + Брак + Доработка»
 * (см. `UNIFIED_WORKPLACE_MIGRATION_PLAN.md` в корне репозитория).
 *
 * Тонкий view-оркестратор по паттерну `ShiftInterface.vue`: только `dispatch` экшенов и
 * проброс данных дочерним `ui-components`, без бизнес-логики и без Vuetify (только чистая
 * вёрстка + scoped CSS).
 *
 * @vue-component ProductionPanel
 * @ Vuex Modules (домен `production-panel`):
 * - getWorkBatchStatus — статус наработки участка (текущая/следующая модель) + счётчики
 *   зафиксированных дефектов (nrft/scrap)
 * - startWorkBatch / completeWorkBatch — старт/завершение наработки
 * - getDowntimesList / changeDowntimeStatus — список простоев участка и смена их статуса
 * - getDefectsCatalog — справочник типов дефектов участка
 * - registerDefect / registerMassDefect / cancelLastDefect — регистрация и отмена дефектов
 */

import { mapGetters } from "vuex";

import AutoDowntimeDialog from "@/components/production-panel/dialogs/AutoDowntimeDialog.vue";
import CompletedModelsDialog from "@/components/production-panel/dialogs/CompletedModelsDialog.vue";
import DowntimeCommentDialog from "@/components/production-panel/dialogs/DowntimeCommentDialog.vue";
import DowntimeRepairDialog from "@/components/production-panel/dialogs/DowntimeRepairDialog.vue";
import MassDefectDialog from "@/components/production-panel/dialogs/MassDefectDialog.vue";
import ModelListDialog from "@/components/production-panel/dialogs/ModelListDialog.vue";
import PrintLabelsDialog from "@/components/production-panel/dialogs/PrintLabelsDialog.vue";
import DialogProductionOutput from "@/components/operator-workplace/DialogProductionOutput.vue";
import DefectRegistrationPanel from "@/components/production-panel/ui-components/DefectRegistrationPanel.vue";
import DowntimesPanel from "@/components/production-panel/ui-components/DowntimesPanel.vue";
import ProductionPanelHeader from "@/components/production-panel/ui-components/ProductionPanelHeader.vue";
import ShiftTimeline from "@/components/production-panel/ui-components/ShiftTimeline.vue";
import WorkBatchPanel from "@/components/production-panel/ui-components/WorkBatchPanel.vue";

import { httpServer } from "@/api/httpClient";
import { isNonStandardTare } from "@/general-functions/tareLabelCount";

export default {
  components: {
    ProductionPanelHeader,
    WorkBatchPanel,
    CompletedModelsDialog,
    DowntimesPanel,
    ShiftTimeline,
    AutoDowntimeDialog,
    DowntimeCommentDialog,
    DowntimeRepairDialog,
    DefectRegistrationPanel,
    MassDefectDialog,
    ModelListDialog,
    PrintLabelsDialog,
    DialogProductionOutput,
  },
  /**
   * @vue-component ProductionPanel
   * @description Объединённый экран наработки, простоев и регистрации дефектов (Брак/Доработка)
   */
  name: "ProductionPanel",

  data() {
    return {
      /**
       * @type {boolean} Открыт ли диалог завершённых моделей (ввод qty in/out)
       */
      isCompletedModelsDialogOpen: false,

      /**
       * @type {Date} Текущее время — тикает раз в секунду для таймеров активных простоев
       */
      currentTime: new Date(),

      /**
       * @type {number|null} ID интервала тика `currentTime`
       */
      currentTimeIntervalId: null,

      /**
       * @type {number|null} ID интервала пинга присутствия оператора на экране (раз в 15
       *   сек, см. updateStatusActivityArea) — от него зависит цвет точки участка на лейауте
       */
      activityPingIntervalId: null,

      /**
       * @type {number|null} ID интервала звуковой индикации активного maintenance-простоя
       */
      soundIndicationIntervalId: null,

      /**
       * @type {number} Сколько секунд идёт звуковая индикация текущего простоя
       */
      soundIndicationElapsedSeconds: 0,

      /**
       * @type {number|null} ID интервала опроса таймлайна смены (раз в 30с)
       */
      shiftTimelineIntervalId: null,

      /**
       * @type {boolean} Открыт ли диалог выбора вида автоматического простоя
       */
      isAutoDowntimeDialogOpen: false,

      /**
       * @type {string|number|null} Ключ выбранного варианта в `AutoDowntimeDialog`
       */
      autoDowntimeSelectedKey: null,

      /**
       * @type {string|null} Ключ последнего авто-простоя, для которого уже показывали
       *   диалог — чтобы не переоткрывать на каждый повторный тик (аналог
       *   `lastAutoDowntimeDialogKeyShown` из старого `OperatorWorkPlace.vue`)
       */
      lastAutoDowntimeDialogKeyShown: null,

      /**
       * @type {string|null} Время начала последнего авто-простоя (для предзаполнения
       *   времени возникновения в `DowntimeRepairDialog`, аналог `lastAutoDowntimeStart`)
       */
      lastAutoDowntimeStart: null,

      /**
       * @type {boolean} Открыт ли диалог ремонта простоя (`DowntimeRepairDialog`)
       */
      isDowntimeRepairDialogOpen: false,

      /**
       * @type {boolean} Открыт ли простой диалог комментария (не-maintenance простои)
       */
      isDowntimeCommentDialogOpen: false,

      /**
       * @type {Object|null} Простой, по которому сейчас открыт диалог (ремонта или
       *   комментария) — общий контекст для обоих диалогов
       */
      currentDowntimeProblem: null,

      /**
       * @type {Date|string|null} Время возникновения для предзаполнения
       *   `DowntimeRepairDialog`
       */
      repairDialogIncidentTime: null,

      /**
       * @type {boolean} Заблокированы ли поля времени возникновения (сценарий
       *   авто-простоя — время уже известно с таймлайна, редактировать не даём)
       */
      repairDialogIncidentTimeDisabled: false,

      /**
       * @type {boolean} Открыт ли диалог массового дефекта
       */
      isMassDefectDialogOpen: false,

      /**
       * @type {'scrap'|'nrft'} Тип дефекта для открытого диалога массового дефекта —
       *   какая из двух панелей (Брак/Доработка) его открыла
       */
      massDefectType: "scrap",

      /**
       * @type {boolean} Открыт ли диалог «Информация о наработке» (список моделей)
       */
      isModelListDialogOpen: false,

      /**
       * @type {boolean} Открыт ли диалог печати бирок по модели в наработке
       */
      isPrintLabelsDialogOpen: false,

      /**
       * @type {'standard'|'non_standard'|null} Тип тары, по которому отфильтрован список
       *   моделей в открытом `PrintLabelsDialog` — какая из двух кнопок («Стандартная тара» /
       *   «Нестандартная тара» в `WorkBatchPanel`) его открыла
       */
      printLabelsTareType: null,

      /**
       * @type {boolean} Открыт ли диалог «НАРАБОТКА» (`DialogProductionOutput`) — старт/пауза/
       *   завершение по каждой модели + ввод произведённого количества. Заменяет собой блок
       *   «текущая/следующая модель + начать/завершить наработку + завершённые модели» в
       *   `WorkBatchPanel` (по просьбе пользователя, не касается Bor — там свой отдельный
       *   `OperatorWorkPlace.vue`).
       */
      isProductionOutputDialogOpen: false,
    };
  },

  computed: {
    /**
     * @returns {string|number} ID участка из параметров роута
     */
    areaId() {
      return this.$route.params.id;
    },

    ...mapGetters("getWorkBatchStatus", [
      "getIsLoading",
      "getInWorkModelData",
      "getInNextModelData",
      "getInOutModelData",
      "getShiftData",
      "getDefectsArray",
      "getDefectsNrftCount",
      "getDefectsScrapCount",
      "getAllModelListData",
    ]),

    /**
     * @returns {boolean} Идёт ли загрузка статуса наработки участка
     */
    isLoadingWorkBatchStatus() {
      return this.getIsLoading;
    },

    /**
     * @returns {Array<Object>} Модели, находящиеся в наработке
     */
    inWorkModelData() {
      return this.getInWorkModelData;
    },

    /**
     * @returns {boolean} Есть ли модель в наработке — кнопки печати бирок «Стандартная тара» /
     *   «Нестандартная тара» в `WorkBatchPanel`
     */
    hasInWorkModel() {
      return this.inWorkModelData.length > 0;
    },

    /**
     * Модели в наработке, отфильтрованные по типу тары — для `PrintLabelsDialog`, открытого
     * одной из двух кнопок в `WorkBatchPanel` (см. `openPrintLabels`/`printLabelsTareType`)
     * @returns {Array<Object>}
     */
    printLabelsModels() {
      if (!this.printLabelsTareType) return [];
      const wantNonStandard = this.printLabelsTareType === "non_standard";
      return this.inWorkModelData.filter(
        (model) => isNonStandardTare(model) === wantNonStandard,
      );
    },

    /**
     * @returns {Array<Object>} Запланированные следующие модели
     */
    inNextModelData() {
      return this.getInNextModelData;
    },

    /**
     * @returns {Array<Object>} Завершённые модели, ожидающие qty in/out
     */
    inOutModelData() {
      return this.getInOutModelData;
    },

    ...mapGetters("getDowntimesList", ["getDowntimesList"]),
    ...mapGetters("getDowntimesList", {
      isLoadingDowntimesList: "getIsLoading",
    }),

    /**
     * @returns {Array<Object>} Список простоев участка
     */
    downtimesList() {
      return this.getDowntimesList;
    },

    ...mapGetters("getDefectsCatalog", [
      "getDefectsCatalog",
      "getDefectsCatalogActive",
      "getDefectsCatalogNotActive",
    ]),
    ...mapGetters("getDefectsCatalog", {
      isLoadingDefectsCatalog: "getIsLoading",
    }),

    /**
     * @returns {boolean} Идёт ли загрузка каталога дефектов ИЛИ статуса наработки — обе
     *   панели (Брак/Доработка) зависят от обоих источников данных (найдено при регрессии,
     *   пункт 22 плана: раньше учитывалась только загрузка наработки, из-за чего «Нет данных»
     *   успевало мелькнуть, пока каталог ещё не пришёл)
     */
    isLoadingDefects() {
      return this.isLoadingWorkBatchStatus || this.isLoadingDefectsCatalog;
    },

    /**
     * Счётчики nrft/scrap по id дефекта — для карточек в `DefectRegistrationPanel`
     * (перенос данных из `getDefectsArray`/`model_work_2_fix_work_batch_status` в удобный
     * для доступа по ключу вид)
     * @returns {Object<number, {scrap: number, nrft: number}>}
     */
    defectCountsById() {
      const map = {};
      for (const row of this.getDefectsArray || []) {
        if (row?.id == null) continue;
        map[row.id] = { scrap: row.scrap ?? 0, nrft: row.nrft ?? 0 };
      }
      return map;
    },

    /**
     * Простой, для которого сейчас должна тикать звуковая индикация — определяется тем же
     * серверным флагом `show_timer`, что и старый `isShowTimer`/`filterMaitanenceStatus`
     * в `OperatorWorkPlace.vue`. Управление звуком через `watch` на это computed-значение
     * (ниже) — реактивно от актуальных данных с сервера, а не через отдельный локальный
     * флаг `playSoundDownTime`, который в старой реализации не всегда сбрасывался и приводил
     * к утечке интервала (см. пункт 10d плана).
     * @returns {Object|null}
     */
    activeMaintenanceDowntime() {
      return this.downtimesList.find((problem) => problem.show_timer) || null;
    },

    ...mapGetters("getProductionPanelAreaTitle", [
      "getAreaTitle",
      "getFlagAutoDowntime",
      "getStructureId",
    ]),
    ...mapGetters("getShiftDowntimeTotals", {
      getPlannedDowntime: "getPlannedDowntime",
      getUnplannedDowntime: "getUnplannedDowntime",
      isLoadingShiftDowntimeTotals: "getIsLoading",
    }),
    ...mapGetters("getShiftTimelineData", ["getShiftTimelineData"]),
    ...mapGetters("getModelProductionData", ["getModelProductionData"]),
    ...mapGetters("maintProblem", ["getStatusShowFields"]),
    ...mapGetters("getWorkersByPosition", ["getWorkers"]),
    ...mapGetters("getEquipmentsListStruct", ["getEquipmentsListStruct"]),

    /**
     * @returns {number|null} ID структуры участка (для справочника оборудования)
     */
    structureId() {
      return this.getStructureId;
    },

    /**
     * @returns {string} Текущая стадия ремонта — пробрасывается в `DowntimeRepairDialog`
     */
    statusShowFields() {
      return this.getStatusShowFields;
    },

    /**
     * @returns {Array<Object>} Справочник работников
     */
    workers() {
      return this.getWorkers;
    },

    /**
     * @returns {Array<Object>} Справочник оборудования участка
     */
    equipmentsListStruct() {
      return this.getEquipmentsListStruct;
    },

    /**
     * @returns {boolean} Показывать ли в `DowntimeRepairDialog` сводку «стадия + таймер» —
     *   тот же серверный флаг `show_timer`, что уже используется для звуковой индикации
     *   (пункт 10d)
     */
    isRepairDialogTimerVisible() {
      return this.activeMaintenanceDowntime != null;
    },

    /**
     * @returns {boolean} Показывать ли таймлайн смены — определяется тем же серверным
     *   флагом участка, что и в старом `OperatorWorkPlace.vue` (`flag_auto_downtime`),
     *   без привязки к конкретной локации на фронте — участков без этого флага в БД
     *   просто не будет там, где такой линии нет.
     */
    isShiftTimelineVisible() {
      return this.getFlagAutoDowntime != null;
    },

    /**
     * @returns {boolean} Есть ли модели в наработке или в плане — таймлайн/авто-простой
     *   имеет смысл показывать только когда смена реально идёт
     */
    hasWorkOrPlannedModels() {
      return this.inWorkModelData.length > 0 || this.inNextModelData.length > 0;
    },

    /**
     * Варианты для `AutoDowntimeDialog` — тот же каталог простоев участка, что и карточки
     * в `DowntimesPanel` (перенос старого `autoDowntimeOptions`), отсортированный по
     * времени начала (если оно вообще присутствует в записи).
     * @returns {Array<{key: string, title: string, raw: Object}>}
     */
    autoDowntimeOptions() {
      const toMs = (value) => {
        if (!value) return null;
        const ms = new Date(value).getTime();
        return Number.isFinite(ms) ? ms : null;
      };
      const getStartMs = (p) =>
        toMs(p?.time_start) ??
        toMs(p?.timeStart) ??
        toMs(p?.start_interval_time) ??
        toMs(p?.start_interval) ??
        null;

      return [...this.downtimesList]
        .sort((a, b) => {
          const aMs = getStartMs(a);
          const bMs = getStartMs(b);
          if (aMs == null && bMs == null) return 0;
          if (aMs == null) return 1;
          if (bMs == null) return -1;
          return bMs - aMs;
        })
        .map((p, idx) => ({
          key: String(p?.id ?? `idx-${idx}`),
          title: p?.title ?? `Простой #${idx + 1}`,
          raw: p,
        }));
    },

    /**
     * Последний авто-зафиксированный интервал без вида простоя (`time_end` = null,
     * `type_downtime` = null) — кандидат на диалог выбора вида простоя.
     * @returns {Object|null}
     */
    autoDowntimeLatestRow() {
      const rows = this.getShiftTimelineData || [];
      const candidates = rows.filter(
        (row) =>
          row.time_end == null &&
          row.end_interval_time == null &&
          (row.type_downtime == null || row.type_downtime === ""),
      );
      if (!candidates.length) return null;

      const toMs = (v) => {
        const ms = new Date(v).getTime();
        return Number.isFinite(ms) ? ms : null;
      };
      return candidates.reduce((best, cur) => {
        if (!best) return cur;
        const bestMs = toMs(best.time_start);
        const curMs = toMs(cur.time_start);
        if (bestMs == null && curMs == null) return best;
        if (bestMs == null) return cur;
        if (curMs == null) return best;
        return curMs > bestMs ? cur : best;
      }, null);
    },

    /**
     * @returns {string|null} Время начала простоя для шапки `AutoDowntimeDialog`
     */
    autoDowntimeStartTime() {
      return (
        this.autoDowntimeLatestRow?.start_interval_time ??
        this.autoDowntimeLatestRow?.time_start ??
        null
      );
    },

    /**
     * @returns {boolean} Пора ли (авто-)открыть диалог выбора вида простоя
     */
    shouldShowAutoDowntimeButton() {
      return (
        this.isShiftTimelineVisible &&
        this.hasWorkOrPlannedModels &&
        this.autoDowntimeLatestRow != null
      );
    },

    /**
     * @returns {string|null} Ключ конкретного авто-простоя — чтобы не переоткрывать
     *   диалог повторно для того же самого интервала
     */
    autoDowntimeDialogTriggerKey() {
      const row = this.autoDowntimeLatestRow;
      if (!row) return null;
      return String(
        row.id ?? row.start_interval_time ?? row.time_start ?? "unknown",
      );
    },
  },

  created() {
    this.$store.dispatch("getShiftDowntimeTotals/beginFetch");
  },

  mounted() {
    this.loadInitialData();
    this.currentTimeIntervalId = setInterval(() => {
      this.currentTime = new Date();
    }, 1000);

    this.pingActivityArea();
    this.activityPingIntervalId = setInterval(() => {
      this.pingActivityArea();
    }, 15000);
    // простой могут включить/выключить снаружи (Pi.one, автоматика BRL2, другой экран) -
    // без опроса кнопки обновятся только по F5
    this.downtimesPollIntervalId = setInterval(() => {
      this.$store
        .dispatch("getDowntimesList/fetchDowntimesList", {
          areaId: this.areaId,
          silent: true,
        })
        .catch(error => console.error("ProductionPanel: опрос простоев", error));
    }, 10000);
  },

  beforeDestroy() {
    clearInterval(this.currentTimeIntervalId);
    clearInterval(this.downtimesPollIntervalId);
    clearInterval(this.shiftTimelineIntervalId);
    clearInterval(this.activityPingIntervalId);
    this.stopDowntimeSoundIndication();
    this.$store.dispatch("getShiftDowntimeTotals/reset");
  },

  watch: {
    activeMaintenanceDowntime(problem, previousProblem) {
      const problemId = problem?.id ?? null;
      const previousProblemId = previousProblem?.id ?? null;
      if (problemId === previousProblemId) return;

      if (problem) {
        this.startDowntimeSoundIndication(problem);
      } else {
        this.stopDowntimeSoundIndication();
      }
    },

    /**
     * При смене участка (тот же экран, другой :id) сразу перезагружаем данные,
     * иначе Vuex продолжает держать цифры предыдущего РМ.
     */
    areaId(newId, oldId) {
      if (oldId == null || String(newId) === String(oldId)) {
        return;
      }
      this.loadInitialData();
    },

    /**
     * Как только смена стала известна (появился её id) и участок поддерживает
     * авто-простои — загружаем таймлайн и запускаем его периодический опрос
     * (перенос watcher'а `getShiftData` из старого `OperatorWorkPlace.vue`)
     */
    getShiftData(shiftData) {
      this.fetchShiftDowntimeTotals();
      if (shiftData?.id && this.getFlagAutoDowntime != null) {
        this.fetchShiftTimelineData();
        this.setupShiftTimelinePolling();
      }
    },

    /**
     * Автоматическое открытие диалога выбора вида простоя — перенос watcher'а
     * `shouldShowAutoDowntimeButton` из старого `OperatorWorkPlace.vue`. Не открываем
     * повторно для того же интервала (`lastAutoDowntimeDialogKeyShown`) и не открываем
     * поверх уже открытого диалога ремонта/авто-простоя.
     */
    shouldShowAutoDowntimeButton: {
      immediate: true,
      handler(shouldOpen) {
        if (!shouldOpen) return;
        if (this.isDowntimeRepairDialogOpen) return;
        if (this.isAutoDowntimeDialogOpen) return;

        const key = this.autoDowntimeDialogTriggerKey;
        if (!key) return;
        if (this.lastAutoDowntimeDialogKeyShown === key) return;

        this.lastAutoDowntimeDialogKeyShown = key;
        this.openAutoDowntimeDialog();
      },
    },
  },

  methods: {
    /**
     * Загружает исходные данные экрана: статус наработки, список простоев, каталог дефектов
     * @returns {Promise<void>}
     * @fires getWorkBatchStatus/fetchWorkBatchStatus
     * @fires getDowntimesList/fetchDowntimesList
     * @fires getDefectsCatalog/fetchDefectsCatalog
     */
    async loadInitialData() {
      const areaId = this.areaId;
      this.$store.dispatch("getShiftDowntimeTotals/beginFetch");
      try {
        await Promise.all([
          this.$store.dispatch("getWorkBatchStatus/fetchWorkBatchStatus", {
            areaId,
          }),
          this.$store.dispatch("getDowntimesList/fetchDowntimesList", {
            areaId,
          }),
          this.$store.dispatch("getDefectsCatalog/fetchDefectsCatalog", {
            areaId,
          }),
          this.$store.dispatch("getProductionPanelAreaTitle/fetchAreaTitle", {
            areaId,
          }),
        ]);
        await this.fetchShiftDowntimeTotals();
      } catch (error) {
        this.$store.dispatch("getShiftDowntimeTotals/reset");
        console.error(
          "ProductionPanel: ошибка загрузки исходных данных",
          error,
        );
        this.$toast.error("Ошибка загрузки данных участка");
      }
    },

    /**
     * Загружает итоги плановых/неплановых простоев текущей смены из той же
     * строки, что колонки отчёта мастера (`getShift2Area_shift`).
     * @returns {Promise<void>}
     * @fires getShiftDowntimeTotals/fetchShiftDowntimeTotals
     * @fires getShiftDowntimeTotals/reset
     */
    async fetchShiftDowntimeTotals() {
      const shiftId = this.getShiftData?.id;
      const areaId = this.areaId;
      if (!shiftId || areaId == null || areaId === "") {
        this.$store.dispatch("getShiftDowntimeTotals/reset");
        return;
      }
      try {
        await this.$store.dispatch(
          "getShiftDowntimeTotals/fetchShiftDowntimeTotals",
          {
            shiftId,
            areaId,
            shiftDate: this.getShiftData?.date,
            dayId:
              this.getShiftData?.id_day ??
              this.getShiftData?.day_id ??
              this.getShiftData?.idDay ??
              null,
          },
        );
      } catch (error) {
        console.error("ProductionPanel: fetchShiftDowntimeTotals", error);
      }
    },

    /**
     * Отмечает присутствие оператора на экране участка — вызывается сразу при открытии
     * экрана и затем раз в 15 сек, пока он открыт (см. mounted/beforeDestroy). Без этого
     * пинга точка участка на лейауте не «зажигается» активностью, оставаясь в прежнем
     * (обычно неактивном) цвете.
     * @returns {Promise<void>}
     * @fires updateStatusActivityArea/updateStatusActivityArea
     */
    async pingActivityArea() {
      try {
        await this.$store.dispatch(
          "updateStatusActivityArea/updateStatusActivityArea",
          { areaId: this.areaId },
        );
      } catch (error) {
        console.error("ProductionPanel: pingActivityArea", error);
      }
    },

    /**
     * Окно «НАРАБОТКА» начало/возобновило/завершило наработку: обновляем статус наработки, шапку
     * участка/смены и итоги простоев, чтобы не требовалась перезагрузка страницы. Каталог дефектов
     * и список простоев не трогаем - от смены наработки они не зависят.
     * @returns {Promise<void>}
     */
    async onProductionOutputChanged() {
      try {
        await Promise.all([
          this.refreshWorkBatchStatus(),
          this.$store.dispatch("getProductionPanelAreaTitle/fetchAreaTitle", {
            areaId: this.areaId,
          }),
        ]);
        await this.fetchShiftDowntimeTotals();
      } catch (error) {
        console.error("ProductionPanel: onProductionOutputChanged", error);
      }
    },

    /**
     * Обновляет статус наработки (модели/дефекты) после любого мутирующего действия
     * @returns {Promise<void>}
     * @fires getWorkBatchStatus/fetchWorkBatchStatus
     */
    async refreshWorkBatchStatus() {
      await this.$store.dispatch("getWorkBatchStatus/fetchWorkBatchStatus", {
        areaId: this.areaId,
      });
    },

    /**
     * Начинает наработку по запланированным моделям участка
     * @returns {Promise<void>}
     * @fires startWorkBatch/startWorkBatch
     */
    async startWorkBatch() {
      try {
        await this.$store.dispatch("startWorkBatch/startWorkBatch", {
          areaId: this.areaId,
          innext: this.inNextModelData,
        });
        this.$toast.success("Наработка начата");
      } catch (error) {
        this.$toast.error("Ошибка при начале наработки");
        console.error("ProductionPanel: startWorkBatch", error);
      } finally {
        await this.refreshWorkBatchStatus();
      }
    },

    /**
     * Завершает наработку по моделям, находящимся в работе
     * @returns {Promise<void>}
     * @fires completeWorkBatch/completeWorkBatch
     */
    async completeWorkBatch() {
      try {
        await this.$store.dispatch("completeWorkBatch/completeWorkBatch", {
          areaId: this.areaId,
          inwork: this.inWorkModelData,
        });
        this.$toast.success("Наработка завершена");
      } catch (error) {
        this.$toast.error("Ошибка при завершении наработки");
        console.error("ProductionPanel: completeWorkBatch", error);
      } finally {
        await this.refreshWorkBatchStatus();
      }
    },

    /**
     * Сохраняет количество на входе/выходе для завершённой модели
     * @param {{id: number, in_value: number, out_value: number}} payload
     * @returns {Promise<void>}
     * @fires completeWorkBatch/closeWorkBatchModelInOut
     */
    async saveInOut(payload) {
      try {
        await this.$store.dispatch(
          "completeWorkBatch/closeWorkBatchModelInOut",
          { areaId: this.areaId, ...payload },
        );
        this.$toast.success("Вход и выход успешно сохранены");
      } catch (error) {
        this.$toast.error("Ошибка сохранения входа и выхода");
        console.error("ProductionPanel: saveInOut", error);
      } finally {
        await this.refreshWorkBatchStatus();
      }
    },

    /**
     * Обработчик клика по карточке простоя — аналог `changeStatusButton` из старого
     * `OperatorWorkPlace.vue`. Перенос упрощён: точное старое условие блокировки
     * (`statusWorkBatch === 0 && ... && statusWorkBatchNextArticle !== 0`, завязанное на
     * скалярные флаги отдельного старого модуля, которые в новой архитектуре не
     * переносились) заменено на прямую и понятную проверку — нет активной наработки.
     * @param {{index: number, problem: Object}} payload
     * @returns {Promise<void>}
     */
    async onDowntimeCardClick({ problem }) {
      await this.toggleDowntime({ problem });
    },

    /**
     * @param {Object} problem
     * @returns {boolean} Требует ли этот простой полного workflow ремонта (иначе —
     *   простой диалог комментария)
     */
    isMaintenanceDowntime(problem) {
      return (
        problem?.maitanence_status === "true" ||
        problem?.maitanence_status === true
      );
    },

    /**
     * Переключает статус простоя по клику на карточку: выключение — без диалога, включение
     * — открывает диалог ремонта (maintenance-простои) или диалог комментария (остальные)
     *
     * Раньше включение простоя требовало начатой наработки (`inWorkModelData.length > 0`) —
     * по просьбе пользователя это ограничение снято для не-Bor локаций (этот экран Bor не
     * видит — там свой `OperatorWorkPlace.vue`): `changeDowntimeStatus` на backend принимает
     * только `{id, status, showTimer}`, к модели/наработке простой никак не привязан (в
     * отличие от дефектов — там `id_model_work` обязателен, см. `onRegisterDefect`), так что
     * убрать проверку можно чисто на фронте, без изменений на backend.
     * @param {{problem: Object}} payload
     * @returns {Promise<void>}
     */
    async toggleDowntime({ problem }) {
      const isCurrentlyOff = problem.point_active === "выключен";

      if (!isCurrentlyOff) {
        await this.setDowntimeStatus(problem, { turningOn: false });
        return;
      }

      const isMaintenance = this.isMaintenanceDowntime(problem);
      await this.setDowntimeStatus(problem, { turningOn: true, isMaintenance });

      if (isMaintenance) {
        await this.openDowntimeRepairDialog(problem, {
          incidentTime: new Date(),
          incidentTimeDisabled: false,
        });
      } else {
        this.currentDowntimeProblem = problem;
        this.isDowntimeCommentDialogOpen = true;
      }
    },

    /**
     * Меняет статус простоя на сервере и обновляет список простоев
     * @param {Object} problem
     * @param {{turningOn: boolean, isMaintenance?: boolean}} options
     * @returns {Promise<void>}
     * @fires changeDowntimeStatus/changeDowntimeStatus
     * @fires getDowntimesList/fetchDowntimesList
     */
    async setDowntimeStatus(problem, { turningOn, isMaintenance = false }) {
      try {
        await this.$store.dispatch(
          "changeDowntimeStatus/changeDowntimeStatus",
          {
            id: problem.id,
            status: turningOn ? "включен" : "выключен",
            showTimer: turningOn && isMaintenance,
          },
        );
      } catch (error) {
        this.$toast.error("Ошибка при смене статуса простоя");
        console.error("ProductionPanel: setDowntimeStatus", error);
      } finally {
        await this.$store.dispatch("getDowntimesList/fetchDowntimesList", {
          areaId: this.areaId,
        });
      }
    },

    /**
     * Открывает диалог ремонта: подгружает справочники (работники/оборудование, только
     * при первом открытии) и текущую стадию ремонта
     * @param {Object} problem
     * @param {{incidentTime: Date|string, incidentTimeDisabled: boolean}} options
     * @returns {Promise<void>}
     */
    async openDowntimeRepairDialog(
      problem,
      { incidentTime, incidentTimeDisabled },
    ) {
      this.currentDowntimeProblem = problem;
      this.repairDialogIncidentTime = incidentTime;
      this.repairDialogIncidentTimeDisabled = incidentTimeDisabled;
      this.isDowntimeRepairDialogOpen = true;

      try {
        const tasks = [
          this.$store.dispatch("maintProblem/fetchMaintProblemStatus", {
            areaId: this.areaId,
          }),
        ];
        if (this.workers.length === 0) {
          tasks.push(
            this.$store.dispatch("getWorkersByPosition/fetchWorkersByPosition"),
          );
        }
        if (
          this.structureId != null &&
          this.equipmentsListStruct.length === 0
        ) {
          tasks.push(
            this.$store.dispatch(
              "getEquipmentsListStruct/fetchEquipmentsListStruct",
              { structureId: this.structureId },
            ),
          );
        }
        await Promise.all(tasks);
      } catch (error) {
        console.error("ProductionPanel: openDowntimeRepairDialog", error);
      }
    },

    /**
     * Обрабатывает клик по кнопке дежурного в диалоге ремонта
     * @param {number} buttonIndex 0 — «Дежурный приступил», 1 — «Окончание ремонта»
     * @returns {Promise<void>}
     */
    async onDutyButtonClick(buttonIndex) {
      try {
        if (buttonIndex === 0) {
          await this.$store.dispatch("setTimeMainWait/setTimeMainWait", {
            areaId: this.areaId,
          });
        } else if (buttonIndex === 1) {
          await this.$store.dispatch("setTimeMainStart/setTimeMainStart", {
            areaId: this.areaId,
          });
        }
        await this.$store.dispatch("maintProblem/fetchMaintProblemStatus", {
          areaId: this.areaId,
        });
      } catch (error) {
        this.$toast.error("Ошибка при обновлении статуса ремонта");
        console.error("ProductionPanel: onDutyButtonClick", error);
      }
    },

    /**
     * Финальное сохранение формы ремонта — выключает простой и сбрасывает стадию
     * @param {Object} payload - см. `DowntimeRepairDialog` `@save`
     * @returns {Promise<void>}
     * @fires saveRootCauseAndMaintData/saveRootCauseAndMaintData
     */
    async onSaveRepairDialog(payload) {
      const problem = this.currentDowntimeProblem;
      try {
        await this.$store.dispatch(
          "saveRootCauseAndMaintData/saveRootCauseAndMaintData",
          {
            id: this.areaId,
            root_case: payload.rootCause,
            problem_description: payload.problemDescription,
            comment: payload.shortTermActions,
            worker: payload.worker,
            equip: payload.equipment,
            time: payload.time,
            shift: payload.shift,
            glass_model: payload.modelGlass,
            status_line_in_time_problem: payload.downtimeValue,
            malfunction: payload.malfunction,
            laborcosts: payload.humanHours,
            spare: payload.usedParts,
            impactOee: payload.impactOee,
            emergencyMarriage: payload.emergencyMarriage,
          },
        );
        this.$toast.success("Успешное сохранение");
        if (problem?.id != null) {
          await this.setDowntimeStatus(problem, { turningOn: false });
        }
      } catch (error) {
        this.$toast.error("Ошибка сохранения");
        console.error("ProductionPanel: onSaveRepairDialog", error);
      } finally {
        await this.$store.dispatch("maintProblem/resetMaintProblemStatus");
        this.currentDowntimeProblem = null;
      }
    },

    /**
     * Отмена диалога ремонта (после подтверждения внутри диалога): отменяет заявку на
     * ремонт и выключает сам простой - бэковый cancel_maint_problem_andon только ставит
     * заявке статус «Отменен», точку простоя он не выключает.
     * @returns {Promise<void>}
     * @fires cancelMaintProblem/cancelMaintProblem
     */
    async onCancelRepairDialog() {
      const problem = this.currentDowntimeProblem;
      try {
        if (problem?.id != null) {
          await this.$store.dispatch("cancelMaintProblem/cancelMaintProblem", {
            id: problem.id,
          });
        }
      } catch (error) {
        console.error("ProductionPanel: onCancelRepairDialog", error);
      } finally {
        if (problem?.id != null) {
          // сама обновит список простоев
          await this.setDowntimeStatus(problem, { turningOn: false });
        } else {
          await this.$store.dispatch("getDowntimesList/fetchDowntimesList", {
            areaId: this.areaId,
          });
        }
        await this.$store.dispatch("maintProblem/resetMaintProblemStatus");
        this.currentDowntimeProblem = null;
      }
    },

    /**
     * Сохраняет комментарий для не-maintenance простоя
     * @param {string} comment
     * @returns {Promise<void>}
     * @fires addCommentDowntime/addCommentDowntime
     */
    async onSaveDowntimeComment(comment) {
      const problem = this.currentDowntimeProblem;
      if (!problem?.id) return;
      try {
        await this.$store.dispatch("addCommentDowntime/addCommentDowntime", {
          problem_id: problem.id,
          title: comment,
        });
        this.$toast.success("Комментарий сохранён");
      } catch (error) {
        this.$toast.error("Ошибка сохранения комментария");
        console.error("ProductionPanel: onSaveDowntimeComment", error);
      } finally {
        this.currentDowntimeProblem = null;
      }
    },

    /**
     * Загружает таймлайн смены (интервалы простоя + наработка моделей). Пропускает
     * загрузку, если участок не поддерживает авто-простои или ещё нет данных смены —
     * перенос `fetchShiftTimelineData` из старого `OperatorWorkPlace.vue`.
     * @returns {Promise<void>}
     * @fires getShiftTimelineData/fetchShiftTimelineData
     * @fires getModelProductionData/fetchModelProductionData
     */
    async fetchShiftTimelineData() {
      if (this.getFlagAutoDowntime == null) return;
      const idShift = this.getShiftData?.id;
      if (!idShift) return;

      try {
        await Promise.all([
          this.$store.dispatch("getShiftTimelineData/fetchShiftTimelineData", {
            idShift,
          }),
          this.$store.dispatch(
            "getModelProductionData/fetchModelProductionData",
            { areaId: this.areaId },
          ),
        ]);
      } catch (error) {
        console.error("ProductionPanel: fetchShiftTimelineData", error);
      }
    },

    /**
     * Запускает периодический опрос таймлайна смены (раз в 30с)
     * @returns {void}
     */
    setupShiftTimelinePolling() {
      clearInterval(this.shiftTimelineIntervalId);
      this.shiftTimelineIntervalId = null;
      if (this.getFlagAutoDowntime == null) return;
      this.shiftTimelineIntervalId = setInterval(() => {
        this.fetchShiftTimelineData();
      }, 30000);
    },

    /**
     * Открывает диалог выбора вида автоматического простоя (обновляет каталог простоев
     * участка перед показом — перенос `openAutoDowntimeDialog`)
     * @returns {Promise<void>}
     */
    async openAutoDowntimeDialog() {
      if (this.isDowntimeRepairDialogOpen) return;
      await this.$store.dispatch("getDowntimesList/fetchDowntimesList", {
        areaId: this.areaId,
      });
      this.isAutoDowntimeDialogOpen = true;
      this.autoDowntimeSelectedKey = null;
    },

    /**
     * Обработчик выбора вида простоя в `AutoDowntimeDialog`
     * @param {{key: string, title: string, raw: Object}} option
     * @returns {Promise<void>}
     * @fires saveAutoDowntime/saveAutoDowntime
     */
    async onAutoDowntimeSelect(option) {
      const latestRow = this.autoDowntimeLatestRow;
      if (!latestRow?.id) {
        this.$toast.error(
          "Нет активного простоя без вида (time_end = null, type = null).",
        );
        return;
      }
      this.lastAutoDowntimeStart =
        latestRow.time_start ?? latestRow.start_interval_time ?? null;

      try {
        await this.$store.dispatch("saveAutoDowntime/saveAutoDowntime", {
          id_downtime: latestRow.id,
          id_dt: option.raw.id,
        });
        this.$toast.success("Простой успешно выбран");
        this.autoDowntimeSelectedKey = option.key;
        await this.fetchShiftTimelineData();

        if (this.isMaintenanceDowntime(option.raw)) {
          const matchingProblem =
            this.downtimesList.find((p) => p.id === option.raw.id) ||
            option.raw;
          await this.setDowntimeStatus(matchingProblem, {
            turningOn: true,
            isMaintenance: true,
          });
          await this.openDowntimeRepairDialog(matchingProblem, {
            incidentTime: this.lastAutoDowntimeStart || new Date(),
            incidentTimeDisabled: true,
          });
        }
        this.isAutoDowntimeDialogOpen = false;
      } catch (error) {
        this.$toast.error(
          error?.response?.data?.message || "Ошибка выбора простоя",
        );
        console.error("ProductionPanel: onAutoDowntimeSelect", error);
      }
    },

    /**
     * Сохраняет вид простоя для интервала, отредактированного прямо в `ShiftTimeline`
     * (клик по сегменту простоя)
     * @param {{segment: Object, type_downtime: string|null}} payload
     * @returns {Promise<void>}
     * @fires saveAutoDtWorkPlace/saveAutoDtWorkPlace
     */
    async onSaveTimelineDowntimeType({ segment, type_downtime }) {
      const idShift = this.getShiftData?.id;
      if (!idShift) {
        this.$toast.warning(
          "Нет данных смены (id_shift). Загрузите данные смены.",
        );
        return;
      }
      if (!segment?.start || !segment?.end) {
        this.$toast.error("Не удалось определить интервал простоя");
        return;
      }

      const startIso = segment.start.toISOString();
      const endIso = segment.end.toISOString();
      const rows = this.getShiftTimelineData || [];

      const isTargetInterval = (row) => {
        if (segment.id != null && row.id === segment.id) return true;
        const rowStart = row.time_start || row.start_interval_time;
        const rowEnd = row.time_end || row.end_interval_time;
        return rowStart === startIso && rowEnd === endIso;
      };

      const dt = rows.map((row) => ({
        id: row.id ?? null,
        id_model_work: row.id_model_work ?? null,
        time_start: row.time_start ?? null,
        time_end: row.time_end ?? null,
        timer_id_currents: row.timer_id_currents ?? null,
        type_downtime: isTargetInterval(row)
          ? type_downtime
          : row.type_downtime,
        time_downtime: row.diff ?? null,
        description: row.description ?? null,
        root_cause: row.root_cause ?? null,
        measures_taken: row.measures_taken ?? null,
        area: row.area ?? null,
        losses: row.losses ?? null,
      }));

      try {
        await this.$store.dispatch("saveAutoDtWorkPlace/saveAutoDtWorkPlace", {
          dt,
          id_shift: idShift,
        });
        this.$toast.success("Вид простоя сохранён");
        await this.fetchShiftTimelineData();
        await this.$store.dispatch("getDowntimesList/fetchDowntimesList", {
          areaId: this.areaId,
        });
      } catch (error) {
        this.$toast.error(
          error?.response?.data?.message ||
            error?.message ||
            "Не удалось сохранить вид простоя",
        );
        console.error("ProductionPanel: onSaveTimelineDowntimeType", error);
        throw error;
      }
    },

    /**
     * Обновляет список простоев при смене статуса линии на таймлайне (событие
     * `status-change` из `ShiftTimeline`)
     * @returns {void}
     * @fires getDowntimesList/fetchDowntimesList
     */
    onTimelineStatusChange() {
      this.$store.dispatch("getDowntimesList/fetchDowntimesList", {
        areaId: this.areaId,
      });
    },

    /**
     * Запускает звуковую индикацию активного maintenance-простоя: писк через
     * `problem.kd_melodu` минут после начала, затем каждые 3 секунды. Перед стартом всегда
     * гасит предыдущий интервал — в старом `startSoundDownTimeIndication` это не делалось,
     * из-за чего повторное включение до завершения формы ремонта плодило висящие интервалы
     * (см. пункт 10d плана).
     * @param {Object} problem
     * @returns {void}
     */
    startDowntimeSoundIndication(problem) {
      this.stopDowntimeSoundIndication();

      const initialDelaySeconds = Number(problem?.kd_melodu) * 60;
      const repeatIntervalSeconds = 3;
      this.soundIndicationElapsedSeconds = 0;

      this.soundIndicationIntervalId = setInterval(() => {
        this.soundIndicationElapsedSeconds += 1;
        const elapsed = this.soundIndicationElapsedSeconds;
        const isFirstBeep = elapsed === initialDelaySeconds;
        const isRepeatBeep =
          elapsed > initialDelaySeconds &&
          (elapsed - initialDelaySeconds) % repeatIntervalSeconds === 0;
        if (isFirstBeep || isRepeatBeep) {
          this.playDowntimeSound();
        }
      }, 1000);
    },

    /**
     * Останавливает звуковую индикацию простоя (если она идёт)
     * @returns {void}
     */
    stopDowntimeSoundIndication() {
      if (this.soundIndicationIntervalId) {
        clearInterval(this.soundIndicationIntervalId);
        this.soundIndicationIntervalId = null;
      }
      this.soundIndicationElapsedSeconds = 0;
    },

    /**
     * Проигрывает звук индикации простоя
     * @returns {void}
     */
    playDowntimeSound() {
      const audio = new Audio(
        require("../../../public/sound-project/pisk1.mp3"),
      );
      audio.play();
    },

    /**
     * `POST .../scrap_nrft_*` на бэкенде кладёт `id_model` в `id_model_work` (таблица
     * записей дефекта по наработке) — это `model_work_id` строки, а не справочный
     * `data_model.id` (перенос из старого `DefectsList.vue`)
     * @param {Object} row
     * @returns {number|string|undefined}
     */
    idModelWorkForScrapPayload(row) {
      if (!row || typeof row !== "object") return undefined;
      const mw = row.model_work_id;
      if (mw != null && String(mw).trim() !== "") return mw;
      const dmId = row.data_model?.id;
      if (dmId != null && String(dmId).trim() !== "") return dmId;
      return undefined;
    },

    /**
     * Регистрирует один дефект (клик по карточке в панели «Брак»/«Доработка»).
     *
     * **Известное упрощение** (см. пункт 11 плана): всегда фиксирует на первую модель из
     * `inWorkModelData`. Старый `DefectsList.vue` для нескольких одновременных моделей
     * показывал диалог выбора модели/участка (`Dialog-fix-defect.vue`, включая выбор
     * «этот участок / предыдущий участок») — пока не переносил: секция «Наработка» в этой
     * версии экрана сама ещё не поддерживает по-настоящему параллельные модели
     * (переделывается в пункте 16), делать полноценный выбор модели раньше этого
     * нецелесообразно.
     * @param {'scrap'|'nrft'} type
     * @param {Object} item - Элемент каталога дефектов
     * @returns {Promise<void>}
     * @fires registerDefect/registerDefect
     */
    async onRegisterDefect(type, item) {
      const currentModel = this.inWorkModelData[0];

      const idModel = this.idModelWorkForScrapPayload(currentModel);
      if (idModel == null) {
        this.$toast.error(
          "Не удалось определить открытую наработку для фиксации",
        );
        return;
      }
      try {
        await this.$store.dispatch("registerDefect/registerDefect", {
          id_model: idModel,
          id_area: this.areaId,
          type_defect: type,
          id_defect: item.id,
          type_area: "current",
        });
        this.$toast.success("Дефект зафиксирован");
      } catch (error) {
        this.$toast.error(
          error?.response?.data?.message || "Ошибка при фиксации дефекта",
        );
        console.error("ProductionPanel: onRegisterDefect", error);
      } finally {
        await this.refreshWorkBatchStatus();
      }
    },

    /**
     * Отменяет последнее зафиксированное действие по модели в наработке — общий экшен для
     * обеих панелей (см. пункт 5 плана: backend не различает scrap/nrft)
     * @returns {Promise<void>}
     * @fires cancelLastDefect/cancelLastDefect
     */
    async onCancelLastDefect() {
      if (this.inWorkModelData.length === 0) {
        this.$toast.error("Нет наработки для отмены");
        return;
      }
      try {
        const data = await this.$store.dispatch(
          "cancelLastDefect/cancelLastDefect",
          { currentModel: this.inWorkModelData },
        );
        if (data?.message === "Успешно") {
          this.$toast.success("Успешно");
        } else {
          this.$toast.warning(data?.message || "Последнее действие не найдено");
        }
      } catch (error) {
        this.$toast.error("Ошибка при отмене дефекта");
        console.error("ProductionPanel: onCancelLastDefect", error);
      } finally {
        await this.refreshWorkBatchStatus();
      }
    },

    /**
     * Разлогин (кнопка «ЗАВЕРШИТЬ СМЕНУ» в шапке — по факту разлогин, а не завершение
     * смены; перенос точь-в-точь из старого `DefectsList.vue`/`OperatorWorkPlace.vue`,
     * найдено пропущенным при регрессии, пункт 15)
     * @returns {void}
     */
    logOut() {
      httpServer
        .post("/auth/logout")
        .then(() => {
          this.$router.push("/");
        })
        .catch((error) => {
          console.error("ProductionPanel: logOut", error);
        });
    },

    /**
     * Открывает диалог печати бирок, отфильтрованный по типу тары — обработчик кнопок
     * «Стандартная тара» / «Нестандартная тара» в `WorkBatchPanel`
     * @param {'standard'|'non_standard'} tareType
     * @returns {void}
     */
    openPrintLabels(tareType) {
      this.printLabelsTareType = tareType;
      this.isPrintLabelsDialogOpen = true;
    },

    /**
     * Обработчик «МАССОВЫЙ ДЕФЕКТ» — открывает диалог с зафиксированным типом дефекта
     * @param {'scrap'|'nrft'} type
     * @returns {void}
     */
    onMassDefect(type) {
      this.massDefectType = type;
      this.isMassDefectDialogOpen = true;
    },

    /**
     * Сохраняет массовый дефект — та же оговорка про модель, что и в `onRegisterDefect`
     * (пункт 11): всегда на первую модель из `inWorkModelData`
     * @param {{defectId: number, quantity: number}} payload
     * @returns {Promise<void>}
     * @fires registerMassDefect/registerMassDefect
     */
    async onSaveMassDefect({ defectId, quantity }) {
      const currentModel = this.inWorkModelData[0];
      if (!currentModel) {
        this.$toast.error("Для фиксации дефекта начните наработку");
        return;
      }
      const idModel = this.idModelWorkForScrapPayload(currentModel);
      if (idModel == null) {
        this.$toast.error(
          "Не удалось определить id наработки (model_work_id) для массового дефекта",
        );
        return;
      }
      try {
        await this.$store.dispatch("registerMassDefect/registerMassDefect", {
          id_model: idModel,
          id_area: this.areaId,
          quant: quantity,
          type_defect: this.massDefectType,
          id_defect: defectId,
          type_area: "current",
        });
        this.$toast.success("Массовый дефект зафиксирован");
      } catch (error) {
        this.$toast.error(
          error?.response?.data?.message ||
            "Ошибка при фиксации массового дефекта",
        );
        console.error("ProductionPanel: onSaveMassDefect", error);
      } finally {
        await this.refreshWorkBatchStatus();
      }
    },
  },
};
</script>

<style scoped>
.production-panel {
  font-family: inherit;
  color: #2d2d2d;
}

.production-panel__cancel-last {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.production-panel__cancel-last-hint {
  font-size: 12px;
  color: #718896;
}

.pp-button {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 4px;
  font-weight: 700;
  font-size: 12px;
  color: #2d2d2d;
  cursor: pointer;
}

.pp-button--secondary {
  /* Более мягкий сине-серый вместо грубого нейтрального серого (по просьбе пользователя) —
     тот же тон, что и у навигационных кнопок в ProductionPanelHeader.vue. */
  background: #dde6ec;
}
</style>
