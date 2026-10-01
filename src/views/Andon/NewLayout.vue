<template>
	<div>
		<PageHeader title="Создание нового лейаута" />
		<v-card rounded="lg" class="pa-5">
			<v-sheet
				class="white--text elevation-2 pl-3 mb-5 text-left"
				color="#718896"
				rounded="lg"
				width="300"
			>
				<h4>Превью изображения</h4>
			</v-sheet>

			<v-row class="d-flex align-center" dense>
				<v-col cols="12" sm="10" md="8" lg="7">
					<v-card
						width="600"
						height="400"
						class="d-flex align-center justify-center"
						v-if="!imageUrl"
					>
						<span style="width: 370px; text-align: center" class="text-caption">
							**ВЫБЕРИТЕ ИЗОБРАЖЕНИЕ НАЖАТИЕМ НА ПОЛЕ ВВОДА, А ЗАТЕМ НАЖМИТЕ
							КНОПКУ ДОБАВИТЬ ИЗОБРАЖЕНИЕ**
						</span>
					</v-card>
					<v-img
						v-else
						:src="imageUrl"
						width="600"
						height="400"
						:contain="true"
					></v-img>
				</v-col>
				<v-spacer></v-spacer>
				<v-col cols="12" sm="10" md="8" lg="5">
					<v-row dense>
						<v-col cols="10" class="text-left">
							<span class="font-weight-bold">Введите название лейаута:</span>
							<v-text-field
								class="mt-2"
								v-model="title"
								background-color="grey lighten-5"
								dense
								outlined
								maxlength="26"
								counter="26"
							></v-text-field>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col cols="10" class="text-left">
							<span class="font-weight-bold">Выберите изображение:</span>
							<v-file-input
								class="mt-2"
								v-model="file"
								outlined
								dense
								background-color="grey lighten-5"
								accept="image/*"
								@change="handleFileUpload"
							>
							</v-file-input>
						</v-col>
					</v-row>
				</v-col>
			</v-row>
			<div class="mt-10">
				<v-btn
					:disabled="!isFormValid || saving"
					:loading="saving"
					:style="{ backgroundColor: accentBackgroundColor }"
					large
					@click="saveNewLayout()"
					color="white--text"
					>Сохранить Лейаут</v-btn
				>
			</div>
		</v-card>

		<!-- уведомление об успешном сохранении или ошибке (общий компонент, как на других экранах) -->
		<MessageSnackbar
			ref="messageSnackbar"
			:message="snackbar_message"
			:successSnackbar="successSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'

import { accentBackgroundColor } from '@/constans/colors.js'
import PageHeader from '@/components/general-ui/PageHeader.vue'
import MessageSnackbar from '@/components/message/MessageSnackbar.vue'

export default {
	components: {
		PageHeader,
		MessageSnackbar,
	},
	data() {
		return {
			accentBackgroundColor, // переменная импортированна из constans/colors.js
			title: '', // v-model переменная текстового поля названия лейаута
			file: null, // v-model переменная загрузки изображения лейаута
			imageUrl: '', // v-model переменная для установки URL изображения после его загрузки
			snackbar_message: '',
			successSnackbar: false,
			errorSnackbar: false,
			saving: false,

			interfaceNumber: 3,
		}
	},

	mounted() {},

	methods: {
		showMessage(text, type) {
			this.snackbar_message = text
			this.successSnackbar = type === 'success'
			this.errorSnackbar = type === 'error'
			this.$nextTick(() => this.$refs.messageSnackbar.showMessageSnackbar())
		},
		saveNewLayout() {
			if (this.saving) return
			this.saving = true

			let formData = new FormData()

			// Добавляем файл изображения в formData
			formData.append('file', this.file)

			// Отправляем запрос на сервер для сохранения изображения
			httpServer
				.post('/andon/saveImageLayout', formData, {
					headers: {
						'Content-Type': 'multipart/form-data',
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(res => {
					// Формируем данные для сохранения нового макета и возвращаем запрос в цепочку,
					// чтобы его ошибка попала в общий catch
					return httpServer.post(
						'/andon/saveNewLayout',
						{ title: this.title, image: res.data.file },
						{
							headers: {
								Authorization: 'Bearer ' + localStorage.jwt,
							},
						}
					)
				})
				.then(() => {
					// Успех: показываем сообщение и очищаем поля формы
					this.showMessage('Лейаут успешно сохранён', 'success')
					this.title = ''
					this.file = null
					this.imageUrl = ''
				})
				.catch(error => {
					// Ошибка: введённые данные остаются, можно исправить и повторить
					const status = error.response && error.response.status
					const serverMessage =
						error.response && error.response.data && error.response.data.message
					this.showMessage(
						status === 400 && serverMessage
							? serverMessage
							: 'Не удалось сохранить лейаут. Попробуйте ещё раз',
						'error'
					)
				})
				.finally(() => {
					this.saving = false
				})
		},
		// Функция обрабатывает загрузку файла и отображает его превью
		handleFileUpload() {
			let reader = new FileReader()

			reader.addEventListener(
				'load',
				function () {
					this.imageUrl = reader.result
				}.bind(this),
				false
			)

			if (this.file) {
				if (/\.(jpe?g|png|gif)$/i.test(this.file.name)) {
					reader.readAsDataURL(this.file)
				}
			}
		},
	},
	computed: {
		isFormValid() {
			return (
				this.title !== '' && this.title.length <= 26 && this.file !== null
			)
		},
	},
}
</script>
