<template>
  <div class="production-panel-header">
    <!--
			Баннер участка/смены/мастера (и ранее — баннер «Открыта наработка модели: ...»,
			убранный пунктом 23 плана) здесь намеренно отсутствует. Пункт 26 плана: по просьбе
			пользователя весь чёрный баннер объединён с блоком «Наработка» в один компактный
			ряд — см. `WorkBatchPanel.vue` (`work-batch-panel__block--shift`). Раньше это была
			отдельная сплошная плашка на всю ширину экрана, что на небольших планшетах съедало
			лишнюю вертикальную высоту и выглядело как два несвязанных блока.

			Пункт 29 плана: назад/навигация/завершение смены раньше были в двух отдельных рядах
			(верхний — назад+завершить смену, нижний — 3 навигационные кнопки) — по просьбе
			пользователя объединены в один компактный ряд.
		-->
    <div class="production-panel-header__row">
      <GoBackButton />

      <router-link
        :to="masterReportLink"
        class="production-panel-header__nav-link"
      >
        ПЕРЕЙТИ В ОТЧЁТ МАСТЕРА
      </router-link>
      <router-link
        v-if="isBorLocation"
        :to="revisionNpLink"
        class="production-panel-header__nav-link"
      >
        ПЕРЕЙТИ ЖУРНАЛ НП.
      </router-link>
      <button
        type="button"
        class="production-panel-header__nav-link production-panel-header__nav-link--button"
        :class="{ 'mg-btn andon-control': $andonMgc }"
        @click="$emit('show-model-list')"
      >
        ИНФОРМАЦИЯ О НАРАБОТКЕ
      </button>

      <button
        type="button"
        class="pp-button pp-button--danger production-panel-header__logout"
        :class="{ 'mg-btn andon-control': $andonMgc }"
        @click="$emit('logout')"
      >
        ЗАВЕРШИТЬ СМЕНУ
      </button>
    </div>
  </div>
</template>

<script>
/**
 * @fileoverview Шапка экрана `ProductionPanel` — перенос функционала, разбросанного в старом
 * коде по `WorkpieceDetail.vue` (баннеры смены/наработки), `NavigationPanel.vue` +
 * `Defects-list-navbar.vue` (кнопки «Отчёт мастера» / «Журнал НП» / «Информация о наработке»)
 * и `ShiftExit.vue` (кнопка «Завершить смену» — на деле разлогин). Обнаружено пропущенным при
 * ручной регрессии (пункт 15 плана) — при первой сборке экрана (пункты 6-13) была перенесена
 * только рабочая часть (наработка/простои/дефекты), а навигационная шапка — нет.
 *
 * Баннер участка/смены/мастера, который раньше жил здесь, с пункта 26 плана перенесён в
 * `WorkBatchPanel.vue` (объединён с блоком наработки в один компактный ряд).
 */
import { BASE_LOCATION } from "@/config/appEnv";
import GoBackButton from "@/components/general-ui/GoBackButton.vue";
export default {
  components: {
    GoBackButton,
  },
  /**
   * @vue-component ProductionPanelHeader
   * @description Шапка: назад/завершить смену, навигация в отчёт мастера / журнал НП /
   *   список моделей. Баннер участка/смены и баннер наработки сюда сознательно не входят —
   *   объединены в `WorkBatchPanel` (см. пункты 23 и 26 плана)
   */
  name: "ProductionPanelHeader",

  props: {
    /** @type {string|number} ID участка (для ссылок навигации) */
    areaId: { type: [String, Number], required: true },
  },

  computed: {
    isBorLocation() {
      return BASE_LOCATION === "Bor";
    },

    masterReportLink() {
      return `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/${this.areaId}`;
    },

    revisionNpLink() {
      return `/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/${this.areaId}`;
    },
  },
};
</script>

<style scoped>
.production-panel-header {
  margin-bottom: 12px;
}

.production-panel-header__row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.production-panel-header__back {
  background: none;
  border: none;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  color: #2d2d2d;
  padding: 0;
  margin-right: 8px;
}

.production-panel-header__logout {
  margin-left: auto;
}

.production-panel-header__nav-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 0 14px;
  border-radius: 4px;
  /* Более мягкий сине-серый вместо грубого нейтрального серого (по просьбе пользователя). */
  background: #dde6ec;
  color: #2d2d2d;
  font-weight: 700;
  font-size: 12px;
  text-decoration: none;
  border: none;
  cursor: pointer;
}

.production-panel-header__nav-link--button {
  /* Тот же лавандовый акцент и белый текст, что у кнопки «МАССОВЫЙ ДЕФЕКТ» в секции
	   «Доработка» (ACCENT_COLORS.nrft в DefectRegistrationPanel.vue) — по просьбе пользователя. */
  background: #a3adde;
  color: #ffffff;
}

.pp-button {
  height: 36px;
  padding: 0 16px;
  border: none;
  border-radius: 4px;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
  color: #ffffff;
}

.pp-button--danger {
  background: #f44336;
}
</style>
