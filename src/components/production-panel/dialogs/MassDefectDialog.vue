<template>
  <BaseDialog :value="value" width="480px" @input="onInput">
    <template #header>
      <span>{{ dialogTitle }}</span>
    </template>

    <label class="mass-defect-dialog__field">
      <span>Выберите дефект:</span>
      <select v-model="localDefectId">
        <option :value="null">—</option>
        <option v-for="item in defectCatalog" :key="item.id" :value="item.id">
          {{ item.title }}
        </option>
      </select>
    </label>

    <label class="mass-defect-dialog__field">
      <span>Введите количество:</span>
      <input v-model.number="localQuantity" type="number" min="1" />
    </label>

    <template #footer>
      <button
        type="button"
        class="pp-button pp-button--secondary"
        @click="close"
      >
        ОТМЕНА
      </button>
      <button
        type="button"
        class="pp-button pp-button--primary"
        :disabled="!isValid"
        @click="save"
      >
        СОХРАНИТЬ
      </button>
    </template>
  </BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог массового дефекта (перенос `Dialog-mass-defect.vue`) для панели
 * «Брак»/«Доработка» (пункт 12 плана). Тип дефекта (scrap/nrft) фиксирован пропом
 * `defect-type` панели-владельца — переключателя внутри диалога, в отличие от старого кода,
 * нет. Выбор модели тоже убран — см. упрощение из пункта 11 (регистрация всегда идёт на
 * первую модель наработки, полноценный выбор модели вернётся вместе с пунктом 16). Построен
 * поверх общего `BaseDialog.vue`.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue";

const TITLES = {
  scrap: "Массовый дефект — Брак",
  nrft: "Массовый дефект — Доработка",
};

export default {
  /**
   * @vue-component MassDefectDialog
   * @description Выбор дефекта второго уровня + количество, для массовой фиксации
   */
  name: "MassDefectDialog",
  components: { BaseDialog },

  props: {
    /** @type {boolean} Открыт ли диалог (v-model) */
    value: { type: Boolean, default: false },
    /** @type {'scrap'|'nrft'} Тип дефекта — только для заголовка диалога */
    defectType: { type: String, default: "scrap" },
    /** @type {Array<Object>} Полный каталог дефектов участка (getDefectsCatalog) */
    defectCatalog: { type: Array, default: () => [] },
  },

  data() {
    return {
      /** @type {number|null} Выбранный дефект */
      localDefectId: null,
      /** @type {number|null} Количество */
      localQuantity: null,
    };
  },

  computed: {
    dialogTitle() {
      return TITLES[this.defectType] || "Массовый дефект";
    },

    isValid() {
      return (
        this.localDefectId != null &&
        this.localQuantity != null &&
        this.localQuantity > 0
      );
    },
  },

  watch: {
    value(isOpen) {
      if (isOpen) {
        this.localDefectId = null;
        this.localQuantity = null;
      }
    },
  },

  methods: {
    onInput(isOpen) {
      this.$emit("input", isOpen);
    },

    close() {
      this.$emit("input", false);
    },

    /**
     * @returns {void}
     * @emits save
     */
    save() {
      if (!this.isValid) return;
      this.$emit("save", {
        defectId: this.localDefectId,
        quantity: this.localQuantity,
      });
      this.$emit("input", false);
    },
  },
};
</script>

<style scoped>
.mass-defect-dialog__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 14px;
}

.mass-defect-dialog__field select,
.mass-defect-dialog__field input {
  padding: 8px;
  border: 1px solid #b0b0b0;
  border-radius: 4px;
  font-family: inherit;
  font-size: 13px;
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

.pp-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pp-button--secondary {
  background: #718896;
}

.pp-button--primary {
  background: #2d2d2d;
}
</style>
