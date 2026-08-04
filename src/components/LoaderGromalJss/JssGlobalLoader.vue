<template>
  <div class="jss-global-loader">
    <div class="jss-global-loader__backdrop"></div>

    <div class="jss-global-loader__panel">
      <div class="jss-global-loader__glow jss-global-loader__glow--one"></div>
      <div class="jss-global-loader__glow jss-global-loader__glow--two"></div>

      <div class="jss-global-loader__content">
        <div
          class="jss-global-loader__logo-stage"
          :class="{
            'is-dark': logoTheme === 'dark',
            'is-light': logoTheme === 'light',
            'is-animated': shouldAnimateLogo,
            [`phase-${effectiveAnimationPhase}`]: Boolean(
              effectiveAnimationPhase,
            ),
          }"
        >
          <component :is="logoComponent" class="jss-global-loader__logo" />
        </div>

        <div class="jss-global-loader__text-block">
          <div class="jss-global-loader__title">
            {{ title || "Загрузка..." }}
          </div>
          <div v-if="subtitle" class="jss-global-loader__subtitle">
            {{ subtitle }}
          </div>
        </div>

        <div class="jss-global-loader__progress-area">
          <div class="jss-global-loader__progress-track">
            <div
              class="jss-global-loader__progress-fill"
              :style="{ width: normalizedProgress + '%' }"
            ></div>
          </div>
          <div class="jss-global-loader__progress-meta">
            <span class="jss-global-loader__progress-value">
              {{ normalizedProgress }}%
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import PcSimpleDefectsBlack from "@/components/LoaderGromalJss/PC-simple-defects-black.vue";
import PcSimpleDefectsWhite from "@/components/LoaderGromalJss/PC-simple-defects-white.vue";

export default {
  name: "JssGlobalLoader",
  components: {
    PcSimpleDefectsBlack,
    PcSimpleDefectsWhite,
  },
  props: {
    isLoading: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      default: "Загрузка...",
    },
    subtitle: {
      type: String,
      default: "",
    },
    progress: {
      type: Number,
      default: 0,
    },
    logoTheme: {
      type: String,
      default: "dark",
      validator: (value) => ["dark", "light"].includes(value),
    },
    shouldAnimateLogo: {
      type: Boolean,
      default: false,
    },
    animationPhase: {
      type: String,
      default: "idle",
    },
    animationCycle: {
      type: Number,
      default: 0,
    },
  },
  data() {
    return {
      localAnimationPhase: "idle",
      animationTimers: [],
    };
  },
  computed: {
    logoComponent() {
      return this.logoTheme === "light"
        ? "PcSimpleDefectsWhite"
        : "PcSimpleDefectsBlack";
    },
    normalizedProgress() {
      return Math.min(100, Math.max(0, Number(this.progress) || 0));
    },
    effectiveAnimationPhase() {
      if (!this.shouldAnimateLogo) {
        return "expanded";
      }

      if (this.localAnimationPhase && this.localAnimationPhase !== "idle") {
        return this.localAnimationPhase;
      }

      return this.animationPhase || "collapsed";
    },
  },
  watch: {
    isLoading: {
      immediate: true,
      handler(isLoading) {
        if (isLoading) {
          this.startEntranceAnimation();
          return;
        }

        this.resetAnimationState();
      },
    },
    animationCycle() {
      if (!this.isLoading) {
        return;
      }

      this.startEntranceAnimation();
    },
    shouldAnimateLogo() {
      if (!this.isLoading) {
        return;
      }

      this.startEntranceAnimation();
    },
  },
  beforeDestroy() {
    this.clearAnimationTimers();
  },
  methods: {
    clearAnimationTimers() {
      this.animationTimers.forEach((timerId) => clearTimeout(timerId));
      this.animationTimers = [];
    },
    resetAnimationState() {
      this.clearAnimationTimers();
      this.localAnimationPhase = "idle";
    },
    startEntranceAnimation() {
      this.clearAnimationTimers();

      if (!this.shouldAnimateLogo) {
        this.localAnimationPhase = "expanded";
        return;
      }

      this.localAnimationPhase = "collapsed";

      this.animationTimers.push(
        setTimeout(() => {
          this.localAnimationPhase = "revealing";
        }, 140),
      );

      this.animationTimers.push(
        setTimeout(() => {
          this.localAnimationPhase = "expanded";
        }, 1000),
      );
    },
  },
};
</script>

<style>
.jss-global-loader {
  position: fixed;
  inset: 0;
  z-index: 12000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  overflow: hidden;
}

.jss-global-loader__backdrop {
  position: absolute;
  inset: 0;
  background: linear-gradient(
      135deg,
      rgba(244, 248, 251, 0.18),
      rgba(232, 238, 243, 0.12)
    ),
    radial-gradient(
      circle at top left,
      rgba(144, 186, 135, 0.1),
      transparent 36%
    ),
    radial-gradient(
      circle at bottom right,
      rgba(113, 136, 150, 0.08),
      transparent 32%
    );
  backdrop-filter: blur(30px) saturate(120%);
  -webkit-backdrop-filter: blur(16px) saturate(120%);
}

.jss-global-loader__panel {
  position: relative;
  width: min(760px, 100%);
  border-radius: 10px;
  padding: 32px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.34);
  box-shadow: 0 28px 80px rgba(22, 29, 37, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.4);
  overflow: hidden;
}

.jss-global-loader__glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(18px);
  opacity: 0.8;
}

.jss-global-loader__glow--one {
  top: -18px;
  right: 64px;
  width: 180px;
  height: 180px;
  background: rgba(144, 186, 135, 0.2);
}

.jss-global-loader__glow--two {
  left: 24px;
  bottom: -46px;
  width: 220px;
  height: 220px;
  background: rgba(113, 136, 150, 0.15);
}

.jss-global-loader__content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.jss-global-loader__logo-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 112px;
  padding: 12px 16px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34);
  overflow: hidden;
}

.jss-global-loader__logo-stage.is-light {
  background: rgba(45, 45, 45, 0.9);
  border-color: rgba(255, 255, 255, 0.08);
}

.jss-global-loader__logo {
  display: block;
  max-width: 100%;
}

.jss-global-loader__logo #logo-mark,
.jss-global-loader__logo #logo-text,
.jss-global-loader__logo #logo-chevron {
  transform-box: fill-box;
  transform-origin: center center;
  transition: transform 0.85s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.48s ease,
    clip-path 0.85s cubic-bezier(0.2, 0.8, 0.2, 1);
  will-change: transform, opacity, clip-path;
}

.jss-global-loader__logo-stage.phase-collapsed
  .jss-global-loader__logo
  #logo-text {
  opacity: 0;
  clip-path: inset(0 100% 0 0);
  transform: translateX(-18px);
}

.jss-global-loader__logo-stage.phase-collapsed
  .jss-global-loader__logo
  #logo-chevron {
  transform: translateX(-355px);
}

.jss-global-loader__logo-stage.phase-revealing
  .jss-global-loader__logo
  #logo-text,
.jss-global-loader__logo-stage.phase-expanded
  .jss-global-loader__logo
  #logo-text {
  opacity: 1;
  clip-path: inset(0 0 0 0);
  transform: translateX(0);
}

.jss-global-loader__logo-stage.phase-revealing
  .jss-global-loader__logo
  #logo-chevron,
.jss-global-loader__logo-stage.phase-expanded
  .jss-global-loader__logo
  #logo-chevron {
  transform: translateX(0);
}

.jss-global-loader__text-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  text-align: center;
}

.jss-global-loader__title {
  color: #1d2730;
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.jss-global-loader__subtitle {
  max-width: 540px;
  color: rgba(29, 39, 48, 0.74);
  font-size: 0.95rem;
  line-height: 1.45;
}

.jss-global-loader__progress-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.jss-global-loader__progress-track {
  position: relative;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(29, 39, 48, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.jss-global-loader__progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #90ba87 0%, #9fc896 38%, #6f8997 100%);
  box-shadow: 0 0 24px rgba(144, 186, 135, 0.28);
  transition: width 0.28s ease;
}

.jss-global-loader__progress-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.jss-global-loader__progress-label,
.jss-global-loader__progress-value {
  font-size: 0.82rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(29, 39, 48, 0.66);
}

@media (max-width: 768px) {
  .jss-global-loader {
    padding: 16px;
  }

  .jss-global-loader__panel {
    padding: 22px;
    border-radius: 22px;
  }

  .jss-global-loader__logo-stage {
    min-height: 88px;
    padding: 10px 12px;
  }

  .jss-global-loader__logo-stage.phase-collapsed
    .jss-global-loader__logo
    #logo-chevron {
    transform: translateX(-250px);
  }

  .jss-global-loader__title {
    font-size: 1.05rem;
  }

  .jss-global-loader__subtitle {
    font-size: 0.88rem;
  }
}
</style>
