<template>
  <div class="login-page">
    <WaveBackground />

    <div class="login-card">
      <div class="login-card__logo">
        <img width="190px" src="../../../public/logo_pk.png"></img>
      </div>

      <h1 class="login-card__title">Авторизация</h1>

      <form @submit.prevent="submit">
        <input
          v-model.trim="username"
          class="login-card__field"
          type="text"
          name="username"
          autocomplete="username"
          placeholder="Имя пользователя"
        />
        <div class="login-card__password-wrapper">
          <input
            v-model="password"
            class="login-card__field login-card__field--password"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            autocomplete="current-password"
            placeholder="Пароль"
          />
          <button
            type="button"
            class="login-card__password-toggle"
            tabindex="-1"
            :aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
            @click="showPassword = !showPassword"
          >
            <i :class="['mdi', showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline']"></i>
          </button>
        </div>

        <button
          class="login-card__submit"
          :class="{ 'login-card__submit--loading': loading }"
          type="submit"
          :disabled="loading"
        >
          <span v-if="!loading">Войти</span>
          <span v-else class="login-card__submit-loading">
            <span class="login-card__spinner"></span>
            Входим...
          </span>
        </button>
      </form>

      <a
        class="login-card__guest"
        :class="{ 'login-card__guest--disabled': loading }"
        href="#"
        @click.prevent="!loading && $emit('guest-login')"
      >
        Войти как гость
      </a>
    </div>
  </div>
</template>

<script>
import WaveBackground from "./WaveBackground.vue";

export default {
  name: "LoginPage",

  components: { WaveBackground },

  props: {
    loading: { type: Boolean, default: false },
  },

  data: function () {
    return {
      username: "",
      password: "",
      showPassword: false,
    };
  },

  methods: {
    submit: function () {
      this.$emit("login", {
        username: this.username,
        password: this.password,
      });
    },
  },
};
</script>

<style scoped>
.login-page {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  font-family: "Segoe UI", Roboto, Arial, sans-serif;
}

.login-card {
  position: relative;
  z-index: 2;
  width: 400px;
  max-width: 92vw;
  margin: 0 auto;
  top: 50%;
  transform: translateY(-50%);
  padding: 24px 22px 20px;
  border-radius: 10px;
  border: 1px solid rgba(160, 220, 120, 0.22);
  background: linear-gradient(
    160deg,
    rgba(22, 34, 18, 0.66) 0%,
    rgba(7, 11, 7, 0.84) 70%
  );
  backdrop-filter: blur(7px);
  box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.7);
  animation: login-card-in 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
@keyframes login-card-in {
  from {
    opacity: 0;
    transform: translateY(-46%) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(-50%) scale(1);
  }
}

.login-card__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 14px;
}
.login-card__logo-mark {
  width: 88px;
  height: 58px;
  flex: none;
  display: block;
}
.login-card__logo-chevron {
  width: 22px;
  height: 52px;
  flex: none;
  display: block;
}
.login-card__logo-text {
  font-weight: 800;
  font-size: 21px;
  line-height: 1.1;
  letter-spacing: 0.6px;
  color: #f3f5ec;
  text-transform: uppercase;
  white-space: nowrap;
}

.login-card__title {
  text-align: center;
  color: #eef1e5;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 1.2px;
  margin: 0 0 16px;
  text-transform: uppercase;
}

.login-card__field {
  box-sizing: border-box;
  width: 100%;
  padding: 11px 13px;
  margin-bottom: 12px;
  background: rgba(22, 18, 19, 0.55);
  border: 1px solid rgba(160, 180, 140, 0.28);
  border-radius: 7px;
  color: #e9ece0;
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
}
.login-card__field::placeholder {
  color: #9aa290;
}
.login-card__field:focus {
  border-color: #b6e84e;
  box-shadow: 0 0 0 3px rgba(182, 232, 78, 0.15);
  background: rgba(20, 22, 18, 0.75);
}

.login-card__password-wrapper {
  position: relative;
  margin-bottom: 12px;
}
.login-card__password-wrapper .login-card__field--password {
  margin-bottom: 0;
  padding-right: 38px;
}
.login-card__password-toggle {
  position: absolute;
  top: 50%;
  right: 4px;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: none;
  border: none;
  border-radius: 6px;
  color: #9aa290;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}
.login-card__password-toggle:hover {
  color: #e9ece0;
  background: rgba(255, 255, 255, 0.06);
}
.login-card__password-toggle i {
  font-size: 17px;
}

.login-card__submit {
  width: 100%;
  padding: 11px;
  margin-top: 4px;
  border: none;
  border-radius: 7px;
  background: #7fae62;
  color: #182710;
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.2s, transform 0.12s;
}
.login-card__submit:hover:not(:disabled) {
  background: #8fbf72;
}
.login-card__submit:active:not(:disabled) {
  transform: translateY(1px);
}
.login-card__submit:disabled {
  opacity: 0.6;
  cursor: default;
}
.login-card__submit--loading {
  opacity: 1;
  cursor: wait;
}

.login-card__submit-loading {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}
.login-card__spinner {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 2px solid rgba(24, 39, 16, 0.3);
  border-top-color: #182710;
  animation: login-card-spin 0.7s linear infinite;
}
@keyframes login-card-spin {
  to {
    transform: rotate(360deg);
  }
}

.login-card__guest {
  display: block;
  text-align: center;
  margin-top: 12px;
  color: #c9cdb8;
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}
.login-card__guest:hover {
  color: #e9ece0;
}
.login-card__guest--disabled {
  opacity: 0.5;
  cursor: default;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .login-card {
    animation: none;
  }
}
</style>
