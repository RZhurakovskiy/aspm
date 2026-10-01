<template>
	<div>
		<div class="toolbar-overlay">
			<v-btn
				dark
				small
				class="mx-2 toolbar-btn toolbar-btn--cancel"
				@click="$router.push(`/LayoutsList/ControlPoints/${$route.params.id}`)"
				>ОТМЕНА</v-btn
			>
			<v-btn
				dark
				small
				class="mx-2 toolbar-btn toolbar-btn--confirm"
				:style="{ backgroundColor: accentBackground }"
				@click="openDialog()"
				>ПОДТВЕРДИТЬ</v-btn
			>

			<DialogAddControlPoints
				:block_image.sync="block_image"
				:dialog.sync="dialog"
				:control_point_title.sync="control_point_title"
				:production_list.sync="production_list"
				:production_id.sync="production_id"
				:production_lines_list.sync="production_lines_list"
				:production_areas_list.sync="production_areas_list"
				:line_id.sync="line_id"
				:area_id.sync="area_id"
				:saving="savingControlPoint"
				@choose_image="choose_image"
				@confirm_complete="confirm_complete"
			/>
		</div>

		<div id="layout" class="text-left">
			<div class="layout-image-container">
				<img
					:src="layoutImage"
					alt="Layout"
					class="layout-image-main"
					@load="onImageLoad"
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
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import DialogAddControlPoints from "@/components/layoutInterface/DialogAddControlPoints.vue"
import ControlPointMarker from "@/components/layoutInterface/ControlPointMarker.vue"
import { accentBackground } from "@/constans/colors.js"
import { baseUri } from "@/config/appEnv"

export default {
	name: "LayoutInterface",
	components: {
		DialogAddControlPoints,
		ControlPointMarker,
	},
	mixins: [],
	props: {},
	data() {
		return {
			accentBackground,
			control_point_title: "",
			status: true,

			controlPointXPercent: null,
			controlPointYPercent: null,

			control_point_image: "",
			fullname: "",
			block_image: [{ color: "" }, { color: "" }, { color: "" }, { color: "" }],
			role: "",

			// Переменные, передаваемые через props
			production_list: [],
			production_id: 0,
			production_lines_list: [],
			line_id: 0,
			area_id: 0,
			dialog: false,
			production_areas_list: [],
			interfaceNumber: 3,

			// Изображение
			filename: null,
			layoutImage: null,
			layoutImageSmall: null,
			layoutImageMedium: null,
			layoutImageOriginal: null,
			isImageLoaded: false,
			savingControlPoint: false,
		}
	},
	computed: {
		hasSelectedPosition() {
			return this.controlPointXPercent !== null && this.controlPointYPercent !== null
		},
	},
	watch: {
		production_id() {
			this.getProductionLinesMaitanence()
		},
		line_id() {
			this.getProductionAreasMaitanence()
		},
	},
	mounted() {
		this.getLayoutImage()
	},
	methods: {
		getProductionListMaitanence() {
			httpServer
				.post("/maitanence/get_productions_maitanence", {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(response => {
					this.production_list = response.data
				})
		},
		getProductionLinesMaitanence() {
			httpServer
				.post(
					"/maitanence/get_production_lines_maitanence",
					{
						id: this.production_id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.production_lines_list = response.data
				})
		},
		getProductionAreasMaitanence() {
			httpServer
				.post(
					"/maitanence/get_production_areas_maitanence",
					{
						id: this.line_id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.production_areas_list = response.data
				})
		},

		async getLayoutImage() {
			try {
				const res = await httpServer.post("/andon/getLayoutById", {
					id: this.$route.params.id,
				})

				const filename = res.data.image
				this.filename = filename

				const baseUrl = baseUri
				this.layoutImageSmall = `${baseUrl}/api/files/images/layouts/${filename}?size=small`
				this.layoutImage = this.layoutImageSmall

				this.loadNextImage(this.layoutImageSmall, "medium")
			} catch (error) {
				console.error("Ошибка загрузки изображения:", error)
			}
		},

		loadNextImage(src, nextSize) {
			const img = new Image()
			img.src = src

			img.onload = () => {
				if (nextSize === "medium") {
					const baseUrl = baseUri
					this.layoutImageMedium = `${baseUrl}/api/files/images/layouts/${this.filename}?size=medium`
					this.layoutImage = this.layoutImageMedium
					this.loadNextImage(this.layoutImageMedium, "original")
				} else if (nextSize === "original") {
					const baseUrl = baseUri
					this.layoutImageOriginal = `${baseUrl}/api/files/images/layouts/${this.filename}?size=original`
					this.layoutImage = this.layoutImageOriginal
				}
			}

			img.onerror = () => {
				if (nextSize === "medium") {
					this.layoutImageMedium = null
					const baseUrl = baseUri
					this.layoutImageOriginal = `${baseUrl}/api/files/images/layouts/${this.filename}?size=original`
					this.layoutImage = this.layoutImageOriginal
				}
			}
		},

		onImageLoad() {
			this.isImageLoaded = true
		},

		handleImageClick(event) {
			const rect = event.currentTarget.getBoundingClientRect()
			const xPercent = ((event.clientX - rect.left) / rect.width) * 100
			const yPercent = ((event.clientY - rect.top) / rect.height) * 100

			this.controlPointXPercent = Math.min(100, Math.max(0, Math.round(xPercent * 100) / 100))
			this.controlPointYPercent = Math.min(100, Math.max(0, Math.round(yPercent * 100) / 100))
		},
		confirm_complete(control_point_title, area_id) {
			if (this.savingControlPoint) return
			if (!control_point_title || !String(control_point_title).trim()) {
				this.$toast.error("Введите название контрольной точки")
				return
			}
			this.savingControlPoint = true
			httpServer
				.post(
					"/Andon/saveNewcontrolPoint",
					{
						area_title: control_point_title,
						x_percent: this.controlPointXPercent,
						y_percent: this.controlPointYPercent,
						layout_id: this.$route.params.id,
						structure_area: area_id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.message = response.data.message
					this.control_point_title = ""
					this.controlPointXPercent = null
					this.controlPointYPercent = null
					this.$toast.success("Контрольная точка добавлена")
					this.$router.push({
						name: "ControlPoints",
						params: {
							id: this.$route.params.id,
						},
					})
				})
				.catch(() => {
					// диалог и введённое остаются, можно повторить
					this.$toast.error("Не удалось добавить контрольную точку. Попробуйте ещё раз")
				})
				.finally(() => {
					this.savingControlPoint = false
				})
		},
		choose_image(image, index) {
			this.control_point_image = image
			this.block_image.forEach(elem => {
				elem.color = ""
			})
			this.block_image[index].color = "#CFD8DC"
		},
		openDialog() {
			if (!this.hasSelectedPosition) {
				this.$toast.error("Сначала укажите положение точки на схеме")
				return
			}
			this.dialog = true
			this.getProductionListMaitanence()
		},
	},
}
</script>

<style>
.toolbar-overlay {
	position: fixed;
	top: 16px;
	left: 0;
	right: 0;
	z-index: 210;
	display: flex;
	justify-content: center;
}

.toolbar-btn {
	font-weight: 700;
	letter-spacing: 0.03em;
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45) !important;
}

.toolbar-btn--cancel {
	background-color: rgba(30, 30, 30, 0.6) !important;
	backdrop-filter: blur(4px);
}

.toolbar-btn--confirm {
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.15) inset !important;
}

#layout {
	width: 100vw;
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
	width: 20px;
	height: 20px;
	border-radius: 50%;
	background: #4caf50;
	border: 2px solid #fff;
	box-shadow: 0 0 4px rgba(0, 0, 0, 0.6);
	pointer-events: none;
}
</style>
