<template>
  <BaseDialog :value="dialogVisible" @input="handleDialogInput" :width="600">
    <template #header>
      <div>Заявки на добавление контрольных точек</div>
    </template>

    <template #default>
      <div class="pa-4">
        <div
          v-if="pendingConfirmations.length === 0"
          class="text-center py-6 grey--text"
        >
          Нет заявок, ожидающих решения
        </div>

        <v-card
          v-for="confirmation in pendingConfirmations"
          :key="confirmation.id"
          class="confirmation-card mb-3"
          flat
        >
          <div class="confirmation-card__row">
            <v-icon size="18" class="confirmation-card__icon"
              >mdi-account</v-icon
            >
            <span>
              <span class="confirmation-card__label">Инициатор:</span>
              {{ confirmation.initiator_fullname }}
              <span v-if="confirmation.initiator_role" class="grey--text">
                ({{ confirmation.initiator_role }})
              </span>
            </span>
          </div>
          <div class="confirmation-card__row">
            <v-icon size="18" class="confirmation-card__icon">
              mdi-monitor-dashboard
            </v-icon>
            <span>
              <span class="confirmation-card__label">Целевой лейаут:</span>
              {{ confirmation.parent_layout_title }}
            </span>
          </div>
          <div class="confirmation-card__row">
            <v-icon size="18" class="confirmation-card__icon">
              mdi-map-marker-outline
            </v-icon>
            <span>
              <span class="confirmation-card__label">Участок:</span>
              {{ confirmation.area_title }}
            </span>
          </div>
          <div class="confirmation-card__row confirmation-card__row--last">
            <v-icon size="18" class="confirmation-card__icon"
              >mdi-clock-outline</v-icon
            >
            <span>
              <span class="confirmation-card__label">Дата и время:</span>
              {{ formatConfirmationDate(confirmation.created_at) }}
            </span>
          </div>

          <div class="d-flex justify-end mt-4">
            <v-btn
              class="white--text mr-2"
              :style="{ backgroundColor: buttonCanselBackground }"
              :loading="cancellingConfirmationId === confirmation.id"
              :disabled="cancellingConfirmationId !== null"
              small
              @click="handleCancel(confirmation)"
            >
              Не размещать
            </v-btn>
            <v-btn
              class="white--text"
              :style="{ backgroundColor: accentBackground }"
              :disabled="cancellingConfirmationId !== null"
              small
              @click="handlePlace(confirmation)"
            >
              Разместить
            </v-btn>
          </div>
        </v-card>
      </div>
    </template>
  </BaseDialog>
</template>

<script>
import { httpServer } from "@/api/httpClient";
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import { accentBackground, buttonCanselBackground } from "@/constans/colors.js";
import { formatDateTimeToMask } from "@/utils/dateTimeMask.js";

/**
 * @fileoverview Панель заявок на подтверждение добавления точки обычного лейаута на
 * кастомный лейаут - содержимое диалога, открываемого по клику на иконку-индикатор в
 * CustomChoosenLayout.vue. Список заявок (`pendingConfirmations`) - владелец родитель,
 * приходит по WebSocket.
 *
 * «Разместить» здесь НЕ сохраняет точку сама - координаты на кастомном лейауте нельзя
 * скопировать с обычного лейаута (разные изображения разного масштаба), их должен
 * выбрать человек кликом по картинке. Поэтому кнопка только закрывает панель и сообщает
 * родителю (`place`), какую заявку размещать - сам клик по картинке и REST-вызов confirm
 * уже в CustomChoosenLayout.vue.
 * «Отменить» действие мгновенное и координат не требует - выполняется прямо здесь.
 */
export default {
  name: "PendingControlPointConfirmationsPanel",
  components: {
    BaseDialog,
  },
  props: {
    /** v-model-подобная синхронизация видимости диалога с родителем. */
    dialogVisible: {
      type: Boolean,
      required: true,
    },
    /** Заявки со статусом pending - приходят по WS в родителе (CustomChoosenLayout.vue). */
    pendingConfirmations: {
      type: Array,
      default: () => [],
    },
  },
  data() {
    return {
      /** Id заявки, которая сейчас отменяется - блокирует повторное нажатие по ней же. */
      cancellingConfirmationId: null,
      accentBackground,
      buttonCanselBackground,
    };
  },
  methods: {
    /**
     * Пробрасывает событие закрытия/открытия диалога от BaseDialog (`input`) в
     * `update:dialogVisible`, ожидаемое родителем через `.sync`.
     * @param {boolean} value
     * @returns {void}
     */
    handleDialogInput(value) {
      this.$emit("update:dialogVisible", value);
    },

    /**
     * Форматирует дату инициации заявки для поля «Дата и время».
     * @param {string} createdAt - ISO-строка даты из БД (`created_at` заявки)
     * @returns {string} дата в формате ДД.ММ.ГГГГ, ЧЧ:мм:сс
     */
    formatConfirmationDate(createdAt) {
      return formatDateTimeToMask(createdAt);
    },

    /**
     * «Разместить» — закрывает панель и передаёт заявку родителю, чтобы тот включил
     * режим клика по картинке кастомного лейаута (сама точка тут не сохраняется).
     * @param {Object} confirmation
     * @returns {void}
     */
    handlePlace(confirmation) {
      this.$emit("place", confirmation);
      this.$emit("update:dialogVisible", false);
    },

    /**
     * «Отменить» - точка на кастомный лейаут не добавляется
     * (`POST /andon/controlPointConfirmations/cancel`). По успеху сообщает родителю
     * id заявки, чтобы убрать её из списка сразу.
     * @param {Object} confirmation
     * @returns {Promise<void>}
     */
    async handleCancel(confirmation) {
      this.cancellingConfirmationId = confirmation.id;
      try {
        await httpServer.post("/andon/controlPointConfirmations/cancel", {
          id: confirmation.id,
        });
        this.$emit("cancelled", confirmation.id);
        this.$toast.success("Добавление точки отменено");
      } catch (error) {
        this.$toast.error("Ошибка отмены точки");
      } finally {
        this.cancellingConfirmationId = null;
      }
    },
  },
};
</script>

<style scoped>
.confirmation-card {
  border-left: 4px solid #718896;
  border-radius: 6px;
  background: #fafafa;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 14px 16px;
}

.confirmation-card__row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 0.875rem;
  line-height: 1.4;
}

.confirmation-card__row--last {
  margin-bottom: 0;
}

.confirmation-card__icon {
  margin-top: 1px;
  color: #718896 !important;
}

.confirmation-card__label {
  font-weight: 600;
  margin-right: 2px;
}
</style>
