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
							<img v-if="imageUrl" :src="imageUrl" class="layout-image-main" />
						</div>

						<div
							style="
								position: absolute;
								left: 0;
								right: 0;
								top: 7%;
								bottom: 0;
								width: 100%;
								height: 100%;
							"
						>
							<div
								v-for="(elem, value) in arr"
								:key="value"
								class="hover-class"
								style="
									position: relative;
									width: 1.25%;
									height: 2.5%;
									display: inline-flex;
									border-radius: 50%;
								"
								:style="{ background: elem.color, border: elem.border }"
								@click="click(value)"
							></div>
						</div>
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
export default {
	components: {
		CompleteAddingСontrolPointsModal,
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
			arr: [],

			qntX: 80,
			qntY: 40,
			sizeX: 0,
			sizeY: 0,
			allQnt: 0,
			dialog: false,
			control_point_title: '',
			control_point_block: 0,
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
	mounted() {
		this.initializeGrid()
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
		initializeGrid() {
			this.sizeX = 100 / this.qntX
			this.sizeY = 100 / this.qntY
			this.allQnt = this.qntX * this.qntY

			this.arr = Array.from({ length: this.allQnt }, (_, index) => ({
				id: index + 1,
				cell: '1',
				color: '',
				border: '1px solid rgba(0 0 0 / 0.05)',
			}))
		},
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

		click(value) {
			this.arr.forEach((elem, index) => {
				if (index === value) {
					if (elem.cell === '1') {
						this.isDialogOpen = true
						elem.cell = '2'
						elem.color = 'green'
					}
				} else if (elem.cell === '2') {
					elem.cell = '1'
					elem.color = ''
				}
			})

			this.control_point_block = value

			this.getLayoutList() // инциализация функции запроса к API перечня лэйаутов
		},

		// прокидывание событий в родительский компонент SettingUpInformation
		handleDialogChange(val) {
			this.internalStateAddDialog = val
			this.$emit('input', val)
		},
		completeAddControlPoints() {
			this.$emit('completeAddControlPoints', this.arr)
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
			this.arr.forEach(point => {
				if (point.cell === '2') {
					point.cell = 1
					point.color = ''
				}
			})
			this.control_point_block = 0
		},
		saveNewControlPoints(children_layout_id, area_id, title, problem) {
			this.$emit(
				'saveNewControlPoints',
				children_layout_id,
				this.control_point_block,
				area_id,
				title,
				problem
			)

			this.isDialogOpen = false
			// удаление отмечекнной контрольной точки если диалоговое окно закрыли
			this.arr.forEach(point => {
				if (point.cell === '2') {
					point.cell = 1
					point.color = ''
				}
			})
			this.control_point_block = 0
		},
	},
}
</script>

<style scoped>
.hover-class:hover {
	cursor: pointer;
}

.hover-class {
	z-index: 2;
}

#layout {
	width: 100%;
	height: 100vh;
	position: relative;
}

.layout-image-container {
	position: absolute;
	top: 0;
	width: 100%;
	height: 100%;
	overflow: hidden;
}

.layout-image-main {
	width: 100%;
	height: 100%;
	transition: opacity 0.3s ease-in-out;
}
</style>
