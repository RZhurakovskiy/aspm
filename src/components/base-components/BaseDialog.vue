<template>
  <transition name="fade">
    <div
      v-if="value"
      ref="dialog"
      class="base-dialog"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      :style="{ zIndex: dynamicZIndex }"
      @keydown.esc="close"
    >
      <div
        class="modal-content"
        :class="{
          'modal-content--minimal': minimalHeader,
          'modal-content--fullscreen': fullscreen,
        }"
        :style="
          fullscreen ? {} : { width: resolvedWidth, maxWidth: resolvedMaxWidth }
        "
      >
        <div
          v-if="!minimalHeader"
          class="modal-header d-flex align-center"
          :class="{ 'modal-header--compact': compactHeader }"
        >
          <div class="modal-title">
            <slot name="header"></slot>
          </div>
          <div
            class="modal-actions d-flex align-center"
            :class="{ 'has-actions': $slots.actions }"
          >
            <slot name="actions"></slot>
            <div class="close-section">
              <button
                type="button"
                class="close-button"
                :class="{ 'mg-btn andon-control': $andonMgc }"
                @click="close"
                aria-label="Закрыть"
              >
                ×
              </button>
              <span class="esc-hint">Esc</span>
            </div>
          </div>
        </div>

        <button
          v-else-if="!hideCloseButton"
          type="button"
          class="close-button close-button--floating"
          :class="{ 'mg-btn andon-control': $andonMgc }"
          @click="close"
          aria-label="Закрыть"
        >
          ×
        </button>

        <div
          v-if="$slots.default"
          class="modal-body"
          :class="{ 'modal-body--minimal': minimalHeader }"
        >
          <slot></slot>
        </div>
        <div v-if="$slots.footer" class="modal-footer">
          <slot name="footer"></slot>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { getNextOverlayZIndex } from "@/utils/overlayZIndex";

export default {
  name: "BaseDialog",

  data() {
    return {
      // Ниже статичного дефолта из CSS, пока диалог не открылся ни разу -
      // реальное значение выше всех остальных открытых оверлеев выставляется
      // при открытии (см. watch.value/mounted), т.к. эти оверлеи (в т.ч.
      // .shift-details-panel в WorkPlaceList.vue) могут открываться друг из
      // друга в любом порядке, и какой из них должен быть выше - зависит от
      // того, что открыли позже, а не от типа компонента.
      dynamicZIndex: null,
    };
  },

  props: {
    value: {
      type: Boolean,
      default: false,
    },
    width: {
      type: [String, Number],
      default: "95%",
    },
    maxWidth: {
      type: [String, Number],
      default: "1920px",
    },
    /**
     * Убирает тёмную плашку-заголовок, оставляя только плавающий крестик закрытия.
     */
    minimalHeader: {
      type: Boolean,
      default: false,
    },
    /**
     * Диалог занимает весь вьюпорт (100vw × 100vh, без скруглений и внешних отступов).
     */
    fullscreen: {
      type: Boolean,
      default: false,
    },
    /**
     * Работает только вместе с minimalHeader - убирает и плавающий крестик тоже.
     * Esc продолжает закрывать диалог в любом случае.
     */
    hideCloseButton: {
      type: Boolean,
      default: false,
    },
    /**
     * Уменьшает высоту и шрифт тёмной плашки-заголовка - для диалогов, где
     * заголовок не несёт много информации (например список/справочник).
     */
    compactHeader: {
      type: Boolean,
      default: false,
    },
  },

  computed: {
    resolvedWidth() {
      return typeof this.width === "number" ? `${this.width}px` : this.width;
    },
    resolvedMaxWidth() {
      return typeof this.maxWidth === "number"
        ? `${this.maxWidth}px`
        : this.maxWidth;
    },
  },

  watch: {
    value(newVal) {
      if (newVal) {
        this.dynamicZIndex = getNextOverlayZIndex();

        this.$nextTick(() => {
          if (this.$refs.dialog) {
            this.$refs.dialog.focus();
          }
        });
      }

      if (this.fullscreen) {
        this.toggleFullscreenScrollLock(newVal);
      }
    },
  },

  mounted() {
    if (this.value) {
      this.dynamicZIndex = getNextOverlayZIndex();

      this.$nextTick(() => {
        if (this.$refs.dialog) {
          this.$refs.dialog.focus();
        }
      });
      if (this.fullscreen) {
        this.toggleFullscreenScrollLock(true);
      }
    }
  },

  beforeDestroy() {
    if (this.fullscreen) {
      this.toggleFullscreenScrollLock(false);
    }
  },

  methods: {
    /**
     * Блокирует/снимает блокировку скролла на время открытого fullscreen-диалога.
     * Класс вешается и на <body>, и на <html> — глобальный `html { overflow-x:
     * auto }` (src/styles/global.css) не даёт браузеру пробросить overflow с
     * <body> на вьюпорт (правило CSS-проброса срабатывает только пока overflow
     * у <html> не задан явно), поэтому одного only-body было недостаточно, чтобы
     * убрать полосу прокрутки позади диалога.
     * @param {boolean} isOpen
     * @returns {void}
     */
    toggleFullscreenScrollLock(isOpen) {
      document.body.classList.toggle("base-dialog-fullscreen-open", isOpen);
      document.documentElement.classList.toggle(
        "base-dialog-fullscreen-open",
        isOpen,
      );
    },

    /**
     * @returns {void}
     */
    close() {
      this.$emit("input", false);
      this.$emit("closeDialog");
    },
  },
};
</script>

<style>
.base-dialog-fullscreen-open {
  overflow: hidden;
}
</style>

<style scoped>
.base-dialog {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  /* Фактический z-index выставляется инлайн-стилем через dynamicZIndex
     (см. <script>) - растёт с каждым новым открытым оверлеем, поэтому
     последний открытый диалог всегда оказывается сверху, независимо от
     порядка вложенности относительно .shift-details-panel и других BaseDialog.
     Значение ниже - просто safety-дефолт на случай, если стиль ещё не успел
     примениться. */
  z-index: 20000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.modal-content {
  position: relative;
  max-height: 90vh;
  overflow: visible;
  display: flex;
  flex-direction: column;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  background: #fff;
  outline: none;
}

.modal-content--minimal {
  border-radius: 8px;
  overflow: hidden;
}

.modal-content--fullscreen {
  width: 100vw;
  height: 100vh;
  max-width: 100vw;
  max-height: 100vh;
  border-radius: 0;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 16px;
  background-color: #2d2d2d;
  color: white;
  border-top-left-radius: 4px;
  border-top-right-radius: 4px;
}

.modal-header--compact {
  padding: 10px 14px;
}

.modal-header--compact .modal-title {
  font-size: 0.875rem;
  font-weight: 600;
}

.modal-header--compact .close-button {
  font-size: 18px;
  margin-bottom: 2px;
}

.modal-header--compact .esc-hint {
  font-size: 10px;
}

.modal-title {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.modal-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.close-section {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.close-button {
  background: none;
  border: none;
  color: white;
  font-size: 24px;
  cursor: pointer;
  line-height: 1;
  padding: 0;
  margin-bottom: 4px;
}

.close-button:hover {
  color: #ccc;
}

.esc-hint {
  font-size: 12px;
  color: #aaa;
}

.close-button--floating {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 20;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  margin-bottom: 0;
}

.close-button--floating:hover {
  background: rgba(0, 0, 0, 0.75);
  color: #fff;
}

.modal-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
}

/* Fullscreen-содержимое (сейчас — картинка кастомного лейаута в
   ControlPointAuditView.vue) всегда точно 100%×100% модалки — скроллить
   там нечего, а overflow-y: auto из обычного режима иногда рисует
   бесполезный скроллбар из-за субпиксельного округления. */
.modal-content--fullscreen .modal-body {
  overflow: hidden;
}

.modal-body--minimal {
  padding: 0;
}

/*
 * Раньше без display:flex/gap — кнопки в #footer (обычно 2+ штуки, напр. "Отменить" +
 * "Сохранить") рассчитывали на межэлементный пробел между тегами в шаблоне, но vue-loader
 * по умолчанию схлопывает whitespace-only текстовые узлы с переносом строки, так что кнопки
 * рендерились вплотную друг к другу без зазора. Добавлен flex + gap — не ломает футеры с
 * одной кнопкой, а многокнопочные теперь всегда с отступом и прижаты вправо.
 */
.modal-footer {
  padding: 16px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
</style>
