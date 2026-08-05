<template>
	<div class="text-subtitle-2" color="E8E8E8">
		<v-sheet
			class="white--text elevation-2 pl-2 mb-5 font-weight-bold text-left"
			color="#2D2D2D"
			rounded="lg"
		>
			ПЕРЕЧЕНЬ ИНФОРМАЦИОННЫХ ТАБЛО
		</v-sheet>

		<v-card class="pa-3" rounded="lg">
			<v-btn
				@click="addNewLayout"
				text
				class="d-flex align-content-space-around ml-auto mb-5"
				v-if="role != 'наблюдатель'"
			>
				<span>Добавить информационное табло</span>
				<v-img
					src="../../../public/icon-project/add-downtime-icon.svg"
					width="25"
					class="ml-5"
				></v-img>
			</v-btn>

			<div
				style="
					display: grid;
					grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
					gap: 10px;
					justify-content: center;
				"
			>
				<v-card
					rounded="lg"
					class="mb-3 ma-2"
					v-for="(item, index) in layouts_list"
					:key="index"
				>
					<v-sheet color="#D5CABB" class="pa-2 pb-0 elevation-2">
						<v-img
							:src="boardImageSrc(item.image)"
							style="border-radius: 20px; height: 200px"
							:id="'id' + index"
							class="text-left"
							@click="goToLayout(item.id)"
						></v-img>
					</v-sheet>

					<v-sheet
						height="40"
						class="font-weight-bold text-subtitle-1 d-flex align-center pr-3 pl-5 py-2"
					>
						<div
							class="d-flex flex-grow-1 justify-space-between align-center"
							style="min-width: 0"
						>
							<span
								class="text-truncate"
								:title="item.title"
								style="min-width: 0; flex: 1 1 auto; text-align: center"
								>{{ item.title }}</span
							>
							<div v-if="role != 'сотрудник' && role != 'наблюдатель'">
								<v-img
									class="cursot-pointer"
									width="25"
									height="25"
									@click="editLayout(item.id, index)"
									src="../../../public/mgc/icons/square-edit-outline.png"
								></v-img>
							</div>
						</div>
					</v-sheet>
					<v-row dense v-if="role != 'сотрудник'">
						<v-col class="px-4">
							<v-btn
								data-cy="layout-button"
								small
								width="100%"
								color="#718896"
								class="white--text mb-1"
								@click="goToLayout(item.id)"
								>Информационное табло</v-btn
							>
						</v-col>
					</v-row>

					<v-row dense v-if="role != 'сотрудник' && role != 'наблюдатель'">
						<v-col class="px-4">
							<v-btn
								small
								width="100%"
								color="#718896"
								class="white--text mb-1"
								v-if="role !== 'наблюдатель' || role !== 'пользователь'"
								@click="goToControlPoints(item.id)"
								>точки контроля</v-btn
							>
						</v-col>
					</v-row>
					<v-row dense v-if="role != 'наблюдатель'" class="pb-3">
						<v-col class="px-4">
							<v-btn
								small
								width="100%"
								color="#718896"
								class="white--text"
								@click="goToWorkAreas(item.id)"
								>Рабочее место</v-btn
							>
						</v-col>
					</v-row>
				</v-card>
			</div>
		</v-card>

		<!-- Диалог редактирования -->
		<v-dialog v-model="edit_layout_dialog" width="800">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-10"
				>
					<v-row>
						<v-col>Редактирование лейаута:</v-col>
					</v-row>
				</v-card-title>

				<v-card-text class="mt-10">
					<v-row>
						<v-col cols="6" class="text-h7 font-weight-bold text-left">
							Название линии:
						</v-col>
						<v-col>
							<v-text-field
								v-model="line_title"
								class="mt-3"
								background-color="grey lighten-5"
								dense
								outlined
								maxlength="26"
								counter="26"
							></v-text-field>
						</v-col>
					</v-row>
					<v-row>
						<v-col class="text-h7 font-weight-bold text-left">
							Изображение лэйаута:
						</v-col>
						<v-col>
							<v-file-input
								v-model="file"
								outlined
								dense
								background-color="grey lighten-5"
								accept="image/*"
								@change="handleFileUpload()"
							/>
						</v-col>
					</v-row>
				</v-card-text>
				<v-divider></v-divider>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="red" text @click="edit_layout_dialog = false">
						Отмена
					</v-btn>
					<v-btn
						:disabled="isButtonValid"
						color="primary"
						text
						@click="completeEdirLayout()"
					>
						Сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-snackbar v-model="snackbar">
			{{ error_message }}
			<v-btn color="pink" text @click="snackbar = false"> Close </v-btn>
		</v-snackbar>

		<!-- Промышленный прелоадер -->
		<IndustrialPreloader
			:is-loading="isLoading"
			:title="loadingTitle"
			:subtitle="loadingSubtitle"
			:show-progress="showProgress"
			:progress="loadingProgress"
		/>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import NavigationToInterface from '@/components/general-ui/NavigationToInterface.vue'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
import { mapGetters, mapState } from 'vuex'

// ✅ Импортируем прелоадер
import IndustrialPreloader from '@/components/common/SystemPreloaderApp.vue'
import { baseUri } from '@/config/appEnv'

export default {
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			isButtonDisabled: false,
			edit_layout_dialog: false,
			line_title: '',
			file: null,
			save_id: '',
			save_index: 0,
			layouts_list: [],
			interfaces: [],
			interface_number: 0,
			snackbar: false,
			error_message: '',
			interfaceNumber: 3,

			isLoading: false,
			loadingTitle: 'Загрузка...',
			loadingSubtitle: '',
			showProgress: false,
			loadingProgress: 0,

			imageUrl: null, // если imageUrl используется где-то
		}
	},

	mounted() {
		this.getLayoutList()
	},

	computed: {
		isButtonValid() {
			if (this.line_title.length > 26) {
				return (this.isButtonDisabled = true)
			}
		},
		...mapState('auth', ['role']),
		...mapGetters('auth', ['role']),
	},

	methods: {
		showPreloader(title = 'Загрузка...', subtitle = '', showProgress = false) {
			this.isLoading = true
			this.loadingTitle = title
			this.loadingSubtitle = subtitle
			this.showProgress = showProgress
			this.loadingProgress = 0
		},

		hidePreloader() {
			this.isLoading = false
			this.loadingTitle = 'Загрузка...'
			this.loadingSubtitle = ''
			this.showProgress = false
			this.loadingProgress = 0
		},

		updateProgress(progress) {
			this.loadingProgress = Math.min(100, Math.max(0, progress))
		},

		openPdf() {
			window.open('/instruction/indormation-table.pdf', '_blank')
		},

		editLayout(id, index) {
			this.save_id = id
			this.save_index = index
			this.edit_layout_dialog = true
			const layout = this.layouts_list.find(el => el.id === id)
			this.line_title = layout.title
		},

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

		async completeEdirLayout() {
			this.showPreloader('Сохранение изменений', 'Обновляем данные...', true)
			try {
				this.updateProgress(30)
				let formData = new FormData()
				formData.append('id', this.save_id)
				formData.append('title', this.line_title)
				formData.append('file', this.file)

				await httpServer.post('/andon/updateNewLayout', formData, {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				this.updateProgress(70)
				await this.getLayoutList()
				this.updateProgress(100)
				this.$toast.success('Лейаут успешно обновлён')
			} catch (error) {
				console.error('Ошибка при сохранении лейаута:', error)
				this.$toast.error('Ошибка при сохранении')
			} finally {
				this.edit_layout_dialog = false
				this.file = null
				this.hidePreloader()
			}
		},

		async getLayoutList() {
			this.showPreloader(
				'Загрузка списка лэйаутов',
				'Получение данных...',
				true
			)
			try {
				this.updateProgress(30)
				const response = await httpServer.get('/andon/getLayoutList', {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				this.layouts_list = response.data
				this.updateProgress(70)
			} catch (error) {
				console.error('Ошибка при загрузке списка:', error)
				this.$toast.error('Ошибка загрузки списка')
			} finally {
				this.updateProgress(100)
				this.hidePreloader()
			}
		},

		addNewLayout() {
			this.$router.push('/LayoutsList/AddNewLayout')
		},

		boardImageSrc(image) {
			const baseUrl = baseUri

			if (image.startsWith('http')) {
				return image
			}

			let filename

			if (!image.includes('/')) {
				filename = image
			} else {
				filename = image.includes('/images/')
					? image.split('/images/')[1]
					: image
			}

			return `${baseUrl}/api/files/images/layouts/${filename}?size=medium`
		},

		goToControlPoints(id) {
			this.$router.push(`/LayoutsList/ControlPoints/${id}`)
		},

		goToLayout(id) {
			this.$router.push(`/LayoutsList/ChoosenLayout/${id}`)
		},

		goToWorkAreas(id) {
			this.$store.dispatch('updateCurrentId', id)
			this.$router.push(`/LayoutsList/WorkPlaceList/${id}`)
		},
	},

	components: {
		NavigationToInterface,
		IndustrialPreloader,
	},
}
</script>

<style>
.cursot-pointer {
	cursor: pointer;
}
</style>
