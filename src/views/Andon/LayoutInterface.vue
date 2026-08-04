<template>
	<div>
		<div style="position: fixed; bottom: 1%; z-index: 200">
			<v-btn text @click="openPdf" small>
				<v-icon>mdi-help-box-multiple</v-icon>
			</v-btn>
		</div>

		<div class="pa-5">
			<v-row>
				<v-spacer></v-spacer>
				<v-col cols="2">
					<v-btn
						dark
						large
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="
							$router.push(`/LayoutsList/ControlPoints/${$route.params.id}`)
						"
						>ОТМЕНА</v-btn
					>
				</v-col>
				<v-col cols="2">
					<v-btn
						class="text-right"
						:style="{ backgroundColor: accentBackground }"
						dark
						large
						@click="openDialog()"
						width="150"
						>ПОДТВЕРДИТЬ</v-btn
					>
				</v-col>
				<v-spacer></v-spacer>
			</v-row>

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
				/>
			</div>

			<div
				v-if="isImageLoaded"
				style="position: absolute; width: 100%; height: 100%"
			>
				<div
					v-for="(elem, value) in arr"
					:key="value"
					class="hover-class"
					style="
						position: relative;
						width: 2.5%;
						height: 5%;
						display: inline-flex;
						border-radius: 50%;
					"
					:style="{ background: elem.color }"
					@click="click(value)"
				></div>
			</div>
		</div>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import DialogAddControlPoints from "@/components/layoutInterface/DialogAddControlPoints.vue"
import { accentBackground, buttonCanselBackground } from "@/constans/colors.js"
import { baseUri } from "@/config/appEnv"

export default {
	name: "LayoutInterface",
	components: {
		DialogAddControlPoints,
	},
	mixins: [],
	props: {},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			control_point_title: "",
			gridData: [],
			status: true,
			arr: [],
			qntX: 40,
			qntY: 20,
			sizeX: 0,
			sizeY: 0,
			allQnt: 0,

			control_point_block: 0,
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
		}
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
		this.sizeX = 100 / this.qntX
		this.sizeY = 100 / this.qntY
		this.allQnt = this.qntX * this.qntY
		for (let i = 1; i < this.allQnt + 1; i++) {
			this.arr.push({
				id: i,
				cell: "1",
				color: "",
			})
		}
		this.getLayoutImage()
	},
	methods: {
		openPdf() {
			window.open("/instruction/add-control-points.pdf", "_blank")
		},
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

		click(value) {
			this.arr.forEach((elem, index) => {
				if (index === value) {
					if (elem.cell === "2") {
						elem.color = ""
						elem.cell = "1"
					} else if (elem.cell === "1") {
						elem.cell = "2"
						elem.color = "green"
					}
				} else if (elem.cell === "2") {
					elem.cell = "1"
					elem.color = ""
				}
			})
			this.control_point_block = value
		},
		confirm_complete(control_point_title, area_id) {
			httpServer
				.post(
					"/Andon/saveNewcontrolPoint",
					{
						area_title: control_point_title,
						block: this.control_point_block,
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
					this.control_point_block = 0
					this.$router.push({
						name: "ControlPoints",
						params: {
							id: this.$route.params.id,
						},
					})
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
			this.dialog = true
			this.getProductionListMaitanence()
		},
	},
}
</script>

<style>
#layout {
	width: 100vw;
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
	object-fit: cover;
	transition: opacity 0.3s ease-in-out;
}

.hover-class:hover {
	cursor: pointer;
}

.hover-class {
	z-index: 2;
}
</style>
