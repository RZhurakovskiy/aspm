<template>
	<div>
		<PageHeader :title="title" class="mt-2" />

		<v-row>
			<v-col>
				<v-divider></v-divider>
			</v-col>
		</v-row>

		<div class="d-flex align-center justify-space-between mb-2">
			<div class="d-flex align-center">
				<span class="text-caption mr-5 ml-5">Показать выключенные</span>
				<v-switch v-model="switch_value" color="#A79B64"></v-switch>
			</div>

			<div>
				<AddButton
					label="Добавить контрольную точку"
					@click="openAddDialogControlPoints()"
				/>
			</div>
		</div>

		<v-card class="pa-2 rounded-lg">
			<div v-if="pointsLoading" class="text-center pa-6">
				<v-progress-circular indeterminate color="#2d2d2d" />
			</div>
			<EmptyState message="Список пуст" v-else-if="!filteredPoints.length" />
			<SettingInformationCards
				v-for="point in filteredPoints"
				:key="point.id"
				:point="point"
				:down_time_list="down_time_list"
				@toggleStatus="toggleStatus"
				@deletePoints="deletePoints"
				@getProblemParent="getProblemParent"
			/>
		</v-card>

		<AddingСontrolPointsModal
			@completeAddControlPoints="completeAddControlPoints"
			@closeAddControlPoints="closeAddControlPoints"
			@closeDialog="closeDialog"
			@saveNewControlPoints="saveNewControlPoints"
			:add_dialog.sync="add_dialog"
			:imageUrl="imageUrl"
			v-model="add_dialog"
		/>

		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:successSnackbar="successSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>

<script>
// импорт компонентов

import MessageSnackbar from '@/components/message/MessageSnackbar.vue'
import PageHeader from '@/components/general-ui/PageHeader.vue'
import AddButton from '@/components/general-ui/AddButton.vue'
import EmptyState from '@/components/general-ui/EmptyState.vue'
import AddingСontrolPointsModal from '@/components/settingUpnformation/AddingСontrolPointsModal.vue'
import SettingInformationCards from '@/components/settingUpnformation/SettingInformationCards.vue'
// импорт переменных цветов
import { buttonBackground, cardBackground } from '@/constans/colors.js'

// импорт функций
import { httpServer } from '@/api/httpClient'
import { baseUri } from '@/config/appEnv'
export default {
	data() {
		return {
			cardBackground,
			buttonBackground,
			messageSnackbar: '',
			successSnackbar: false,
			errorSnackbar: false,

			points: {
				switch_value: false,
			},
			filteredPoints: [],
			pointsLoading: true,

			switch_value: false,
			status: '',
			add_dialog: false,
			preview: '',
			imageUrl: '',
			filename: null,
			layoutImage: null,
			layoutImageSmall: null,
			layoutImageMedium: null,
			layoutImageOriginal: null,
			isImageLoaded: false,
			down_time_list: [],

			interfaceNumber: 3,
			title: '',
		}
	},
	created() {
		this.getChildrenAreas()
	},
	watch: {
		switch_value() {
			this.getChildrenAreas()
		},
	},
	methods: {
		boardImageSrc(image, size = 'small') {
			const baseUrl = baseUri
			if (image && image.startsWith('http')) return image
			let filename = image || ''
			if (filename.includes('/images/')) {
				filename = filename.split('/images/')[1]
			}
			return `${baseUrl}/api/files/images/layouts/${filename}?size=${size}`
		},

		loadNextImage(src, nextSize) {
			const img = new Image()
			img.src = src
			img.onload = () => {
				if (nextSize === 'medium') {
					this.layoutImageMedium = this.boardImageSrc(this.filename, 'medium')
					this.layoutImage = this.layoutImageMedium
					this.imageUrl = this.layoutImage
					this.loadNextImage(this.layoutImageMedium, 'original')
				} else if (nextSize === 'original') {
					this.layoutImageOriginal = this.boardImageSrc(
						this.filename,
						'original'
					)
					this.layoutImage = this.layoutImageOriginal
					this.imageUrl = this.layoutImage
				}
			}
			img.onerror = () => {
				if (nextSize === 'medium') {
					this.layoutImageMedium = null
					this.loadNextImage(
						this.boardImageSrc(this.filename, 'original'),
						'original'
					)
				}
			}
		},

		getProblemParent(id) {
			this.filteredPoints.forEach(item => {
				if (item.id == id) {
					item.show_card_downtime = !item.show_card_downtime
				} else {
					item.show_card_downtime = false
				}
			})
			httpServer
				.post(
					'/andon/get_problem_parent',
					{
						area_id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.down_time_list = response.data
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		async openAddDialogControlPoints() {
			this.add_dialog = true

			try {
				const res = await httpServer.post('/andon/getImageGroup', {
					id: this.$route.params.id,
				})
				const filename = res?.data?.path
				if (!filename) {
					console.error('Путь к изображению не получен')
					return
				}
				this.filename = filename
				this.layoutImageSmall = this.boardImageSrc(filename, 'small')
				this.layoutImage = this.layoutImageSmall
				this.imageUrl = this.layoutImage
				this.loadNextImage(this.layoutImageSmall, 'medium')
			} catch (error) {
				console.error('Error:', error)
			}
		},

		completeAddControlPoints() {
			this.add_dialog = false
			this.imageUrl = ''
		},
		closeAddControlPoints() {
			this.add_dialog = false
			this.imageUrl = ''
		},
		closeDialog() {
			this.add_dialog = false
			this.imageUrl = ''
		},
		saveNewControlPoints(
			children_layout_id,
			x_percent,
			y_percent,
			area_id,
			title,
			problem
		) {
			httpServer
				.post(
					'/andon/saveNewcontrolPoint_parent',
					{
						children_layout_id: children_layout_id,
						area_id: area_id,
						title: title,
						x_percent: x_percent,
						y_percent: y_percent,
						problem: problem,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.add_dialog = false
					this.messageSnackbar = 'Успешное добавление контрольной точки'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
					this.getChildrenAreas()
				})
				.catch(function () {
					this.messageSnackbar = 'Ошибка добавления контролькой точки'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		toggleStatus(id, status) {
			this.filteredPoints.forEach(el => {
				if (id == el.id) {
					if (el.switch_value === false) {
						status = 'not_active'
						this.switch_value = true
					}
					if (el.switch_value === true) {
						status = 'active'
					}
				}
			})
			let all_true = this.filteredPoints.every(el => el.switch_value === true)
			if (all_true) {
				this.switch_value = false
			}
			httpServer
				.post('/andon/edit_status_Children_areas', {
					id: id,
					status: status,
				})
				.then(() => {
					this.getChildrenAreas()
				})
				.catch(error => {
					console.log(error)
				})
		},
		deletePoints(id) {
			httpServer
				.post('/andon/delChildren_areas', {
					id: id,
				})
				.then(() => {
					this.messageSnackbar = 'Успешное удаление контролькой точки'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
					this.getChildrenAreas()
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка удаления контрольной точки'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		getChildrenAreas() {
			this.pointsLoading = true
			httpServer
				.post('/andon/getChildren_areas', {
					parent_id: this.$route.params.id,
					status: this.switch_value,
				})
				.then(response => {
					this.filteredPoints = response.data
					if (this.filteredPoints.length > 0) {
						this.title = this.filteredPoints[0].titleee
					}
					this.filteredPoints = this.filteredPoints.map(item => ({
						...item,
						switch_value: this.switch_value,
						show_card_downtime: false,
					}))

					this.filteredPoints.forEach(element => {
						if (element.status === 'active') {
							element.switch_value = true
						} else {
							element.switch_value = false
						}
					})
				})
				.catch(error => {
					console.log(error)
				})
				.finally(() => {
					this.pointsLoading = false
				})
		},
	},
	components: {
		EmptyState,
		SettingInformationCards,
		AddingСontrolPointsModal,
		MessageSnackbar,
		PageHeader,
		AddButton,
	},
}
</script>

<style>
.layout-image__main {
	position: absolute;
	width: 100%;
	height: 100%;
	left: 0;
}
</style>
