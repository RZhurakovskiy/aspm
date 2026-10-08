<template>
  <BaseDialog :value="dialogVisible" @input="handleDialogInput" :width="960">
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

        <div
          v-for="confirmation in pendingConfirmations"
          :key="confirmation.id"
          class="confirmation-row"
        >
          <div class="confirmation-row__fields">
            <span class="confirmation-field">
              <v-icon size="18" class="confirmation-field__icon"
                >mdi-account</v-icon
              >
              <span class="confirmation-field__label">Инициатор:</span>
              {{ confirmation.initiator_fullname }}
              <span v-if="confirmation.initiator_role" class="grey--text">
                ({{ confirmation.initiator_role }})
              </span>
            </span>

            <span class="confirmation-divider"></span>

            <span class="confirmation-field">
              <v-icon size="18" class="confirmation-field__icon">
                mdi-monitor-dashboard
              </v-icon>
              <span class="confirmation-field__label">Целевой лейаут:</span>
              {{ confirmation.parent_layout_title }}
            </span>

            <span class="confirmation-divider"></span>

            <span class="confirmation-field">
              <v-icon size="18" class="confirmation-field__icon">
                mdi-map-marker-outline
              </v-icon>
              <span class="confirmation-field__label">Участок:</span>
              {{ confirmation.area_title }}
            </span>

            <span class="confirmation-divider"></span>

            <span class="confirmation-field">
              <v-icon size="18" class="confirmation-field__icon"
                >mdi-clock-outline</v-icon
              >
              <span class="confirmation-field__label">Дата и время:</span>
              {{ formatConfirmationDate(confirmation.created_at) }}
            </span>
          </div>

          <div v-if="canResolve" class="confirmation-row__actions">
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
        </div>

        <div
          v-if="!canResolve && pendingConfirmations.length > 0"
          class="text-center pt-2 grey--text"
        >
          Разместить или отклонить заявку может менеджер или администратор
        </div>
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
    /**
     * Можно ли решать заявки («Разместить»/«Не размещать») - только администратор и
     * менеджер. Остальные роли (например, «наблюдатель» на телевизорах) видят список
     * без кнопок. На бэке confirm/cancel тоже закрыты этими ролями.
     */
    canResolve: {
      type: Boolean,
      default: false,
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
/*
 * Одна заявка — одна строка: поля идут в ряд через вертикальные разделители, кнопки
 * прижаты к правому краю. По просьбе пользователя (было — карточка с полями в столбик).
 * На узких экранах ряд полей и кнопки переносятся (flex-wrap), сами поля внутри ряда не
 * переносятся по отдельности (white-space: nowrap на каждом), чтобы не рвать пару
 * "иконка + подпись + значение" посередине.
 */
.confirmation-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  padding: 14px 16px;
  border-left: 4px solid #718896;
  border-radius: 6px;
  background: #fafafa;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 12px;
  font-size: 0.875rem;
}

.confirmation-row__fields {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  min-width: 0;
}

.confirmation-field {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.confirmation-field__icon {
  color: #718896 !important;
}

.confirmation-field__label {
  font-weight: 600;
  margin-right: 2px;
}

.confirmation-divider {
  width: 1px;
  align-self: stretch;
  min-height: 18px;
  background: #d8d8d8;
}

.confirmation-row__actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  /* space-between на .confirmation-row прижимает этот блок вправо, только пока оба блока
     помещаются в одну строку - как только .confirmation-row__fields переносится и
     .confirmation-row__actions остаётся в строке один, space-between для одного элемента
     эквивалентен flex-start. margin-left: auto прижимает вправо в обоих случаях. */
  margin-left: auto;
}
</style>
