<template>
	<div class="auth-container d-flex align-center justify-center">
		<v-row>
			<v-spacer></v-spacer>
			<v-col cols="12" sm="8" md="6" lg="4">
				<v-row dense>
					<v-col class="d-flex justify-center">
						<v-sheet>
							<v-img
								width="200"
								style="background-color: #e8e8e8"
								src="../../../public/mgc/mgc_aspm.png"
							></v-img>
						</v-sheet>
					</v-col>
				</v-row>
				<v-row dense no-gutters class="mb-2">
					<v-col class="text-uppercase text-h6 font-weight-bold">
						ВХОД В СИСТЕМУ
					</v-col>
				</v-row>
				<v-card class="white pa-5" rounded="lg" elevation="1">
					<v-form ref="loginForm" @keydown.enter="doLogin">
						<div class="text-left">
							<span class="font-weight-medium">Имя пользователя</span>
							<v-text-field
								dense
								outlined
								v-model="login"
								@keydown.enter="doLogin"
								ref="usernameInput"
							></v-text-field>
						</div>
						<div class="text-left">
							<span class="font-weight-medium">Пароль</span>
							<v-text-field
								dense
								outlined
								:type="showPassword ? 'text' : 'password'"
								v-model="password"
								@keydown.enter="doLogin"
							>
								<template #append>
									<v-icon
										@click="toggleShowPassword"
										color="grey"
										style="cursor: pointer"
									>
										{{ showPassword ? 'mdi-eye-off' : 'mdi-eye' }}
									</v-icon>
								</template>
							</v-text-field>
						</div>
						<div class="mb-2">
							<v-btn
								:loading="isLoading"
								:disabled="isLoading"
								width="150"
								color="#8A8A8A"
								class="white--text"
								@click="doLogin()"
							>
								<template v-if="!isLoading">войти</template>
							</v-btn>
						</div>
						<div>
							<v-btn
								class="text-decoration-underline"
								text
								@click="doLoginGuest()"
								>Войти как гость</v-btn
							>
						</div>
					</v-form>
				</v-card>
			</v-col>
			<v-spacer></v-spacer>
		</v-row>
		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>
<script>
import { httpServer } from '@/api/httpClient'
import MessageSnackbar from '@/components/message/MessageSnackbar.vue'
import { setInterval } from 'core-js'

export default {
	data() {
		return {
			login: '',
			password: '',
			messageSnackbar: '',
			errorSnackbar: false,
			isLoading: false,
			showPassword: false,
			intervalId: null,
		}
	},

	methods: {
		doLogin() {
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
		doLogin2() {
			httpServer
				.post('/Auth/LoginSKUD', {})
				.then(res => {
					localStorage.setItem('expiresTimeInToken', res.data.expiresIn)
					this.$router.push(`/LayoutsList/`)
				})
				.catch(err => {
					if (err.response) {
						const status = err.response.status

						if (status === 400) {
							this.$toast.error(err.response.data.message)
						}
					}
				})
		},
		doLoginGuest() {
			httpServer
				.post('/Auth/Login_guest', {})
				.then(() => {
					this.$router.push(`/LayoutsList/`)
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка входа!'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		toggleShowPassword() {
			this.showPassword = !this.showPassword
		},
	},
	beforeDestroy() {
		clearInterval(this.intervalId)
	},
	mounted() {
		this.intervalId = setInterval(() => {
			this.doLogin2()
		}, 2000)
	},
	components: {
		MessageSnackbar,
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
</style>
