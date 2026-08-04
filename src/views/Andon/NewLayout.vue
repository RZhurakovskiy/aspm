<template>
	<div>
		<v-row dense>
			<v-col cols="1">
				<v-btn class="text-caption" text @click="$router.go(-1)">
					&lt;&lt; вернуться</v-btn
				>
			</v-col>
			<v-col cols="11" class="text-left pl-10 pt-2">
				<v-sheet
					class="white--text elevation-2 pl-2 mb-5"
					color="#2D2D2D"
					rounded="lg"
				>
					<h4>Создание нового лэйаута</h4>
				</v-sheet>
			</v-col>
		</v-row>
		<v-card rounded="lg" class="pa-5">
			<v-sheet
				class="white--text elevation-2 pl-3 mb-5 text-left"
				color="#718896"
				rounded="lg"
				width="300"
			>
				<h4>Превю изображения</h4>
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
							<span class="font-weight-bold">Введите название лэйаута:</span>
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
					:disabled="!isFormValid"
					:style="{ backgroundColor: accentBackgroundColor }"
					large
					@click="saveNewLayout()"
					color="white--text"
					>Сохранить Лэйаут</v-btn
				>
			</div>
		</v-card>

		<!-- компонент v-snackbar для отображения об успешном сохранении или ошибке -->

		<v-snackbar v-model="snackbar">
			{{ snackbar_message }}
			<template>
				<v-btn color="pink" text @click="snackbar = false"> Закрыть </v-btn>
			</template>
		</v-snackbar>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'

import { accentBackgroundColor } from '@/constans/colors.js'

export default {
	data() {
		return {
			accentBackgroundColor, // переменная импортированна из constans/colors.js
			title: '', // v-model переменная текстового поля названия лэйаута
			file: null, // v-model переменная загрузки изображения лэйаута
			imageUrl: '', // v-model переменная для установки URL изображения после его загрузки
			snackbar: false,
			snackbar_message: '',

			interfaceNumber: 3,
		}
	},

	mounted() {},

	methods: {
		saveNewLayout() {
			let that = this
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
				.then(function (res) {
					let image_name = res.data.file

					// Формируем данные для сохранения нового макета
					let dataTemp = {
						title: that.title,
						image: image_name,
					}

					// Отправляем запрос на сервер для сохранения нового макета
					httpServer
						.post('/andon/saveNewLayout', dataTemp, {
							headers: {
								Authorization: 'Bearer ' + localStorage.jwt,
							},
						})
						.then(response => {
							// Если запрос успешен, показываем сообщение и очищаем поля формы
							that.snackbar = true
							that.snackbar_message = response.data.message
							that.title = ''
							that.file = ''
							that.imageUrl = ''
						})
				})
				.catch(function () {
					// Обрабатываем ошибку запроса
					console.log('FAILURE!!')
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
