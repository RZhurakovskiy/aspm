<template>
	<div>
		<!-- Компонент кнопки возврата на предыдущую страницу -->
		<v-row class="d-flex align-center">
			<v-col cols="1">
				<GoBackButton class="d-flex align-left ml-5 mt-5 mb-2" />
			</v-col>
			<v-col cols="11">
				<PageTitle title="Инструкции по упаковке" class="text-left pl-5" />
			</v-col>
		</v-row>

		<v-row>
			<v-col cols="6">
				<span class="text-caption font-weight-bold"
					>Введите название файла:</span
				>
				<v-autocomplete
					v-model="firstFieldData"
					:search-input.sync="firstSearchText"
					:items="firstFieldOptions"
					item-text="name"
					item-value="name"
					label="Введите название файла"
					dense
					outlined
					clearable
					@change="renderingToPdf(firstFieldData)"
					no-data-text="Для отображения данных введите название файла"
				></v-autocomplete>
			</v-col>
		</v-row>

		<div>
			<div v-if="isLoading">
				<div class="d-flex justify-center mt-16">
					<v-progress-circular
						indeterminate
						color="#2D2D2D"
						size="40"
					></v-progress-circular>
				</div>
				<div class="mt-5">
					<span>Загрузка инструкции по упаковке. Ожидайте...</span>
				</div>
			</div>

			<div v-else>
				<div v-if="!pdfUrl" class="mt-16">
					<span class="d-block pb-2">
						Здесь будет отображаться инструкция по упаковке.
					</span>
					<span class="d-block">
						Для отображения введите название файла или артикль.
					</span>
				</div>

				<div v-show="pdfUrl">
					<div ref="pdfViewer" class="pdf-viewer"></div>
				</div>
			</div>
		</div>

		<MessageSnackbar
			:showSnackbar.sync="showSnackbar"
			:backgroundSnackbarMessage="backgroundSnackbarMessage"
			:textSnackbarMessage="textSnackbarMessage"
		/>
	</div>
</template>

<script>
import GoBackButton from '@/components/general-ui/GoBackButton'

import PageTitle from '@/components/general-ui/PageTitle'

import { httpServer, httpServerBlob } from '@/api/httpClient'
import MessageSnackbar from '@/components/general-ui/message-ui/MessageSnackbar.vue'

import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.entry'

export default {
	components: {
		GoBackButton,

		MessageSnackbar,
		PageTitle,
	},
	data() {
		return {
			firstFieldData: '', // v-model переменная первого текстового поля - модель
			firstSearchText: '', // переменная поиска модели, используется в watch для получения данных
			firstFieldOptions: [], // массив данных в который записываются модели в промисе api запроса

			secondSearchText: '', // переменная поиска артикля, используется в watch для получения данных
			secondFieldOptions: [], // массив данных в который записываются артикли в промисе api запроса

			pdfUrl: '', // переменная в которую записывается путь до файла в функции renderingToPdf
			showDialog: false,
			isLoading: false,

			/* Переменные передаваемые props 
        в компонент пользовательского уведомления - MessageSnackbar*/
			showSnackbar: false,
			backgroundSnackbarMessage: '',
			textSnackbarMessage: '',
		}
	},
	mounted() {
		if (this.pdfUrl) {
			this.$nextTick(() => {
				const container = this.$refs.pdfViewer

				if (!container) {
					return
				}

				this.renderPdf(this.pdfUrl)
			})
		}
	},
	watch: {
		firstSearchText(value) {
			if (value && value.length >= 3) {
				this.fetchFirstList(value)
			}
		},
		secondSearchText(value) {
			if (value && value.length >= 7) {
				this.fetchSecondList(value)
			}
		},
		firstFieldData(value) {
			if (!value) {
				this.pdfUrl = ''
				this.type = ''
			}
		},

		pdfUrl(newValue) {
			if (newValue) {
				this.$nextTick(() => {
					const container = this.$refs.pdfViewer
					if (!container) {
						return
					}
					this.renderPdf(this.pdfUrl)
				})
			}
		},
	},

	methods: {
		async fetchFirstList(text) {
			try {
				const response = await httpServer.post(
					'/documentation/get_file_instruction_name_search_packing_schemes',
					{ text: text }
				)
				this.firstFieldOptions = response.data.result
			} catch (error) {
				console.error('Ошибка получения данных от первого API:', error)
			}
		},

		async fetchSecondList(text) {
			try {
				const response = await httpServer.post(
					'/documentation/get_file_instruction_article_search',
					{ text: text }
				)
				this.secondFieldOptions = response.data.result
			} catch (error) {
				console.error('Ошибка получения данных от второго API:', error)
			}
		},

		async renderingToPdf(fieldData) {
			if (this.firstFieldData) {
				this.isLoading = true

				try {
					const response = await httpServerBlob.post(
						'/documentation/get_file_instruction_pdf',
						{
							img_url: fieldData,
							type_doc: 'PackingInstructions',
						}
					)

					const file = new Blob([response.data], { type: 'application/pdf' })
					const fileURL = URL.createObjectURL(file)
					this.pdfUrl = fileURL

					this.renderPdf(fileURL)
				} catch (error) {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = 'error'
					this.textSnackbarMessage = 'Ошибка загрузки технического листа'
				} finally {
					this.isLoading = false
				}
			}
		},
		async renderPdf(fileURL) {
			pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

			const container = this.$refs.pdfViewer
			if (!container) {
				return
			}

			container.innerHTML = ''

			const pdf = await pdfjsLib.getDocument(fileURL).promise

			for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
				const page = await pdf.getPage(pageNum)

				const canvas = document.createElement('canvas')
				canvas.style.margin = '20px auto'
				const context = canvas.getContext('2d')
				container.appendChild(canvas)

				const viewport = page.getViewport({ scale: 1.5 })
				canvas.width = viewport.width
				canvas.height = viewport.height

				const renderContext = {
					canvasContext: context,
					viewport: viewport,
				}

				await page.render(renderContext).promise
			}
		},
	},
}
</script>
