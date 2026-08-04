<template>
  <div class="login-page">
    <WaveBackground />

    <div class="login-card">
      <div class="login-card__logo">
        <img width="280px" src="../../../public/logo_pk.png"></img>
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
        <input
          v-model="password"
          class="login-card__field"
          type="password"
          name="password"
          autocomplete="current-password"
          placeholder="Пароль"
        />

        <button class="login-card__submit" type="submit" :disabled="loading">
          Войти
        </button>
      </form>

      <a
        class="login-card__guest"
        href="#"
        @click.prevent="$emit('guest-login')"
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
  width: 600px;
  max-width: 92vw;
  margin: 0 auto;
  top: 50%;
  transform: translateY(-50%);
  padding: 36px 34px 30px;
  border-radius: 12px;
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
  gap: 12px;
  margin-bottom: 24px;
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
  font-size: 25px;
  font-weight: 800;
  letter-spacing: 1.5px;
  margin: 0 0 26px;
  text-transform: uppercase;
}

.login-card__field {
  box-sizing: border-box;
  width: 100%;
  padding: 15px 16px;
  margin-bottom: 16px;
  background: rgba(22, 18, 19, 0.55);
  border: 1px solid rgba(160, 180, 140, 0.28);
  border-radius: 8px;
  color: #e9ece0;
  font-size: 15px;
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

.login-card__submit {
  width: 100%;
  padding: 15px;
  margin-top: 6px;
  border: none;
  border-radius: 8px;
  background: #7fae62;
  color: #182710;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 1.5px;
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

.login-card__guest {
  display: block;
  text-align: center;
  margin-top: 16px;
  color: #c9cdb8;
  font-size: 13.5px;
  text-decoration: underline;
  cursor: pointer;
}
.login-card__guest:hover {
  color: #e9ece0;
}

@media (prefers-reduced-motion: reduce) {
  .login-card {
    animation: none;
  }
}
</style>
