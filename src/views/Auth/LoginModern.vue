<template>
	<div class="login-page-wrapper">
		<LoginPage :loading="isLoading" @login="doLogin" @guest-login="doLoginGuest" />

		<!-- Снип-бар для сообщений -->
		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:errorSnackbar="errorSnackbar"
			data-cy="message-snackbar"
		/>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import MessageSnackbar from '@/components/message/MessageSnackbar.vue'
import LoginPage from './LoginPage.vue'

export default {
	name: 'LoginModern',
	components: {
		LoginPage,
		MessageSnackbar,
	},
	data() {
		return {
			messageSnackbar: '',
			errorSnackbar: false,
			isLoading: false,
		}
	},
	methods: {
		doLogin({ username, password }) {
			if (this.isLoading) return

			this.isLoading = true
			this.attemptLogin({ username, password })
		},

		// Отдельно от doLogin, чтобы можно было один раз тихо повторить запрос,
		// если он не долетел до сервера (см. attemptLogin ниже).
		attemptLogin({ username, password }, isRetry = false) {
			httpServer
				.post('/Auth/Login', {
					login: username,
					password: password,
				})
				.then(res => {
					this.isLoading = false
					localStorage.setItem('expiresTimeInToken', res.data.expiresIn)
					this.$router.push(`/LayoutsList/`)
				})
				.catch(error => {
					// Сервер ответил ошибкой (неверный логин/пароль и т.п.) — показываем как есть, не повторяем.
					if (error.response) {
						this.isLoading = false
						this.messageSnackbar = error.response.data?.message || 'Введен неверный пароль!'
						this.errorSnackbar = true
						this.$refs.messageSnackbar.showMessageSnackbar()
						return
					}

					// Ответа не было вовсе (обрыв соединения и т.п.) — не сообщаем "неверный пароль" вслепую,
					// а один раз тихо повторяем запрос: обычно именно из-за этого раньше приходилось жать "Войти" второй раз.
					if (!isRetry) {
						this.attemptLogin({ username, password }, true)
						return
					}

					this.isLoading = false
					this.messageSnackbar = 'Не удалось подключиться к серверу, попробуйте ещё раз'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		doLoginGuest() {
			if (this.isLoading) return

			this.isLoading = true
			httpServer
				.post('/Auth/Login_guest')
				.then(() => {
					this.$router.push(`/LayoutsList/`)
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка входа!'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
				.finally(() => {
					this.isLoading = false
				})
		},
	},
}
</script>

<style scoped>
.login-page-wrapper {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	z-index: 999;
}
</style>
