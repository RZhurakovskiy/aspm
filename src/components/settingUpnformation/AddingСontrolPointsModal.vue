<template>
	<div class="my-element">
		<v-dialog v-model="internalStateAddDialog" @input="handleDialogChange">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text d-flex justify-space-between"
				>
					<span>Задание контрольной точки:</span>
					<div>
						<v-img
							src="../../../public/icon-project/close-box-custom.png"
							@click="internalStateAddDialog = false"
							width="30"
							class="cursor-pointer"
						></v-img>
					</div>
				</v-card-title>
				<v-card-text class="pa-0">
					<div id="layout">
						<div class="layout-image-container">
							<img
								v-if="imageUrl"
								:src="imageUrl"
								class="layout-image-main"
								@click="handleImageClick"
							/>
						</div>

						<ControlPointMarker
							v-if="hasSelectedPosition"
							:x-percent="controlPointXPercent"
							:y-percent="controlPointYPercent"
						>
							<div class="selected-point"></div>
						</ControlPointMarker>
					</div>
				</v-card-text>
			</v-card>
		</v-dialog>

		<CompleteAddingСontrolPointsModal
			:dialogVisible.sync="isDialogOpen"
			:layouts_list="layouts_list"
			:control_points_list.sync="control_points_list"
			:downtime_list.sync="downtime_list"
			:selectedItemsDowntime.sync="selectedItemsDowntime"
			:layout_id.sync="layout_id"
			:area_id.sync="area_id"
			:title_control_points.sync="title_control_points"
			@saveNewControlPoints="saveNewControlPoints"
		/>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
import CompleteAddingСontrolPointsModal from './CompleteAddingСontrolPointsModal.vue'
import ControlPointMarker from '@/components/layoutInterface/ControlPointMarker.vue'
export default {
	components: {
		CompleteAddingСontrolPointsModal,
		ControlPointMarker,
	},
	props: {
		add_dialog: {
			type: Boolean,
			required: true,
		},
		imageUrl: {
			type: String,
			required: true,
		},
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			internalStateAddDialog: this.add_dialog,
			isDialogOpen: false,

			controlPointXPercent: null,
			controlPointYPercent: null,

			dialog: false,
			control_point_title: '',
			control_point_image: '',
			fullname: '',
			block_image: [
				{
					color: '',
				},
				{
					color: '',
				},
				{
					color: '',
				},
				{
					color: '',
				},
			],

			// переменные передаются в props к компоненту CompleteAddingСontrolPointsModal
			layouts_list: [],
			control_points_list: [],
			downtime_list: [],
			layout_id: 0,
			area_id: 0,
			title_control_points: '',
			selectedItemsDowntime: [],
		}
	},
	computed: {
		hasSelectedPosition() {
			return this.controlPointXPercent !== null && this.controlPointYPercent !== null
		},
	},
	watch: {
		add_dialog(newVal) {
			this.internalStateAddDialog = newVal
		},
		internalStateAddDialog(newVal) {
			this.$emit('update:add_dialog', newVal)
		},
		layout_id() {
			this.getControlPoinsByLayoutId()
		},
		area_id() {
			this.getListDefects()
		},
	},
	methods: {
		async getLayoutList() {
			try {
				const parentId = this.$route.params.id
				const token = this.jwt

				const response = await httpServer.post(
					'/andon/getChildren_layouts',
					{ parent_id: parentId },
					{
						headers: {
							Authorization: `Bearer ${token}`,
						},
					}
				)

				this.layouts_list = response.data
			} catch (error) {
				console.log('FAILURE!!', error)
			}
		},
		async getControlPoinsByLayoutId() {
			try {
				const response = await httpServer.post(
					'/andon/getControlPoinsByLayoutId',
					{ id: this.layout_id },
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)

				this.control_points_list = response.data
			} catch (error) {
				console.log('FAILURE!!', error)
			}
		},

		async getListDefects() {
			try {
				const response = await httpServer.post(
					'/andon/getProblemListByArea',
					{
						point_id: this.area_id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				this.downtime_list = response.data
			} catch (error) {
				console.log('FAILURE!!', error)
			}
		},

		handleImageClick(event) {
			const rect = event.currentTarget.getBoundingClientRect()
			const xPercent = ((event.clientX - rect.left) / rect.width) * 100
			const yPercent = ((event.clientY - rect.top) / rect.height) * 100

			this.controlPointXPercent = Math.min(100, Math.max(0, Math.round(xPercent * 100) / 100))
			this.controlPointYPercent = Math.min(100, Math.max(0, Math.round(yPercent * 100) / 100))

			this.isDialogOpen = true
			this.getLayoutList() // инциализация функции запроса к API перечня лейаутов
		},

		// прокидывание событий в родительский компонент SettingUpInformation
		handleDialogChange(val) {
			this.internalStateAddDialog = val
			this.$emit('input', val)
		},
		completeAddControlPoints() {
			this.$emit('completeAddControlPoints')
			this.internalStateAddDialog = false
			this.$emit('input', false)
		},
		closeAddControlPoints() {
			this.$emit('closeAddControlPoints')
			this.internalStateAddDialog = false
			this.$emit('input', false)
		},
		closeDialog() {
			this.$emit('closeAddControlPoints')
			this.internalStateAddDialog = false
			this.$emit('input', false)

			// удаление отмечекнной контрольной точки если диалоговое окно закрыли
			this.controlPointXPercent = null
			this.controlPointYPercent = null
		},
		saveNewControlPoints(children_layout_id, area_id, title, problem) {
			this.$emit(
				'saveNewControlPoints',
				children_layout_id,
				this.controlPointXPercent,
				this.controlPointYPercent,
				area_id,
				title,
				problem
			)

			this.isDialogOpen = false
			// удаление отмечекнной контрольной точки если диалоговое окно закрыли
			this.controlPointXPercent = null
			this.controlPointYPercent = null
		},
	},
}
</script>

<style scoped>
#layout {
	width: 100%;
	height: 100vh;
	position: relative;
}

.layout-image-container {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	overflow: hidden;
}

.layout-image-main {
	width: 100%;
	height: 100%;
	/* fill (растяжение без crop/letterbox) — единый режим для всех 4 компонентов
	   с контрольными точками, чтобы x_percent/y_percent совпадали между редактором
	   и вьювером на любом соотношении сторон экрана */
	object-fit: fill;
	transition: opacity 0.3s ease-in-out;
	cursor: crosshair;
}

.selected-point {
	width: 14px;
	height: 14px;
	border-radius: 50%;
	background: #4caf50;
	border: 2px solid #fff;
	box-shadow: 0 0 4px rgba(0, 0, 0, 0.6);
	pointer-events: none;
}
</style>
