<template>
  <section class="work-batch-panel">
    <div class="work-batch-panel__blocks">
      <div class="work-batch-panel__block work-batch-panel__block--shift">
        <div class="work-batch-panel__label">Участок / смена</div>
        <div v-if="loading" class="work-batch-panel__value">Загрузка...</div>
        <template v-else-if="hasShift">
          <div class="work-batch-panel__value work-batch-panel__value--clamp">
            {{ areaTitle }} · смена {{ shiftData.shift }} · {{ formattedDate }}
          </div>
          <div class="work-batch-panel__value-wrap">
            <div
              class="work-batch-panel__sub work-batch-panel__sub--clamp"
              @click="toggleTooltip('master')"
            >
              Мастер: {{ shiftData.title_master }}
            </div>
            <div
              v-if="isTooltipOpen('master')"
              class="work-batch-panel__tooltip"
            >
              Мастер: {{ shiftData.title_master }}
            </div>
          </div>
        </template>
        <template v-else>
          <div
            v-if="areaTitle"
            class="work-batch-panel__value work-batch-panel__value--clamp"
          >
            {{ areaTitle }}
          </div>
          <div class="work-batch-panel__muted">Нет открытой смены</div>
        </template>
      </div>

      <div class="work-batch-panel__block work-batch-panel__block--action">
        <button
          type="button"
          class="pp-button pp-button--start"
          :disabled="loading"
          @click="$emit('open-production-output')"
        >
          НАРАБОТКА
        </button>
      </div>

      <div
        class="work-batch-panel__block work-batch-panel__block--downtime work-batch-panel__block--downtime-planned"
      >
        <div class="work-batch-panel__label">Плановые простои</div>
        <div
          v-if="downtimeLoading"
          class="work-batch-panel__value work-batch-panel__muted"
        >
          Загрузка...
        </div>
        <div
          v-else
          class="work-batch-panel__value work-batch-panel__value--planned"
        >
          {{ formattedPlannedDowntime }}
        </div>
      </div>

      <div
        class="work-batch-panel__block work-batch-panel__block--downtime work-batch-panel__block--downtime-unplanned"
      >
        <div class="work-batch-panel__label">Неплановые простои</div>
        <div
          v-if="downtimeLoading"
          class="work-batch-panel__value work-batch-panel__muted"
        >
          Загрузка...
        </div>
        <div
          v-else
          class="work-batch-panel__value work-batch-panel__value--unplanned"
        >
          {{ formattedUnplannedDowntime }}
        </div>
      </div>

      <!-- Скрыто по просьбе пользователя: функционал печати тары на backend ещё не
      доработан, кнопки вернутся, когда бэкендер закончит. -->
      <div
        v-if="false"
        class="work-batch-panel__block work-batch-panel__block--action"
      >
        <button
          type="button"
          class="pp-button pp-button--tare"
          :disabled="!hasInWorkModel"
          @click="$emit('print-standard-tare')"
        >
          СТАНДАРТНАЯ ТАРА
        </button>
      </div>

      <div
        v-if="false"
        class="work-batch-panel__block work-batch-panel__block--action"
      >
        <button
          type="button"
          class="pp-button pp-button--tare"
          :disabled="!hasInWorkModel"
          @click="$emit('print-non-standard-tare')"
        >
          НЕСТАНДАРТНАЯ ТАРА
        </button>
      </div>
    </div>
  </section>
</template>

<script>
import { formatDowntimeMinutes } from "@/general-functions/sumShiftDowntimeTotals";

/**
 * @fileoverview UI-компонент секции «Наработка» экрана `ProductionPanel`. «Глупый» компонент —
 * только пропсы и `$emit`, вся работа с Vuex — в `ProductionPanel.vue`.
 *
 * С пункта 26 плана сюда же перенесён баннер участка/смены/мастера, который раньше был
 * отдельной сплошной чёрной плашкой на всю ширину в `ProductionPanelHeader.vue` — по просьбе
 * пользователя объединён с информацией о наработке в один компактный ряд блоков (экран
 * открывается в том числе на небольших планшетах, вертикальное место дорого).
 *
 * Пункт 27 плана: блоки получили фиксированную ширину (`flex: 0 0 <px>`), чтобы не «сужаться»
 * при переходе из состояния загрузки («Загрузка...») к реальным данным. Длинные значения
 * (ФИО мастера) сначала переносятся на вторую строку (обычный перенос текста), а если не
 * помещаются и в две строки — обрезаются многоточием (`-webkit-line-clamp: 2`); по клику на
 * обрезанный текст показывается всплывающая подсказка с полным значением — на планшетах
 * наведения (`:hover`) ненадёжны, поэтому именно клик, а не hover.
 *
 * Блок «текущая/следующая модель + начать/завершить наработку + завершённые модели» убран
 * (по просьбе пользователя): для не-Bor локаций вместо него — одна кнопка «НАРАБОТКА»,
 * открывающая `DialogProductionOutput` (там же старт/пауза/завершение по каждой модели и ввод
 * количества). Bor эту правку не видит — там свой отдельный экран `OperatorWorkPlace.vue`.
 */
export default {
  /**
   * @vue-component WorkBatchPanel
   * @description Компактный ряд: участок/смена/мастер + кнопка открытия диалога наработки
   */
  name: "WorkBatchPanel",

  props: {
    /** @type {string} Название участка */
    areaTitle: {
      type: String,
      default: "",
    },
    /** @type {Object} Данные текущей смены (getShiftData) */
    shiftData: {
      type: Object,
      default: () => ({}),
    },
    /**
     * @type {boolean} Идёт ли загрузка/сохранение статуса наработки
     */
    loading: {
      type: Boolean,
      default: false,
    },
    /**
     * @type {number|null} Сумма плановых простоев смены из таблицы ShiftInterface, мин
     */
    plannedDowntime: {
      type: Number,
      default: null,
    },
    /**
     * @type {number|null} Сумма неплановых простоев смены из таблицы ShiftInterface, мин
     */
    unplannedDowntime: {
      type: Number,
      default: null,
    },
    /**
     * @type {boolean} Идёт ли загрузка итогов простоев из таблицы смены
     */
    downtimeLoading: {
      type: Boolean,
      default: false,
    },
    /** @type {boolean} Есть ли модель в наработке — кнопки печати бирок доступны только тогда */
    hasInWorkModel: {
      type: Boolean,
      default: false,
    },
  },

  data() {
    return {
      /**
       * @type {string|null} Ключ элемента, для которого сейчас открыт тултип с полным
       *   текстом (см. `toggleTooltip`) — открыт максимум один одновременно.
       */
      openTooltipKey: null,
    };
  },

  computed: {
    hasShift() {
      return this.shiftData && Object.keys(this.shiftData).length > 0;
    },

    formattedDate() {
      if (!this.shiftData?.date) return "";
      return new Date(this.shiftData.date).toLocaleDateString();
    },

    formattedPlannedDowntime() {
      return formatDowntimeMinutes(this.plannedDowntime);
    },

    formattedUnplannedDowntime() {
      return formatDowntimeMinutes(this.unplannedDowntime);
    },
  },

  methods: {
    /**
     * Открыть/закрыть тултип с полным текстом обрезанного значения по клику.
     * @param {string} key
     */
    toggleTooltip(key) {
      this.openTooltipKey = this.openTooltipKey === key ? null : key;
    },

    /**
     * @param {string} key
     * @returns {boolean}
     */
    isTooltipOpen(key) {
      return this.openTooltipKey === key;
    },
  },
};
</script>

<style scoped>
.work-batch-panel {
  display: flex;
  align-items: stretch;
  justify-content: flex-start;
  flex-wrap: wrap;
  gap: 24px;
  padding: 10px 14px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  margin-bottom: 12px;
  background: #ffffff;
}

.work-batch-panel__blocks {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  flex: 0 1 auto;
  min-width: 0;
}

/*
 * Блоки НЕ растягиваются на всё свободное место (было — `flex-grow: 1` — пункт 28, но на
 * планшетах при таком подходе строка непропорционально раздувалась, а кнопка обрезалась по
 * ширине — пункт 29). Вместо этого каждому блоку подобрана достаточная фиксированная ширина
 * под типичный контент (`flex-basis`), чтобы он не переносился на вторую строку и на Full
 * HD-экране — а `min-width` не даёт блоку сжаться уже своего базового размера: при нехватке
 * места блок целиком уходит на новую строку (`flex-wrap` на родителе), а не сжимается сам по
 * себе — поэтому переход из «Загрузка...» в реальные данные по-прежнему не меняет ширину блоков.
 */
.work-batch-panel__block {
  flex: 0 1 220px;
  min-width: 220px;
  box-sizing: border-box;
  padding: 0 16px;
  border-left: 1px solid #e8e8e8;
  font-size: 12px;
  text-align: left;
}

.work-batch-panel__block:first-child {
  border-left: none;
  padding-left: 0;
}

.work-batch-panel__block--shift {
  flex-basis: 320px;
  min-width: 320px;
}

/*
 * Кнопка «НАРАБОТКА» — по просьбе пользователя не компактная кнопка, а карточка, похожая на
 * остальные блоки ряда (кнопка внутри — на всю ширину и высоту блока), но без бесконечного
 * `flex-grow` — высота и ширина умеренные, чтобы не «раздувать» строку на узких экранах
 * (пункт 29 старого плана).
 */
.work-batch-panel__block--action {
  flex-basis: 220px;
  min-width: 220px;
  display: flex;
  align-items: stretch;
}

.work-batch-panel__block--downtime {
  flex-basis: 160px;
  min-width: 160px;
}

.work-batch-panel__value--planned {
  color: #6b8f5e;
  font-size: 16px;
}

.work-batch-panel__value--unplanned {
  color: #983221;
  font-size: 16px;
}

.work-batch-panel__block--action .pp-button {
  width: 100%;
  height: auto;
  min-height: 40px;
  font-size: 13px;
  padding: 8px 12px;
  white-space: normal;
  line-height: 1.2;
}

.work-batch-panel__label {
  font-weight: 700;
  color: #718896;
  text-transform: uppercase;
  font-size: 10px;
  margin-bottom: 2px;
}

.work-batch-panel__value {
  font-weight: 700;
  color: #2d2d2d;
}

.work-batch-panel__sub {
  color: #718896;
}

.work-batch-panel__muted {
  color: #718896;
}

.work-batch-panel__value-wrap {
  position: relative;
}

/*
 * Длинные названия моделей/ФИО мастера сперва переносятся на вторую строку, а если и это не
 * помогает - обрезаются многоточием. Полный текст - по клику, во всплывающей подсказке ниже.
 */
.work-batch-panel__value--clamp,
.work-batch-panel__sub--clamp {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  cursor: pointer;
}

.work-batch-panel__tooltip {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 5;
  margin-top: 4px;
  max-width: 260px;
  background: #2d2d2d;
  color: #ffffff;
  padding: 8px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}

/*
 * Кнопка «ЗАВЕРШЁННЫЕ МОДЕЛИ» — 5-й блок внутри того же `.work-batch-panel__blocks`, что и
 * остальные (участок/смена, модели, старт/завершение наработки), а не отдельный контейнер рядом
 * с ним — так оба ряда планшетной сетки (пункт 35) собираются из элементов одного flex/grid
 * контекста, без переноса разметки между разными родителями на разных экранах. `margin-left:
 * auto` по-прежнему прижимает её к правому краю на десктопе — то же самое поведение, что раньше
 * давал отдельный `.work-batch-panel__actions`.
 */
.work-batch-panel__block--secondary {
  margin-left: auto;
  border-left: none;
  padding-left: 24px;
  flex-basis: auto;
  min-width: 0;
  display: flex;
  align-items: stretch;
}

.work-batch-panel__block--secondary .pp-button {
  height: auto;
  min-height: 40px;
}

.pp-button {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 4px;
  font-weight: 700;
  font-size: 12px;
  color: #ffffff;
  cursor: pointer;
  white-space: nowrap;
}

.pp-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pp-button--start {
  background: #718896;
}

.pp-button--tare {
  background: #a3adde;
}

/*
 * На небольших планшетах горизонтальный ряд из фиксированных блоков (пункт 27-29 старого плана)
 * не помещается и переносится вразнобой — блок «Участок/смена» и кнопка «НАРАБОТКА» переносятся
 * каждый на свою строку неравномерно. Явная grid-сетка на 2 равные колонки держит их в одном
 * логическом ряду на любой ширине.
 */
@media (max-width: 1424px) {
  .work-batch-panel {
    align-items: stretch;
  }

  .work-batch-panel__blocks {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px 16px;
    width: 100%;
  }

  .work-batch-panel__block {
    flex-basis: auto;
    min-width: 0;
    width: auto;
    border-left: none;
    padding: 0;
  }
}
</style>
