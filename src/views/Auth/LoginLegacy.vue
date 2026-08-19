<template>
	<div class="auth-container d-flex align-center justify-center">
		<v-row>
			<v-spacer></v-spacer>
			<v-col cols="12" sm="8" md="6" lg="4">
				<!-- Логотип -->
				<v-row dense>
					<v-col class="d-flex justify-center">
						<v-sheet color="transparent" elevation="0">
							<img
								:width="logoWidth"
								:class="{ 'jss-login-logo': isJssLocation }"
								:src="logoSrc"
								data-cy="login-logo"
								alt="Логотип MGC ASPM"
							/>
						</v-sheet>
					</v-col>
				</v-row>

				<!-- Заголовок -->
				<v-row dense no-gutters class="mb-2">
					<v-col
						class="text-uppercase text-h6 font-weight-bold"
						data-cy="login-title"
					>
						ВХОД В СИСТЕМУ
					</v-col>
				</v-row>

				<!-- Карточка формы -->
				<v-card class="white pa-5" rounded="lg" elevation="1">
					<v-form ref="loginForm" @keydown.enter="doLogin">
						<!-- Поле логина -->
						<div class="text-left">
							<span class="font-weight-medium">Имя пользователя</span>
							<v-text-field
								dense
								outlined
								v-model="login"
								@keydown.enter="doLogin"
								ref="usernameInput"
								data-cy="login-username"
								name="username"
								autocomplete="username"
							></v-text-field>
						</div>

						<!-- Поле пароля -->
						<div class="text-left">
							<span class="font-weight-medium">Пароль</span>
							<v-text-field
								dense
								outlined
								:type="showPassword ? 'text' : 'password'"
								v-model="password"
								@keydown.enter="doLogin"
								data-cy="login-password"
								name="current-password"
								autocomplete="current-password"
							>
								<template #append>
									<v-icon
										@click="toggleShowPassword"
										color="grey"
										style="cursor: pointer"
										data-cy="toggle-password-visibility"
									>
										{{ showPassword ? 'mdi-eye-off' : 'mdi-eye' }}
									</v-icon>
								</template>
							</v-text-field>
						</div>

						<!-- Кнопка входа -->
						<div class="mb-2">
							<v-btn
								:loading="isLoading"
								:disabled="isLoading"
								width="150"
								color="#8A8A8A"
								class="white--text"
								@click="doLogin()"
								data-cy="login-submit"
							>
								<template v-if="!isLoading">войти</template>
							</v-btn>
						</div>

						<!-- Вход как гость -->
						<div>
							<v-btn
								:loading="isLoading"
								:disabled="isLoading"
								class="text-decoration-underline"
								text
								@click="doLoginGuest()"
							>
								Войти как гость
							</v-btn>
						</div>
					</v-form>
				</v-card>
			</v-col>
			<v-spacer></v-spacer>
		</v-row>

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
import { BASE_LOCATION } from '@/config/appEnv'

export default {
	name: 'LoginLegacy',
	components: {
		MessageSnackbar,
	},
	data() {
		return {
			login: '',
			password: '',
			messageSnackbar: '',
			errorSnackbar: false,
			isLoading: false,
			showPassword: false,
		}
	},
	computed: {
		isJssLocation() {
			return BASE_LOCATION === 'Jss'
		},
		logoSrc() {
			return this.isJssLocation
				? '/PC-simple-defects-black.png'
				: '/mgc/mgc_aspm.png'
		},
		logoWidth() {
			return this.isJssLocation ? '310' : '200'
		},
	},
	methods: {
		doLogin() {
			if (this.isLoading) return

			this.isLoading = true
			this.attemptLogin()
		},

		// Отдельно от doLogin, чтобы можно было один раз тихо повторить запрос,
		// если он не долетел до сервера (см. ниже).
		attemptLogin(isRetry = false) {
			httpServer
				.post('/Auth/Login', {
					login: this.login,
					password: this.password,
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
						this.attemptLogin(true)
						return
					}

					this.isLoading = false
					this.messageSnackbar = 'Не удалось подключиться к серверу, попробуйте ещё раз'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		async doLoginGuest() {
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
		toggleShowPassword() {
			this.showPassword = !this.showPassword
		},
	},
	mounted() {
		this.$nextTick(() => {
			if (this.$refs.usernameInput) {
				this.$refs.usernameInput.focus()
			}
		})
	},
}
</script>

<style scoped>
.auth-container {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background-color: #e8e8e8;
	z-index: 999;
}

.auth-container .v-sheet {
	max-width: 800px;
	margin: 0 auto;
}

.jss-login-logo {
	display: block;
	padding-bottom: 12px;
}
</style>
