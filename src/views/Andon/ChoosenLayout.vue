<template>
	<div class="andon-fullscreen-wrapper">
		<div class="layout-wrapper">
			<img
				v-if="layoutImage"
				ref="layoutImg"
				:src="layoutImage"
				class="layout-image"
				@load="onImageLoad"
			/>

			<div class="points-overlay">
				<ControlPointMarker
					v-for="station in loader_stations_func"
					:key="station.id"
					:x-percent="station.x_percent"
					:y-percent="station.y_percent"
					class="station-layer"
				>
					<div class="station-content">
						<!-- Иконка со всплывающей подсказкой -->
						<div class="status-icon-wrapper">
							<v-tooltip bottom>
								<template v-slot:activator="{ on, attrs }">
									<img
										v-bind="attrs"
										v-on="on"
										:src="getIconSrc(station.color)"
										class="status-icon icon-red"
									/>
								</template>
								<span>{{ station.area_title }}</span>
							</v-tooltip>
						</div>

						<v-tooltip bottom v-if="station.color === 'red'">
							<template v-slot:activator="{ on, attrs }">
								<div
									class="problem-popup"
									:style="{ backgroundColor: station.color }"
									v-bind="attrs"
									v-on="on"
								>
							<div class="popup-content">
								<div class="marquee-wrapper">
									<div
										class="marquee-content"
										:class="{
											'marquee-animated': isMessageLong(station.message),
										}"
									>
										<span
											v-for="(slide, i) in station.message"
											:key="i"
											class="marquee-item"
										>
											{{ slide }}
										</span>
									</div>
								</div>
								<div class="downtime-static">
									{{
										Math.floor(
											(new Date() - new Date(station.start_problem)) / 60000
										)
									}}
									мин.
								</div>
							</div>
								</div>
							</template>
							<span>
								{{ station.area_title }}: {{ formatStationMessage(station.message) }}
							</span>
						</v-tooltip>
					</div>
				</ControlPointMarker>
			</div>
		</div>

		<template v-if="isForkliftUser">
			<div @click="fork_lift = true" class="forklift-circle">
				<v-icon color="white" size="42">mdi-forklift</v-icon>
			</div>

			<v-dialog v-model="fork_lift" max-width="720">
				<v-card class="forklift-dialog" elevation="24">
					<div class="forklift-dialog__header">
						<div>
							<div class="forklift-dialog__eyebrow">Погрузчик</div>
							<div class="forklift-dialog__title">Печать штрихкода линии</div>
						</div>
						<v-btn icon color="#5f6b7a" @click="fork_lift = false">
							<v-icon>mdi-close</v-icon>
						</v-btn>
					</div>

					<div class="forklift-dialog__body">
						<v-autocomplete
							:items="model_info1"
							item-text="materialoldid"
							item-value="materialoldid"
							:search-input.sync="some_article"
							:loading="isArticleLoading"
							label="Артикль"
							placeholder="Введите минимум 4 символа"
							prepend-inner-icon="mdi-barcode-scan"
							:hide-no-data="true"
							outlined
							dense
							clearable
							hide-details="auto"
							@change="open_main"
						/>

						<div v-if="showInitialArticleHint" class="forklift-hint">
							Начните вводить артикль
						</div>

						<div
							v-if="hasForkliftLines && selectedMaterialName"
							class="forklift-material"
						>
							<div class="forklift-material__label">Материал</div>
							<div class="forklift-material__name">
								{{ selectedMaterialName }}
							</div>
						</div>

						<div v-if="hasForkliftLines" class="forklift-section">
							<div class="forklift-section__title">Выберите производственную линию</div>
							<div class="forklift-lines">
								<v-btn
									v-for="(item, index) in model_info1"
									:key="index"
									class="forklift-line"
									color="#1f4fd8"
									depressed
									@click="open_shcode(item.qr_data)"
								>
									<v-icon left size="18">mdi-factory</v-icon>
									{{ item.productionline }}
								</v-btn>
							</div>
						</div>

						<div
							v-if="articleSearched && !hasForkliftLines"
							class="forklift-empty"
						>
							<div>{{ apiEmptyStateTitle }}</div>
							<span>{{ apiEmptyStateMessage }}</span>
						</div>

						<div v-if="shcode" class="forklift-barcode">
							<div class="forklift-barcode__title">Штрихкод</div>
							<div class="forklift-barcode__canvas">
								<VueBarcode :value="text_code" format="CODE39">
									Не удалось отрисовать
								</VueBarcode>
							</div>
						</div>
					</div>
				</v-card>
			</v-dialog>
		</template>

		<v-btn
			class="back-button"
			fab
			dark
			small
			color="#2d2d2d"
			@click="$router.go(-1)"
		>
			<v-icon>mdi-arrow-left</v-icon>
		</v-btn>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import VueBarcode from "vue-barcode"
import ControlPointMarker from "@/components/layoutInterface/ControlPointMarker.vue"
import { baseUri } from "@/config/appEnv"

export default {
	name: "ChoosenLayout",
	components: {
		VueBarcode,
		ControlPointMarker,
	},
	data() {
		return {
			fork_lift: false,
			shcode: false,
			model_info1: [],
			some_article: "",
			text_code: "",
			articleSearched: false,
			isArticleLoading: false,
			apiEmptyStateTitle: "Линий нет",
			apiEmptyStateMessage:
				"Для указанного артикула производственные линии не найдены.",
			articleSearchTimeoutId: null,
			filename: null,
			layoutImage: null,
			layoutImageSmall: null,
			layoutImageMedium: null,
			layoutImageOriginal: null,
			isImageLoaded: false,
			loader_stations: [],
			pollTimeoutId: null,
			isActive: true,
			abortController: null,
			audios: [
				{
					name: "Аудио 1",
					src: require("../../../public/sound-project/sound1.mp3"),
				},
				{
					name: "Аудио 2",
					src: require("../../../public/sound-project/sound2.mp3"),
				},
				{
					name: "Аудио 3",
					src: require("../../../public/sound-project/sound3.mp3"),
				},
				{
					name: "Аудио 4",
					src: require("../../../public/sound-project/sound4.mp3"),
				},
				{
					name: "Аудио 5",
					src: require("../../../public/sound-project/sound5.mp3"),
				},
			],
		}
	},
	computed: {
		isForkliftUser() {
			const fullname =
				this.$store.getters["auth/fullname"] ||
				this.$store.getters.fullname ||
				localStorage.getItem("fullname") ||
				""
			return fullname.toLowerCase().includes("погрузчик")
		},
		routeName() {
			return this.$route.name
		},
		loader_stations_func() {
			// точки без x_percent/y_percent (ещё не забэкфилены из старого block) не рендерим
			return this.loader_stations.filter(
				station => station.x_percent != null && station.y_percent != null
			)
		},
		selectedMaterialName() {
			return this.model_info1[0]?.materialname || ""
		},
		normalizedArticle() {
			return (this.some_article || "").trim()
		},
		showInitialArticleHint() {
			return (
				!this.articleSearched &&
				!this.isArticleLoading &&
				this.normalizedArticle.length > 0 &&
				this.normalizedArticle.length <= 3
			)
		},
		hasForkliftLines() {
			return this.model_info1.length > 0
		},
	},
	watch: {
		some_article(value) {
			if (!value || value.length <= 3) {
				if (this.articleSearchTimeoutId) {
					clearTimeout(this.articleSearchTimeoutId)
					this.articleSearchTimeoutId = null
				}
				this.model_info1 = []
				this.shcode = false
				this.articleSearched = false
				this.isArticleLoading = false
				this.apiEmptyStateTitle = "Линий нет"
				this.apiEmptyStateMessage =
					"Для указанного артикула производственные линии не найдены."
				return
			}

			if (this.articleSearchTimeoutId) clearTimeout(this.articleSearchTimeoutId)
			this.articleSearchTimeoutId = setTimeout(() => {
				this.open_main()
			}, 300)
		},
	},
	mounted() {
		document.body.classList.add("andon-no-scroll")
		this.getLayoutImage()
		this.getButtonsListByProduction()
	},
	beforeDestroy() {
		document.body.classList.remove("andon-no-scroll")
		this.isActive = false
		if (this.pollTimeoutId) clearTimeout(this.pollTimeoutId)
		if (this.articleSearchTimeoutId) clearTimeout(this.articleSearchTimeoutId)
		if (this.abortController) this.abortController.abort()
	},
	methods: {
		normalizeForkliftResponse(payload) {
			const rows = Array.isArray(payload) ? payload : []
			const firstProductionLine = String(rows[0]?.productionline || "").trim()
			if (
				rows.length === 1 &&
				firstProductionLine &&
				firstProductionLine.toLowerCase() === "линий нет"
			) {
				return {
					lines: [],
					title: firstProductionLine,
					message: "Для указанного артикула производственные линии не найдены.",
				}
			}

			return {
				lines: rows
					.filter(item => item?.productionline)
					.map(item => ({
						...item,
						qr_data: item?.qr_data || item?.pashamoget || "",
					})),
				title: "Линий нет",
				message: "Для указанного артикула производственные линии не найдены.",
			}
		},
		open_main() {
			const materialoldid = this.normalizedArticle
			if (materialoldid.length <= 3) return

			this.isArticleLoading = true
			httpServer
				.post("/andon/getLineNameToMaterialoldid", { materialoldid })
				.then(response => {
					const normalizedResponse = this.normalizeForkliftResponse(
						response.data
					)
					this.model_info1 = normalizedResponse.lines
					this.apiEmptyStateTitle = normalizedResponse.title
					this.apiEmptyStateMessage = normalizedResponse.message
					this.articleSearched = true
					this.shcode = false
				})
				.catch(err => {
					console.error("getLineNameToMaterialoldid failed:", err)
					this.model_info1 = []
					this.apiEmptyStateTitle = "Ошибка загрузки"
					this.apiEmptyStateMessage =
						"Не удалось получить производственные линии для указанного артикула."
					this.articleSearched = true
					this.shcode = false
				})
				.finally(() => {
					this.isArticleLoading = false
				})
		},
		open_shcode(qrData) {
			this.text_code = qrData || ""
			this.shcode = Boolean(this.text_code)
		},
		boardImageSrc(image, size = "small") {
			const baseUrl = baseUri
			if (image.startsWith("http")) return image
			const filename = image.includes("/images/")
				? image.split("/images/")[1]
				: image
			return `${baseUrl}/api/files/images/layouts/${filename}?size=${size}`
		},
		async getLayoutImage() {
			if (this.routeName === "ChoosenLayout") {
				try {
					const res = await httpServer.post("/andon/getLayoutById", {
						id: this.$route.params.id,
					})
					const filename = res.data.image
					this.filename = filename
					this.layoutImage = this.boardImageSrc(filename, "original")
				} catch (error) {
					console.error("Ошибка загрузки изображения:", error)
				}
			}
		},
		onImageLoad() {
			this.isImageLoaded = true
			this.$nextTick(() => {})
		},

		getButtonsListByProduction() {
			if (this.routeName === "ChoosenLayout" && this.isActive) {
				if (this.abortController) this.abortController.abort()
				this.abortController = new AbortController()
				httpServer
					.post(
						"/andon/getControlPoinsByLayoutIdWithColor",
						{ id: this.$route.params.id },
						{
							headers: { Authorization: "Bearer " + localStorage.jwt },
							signal: this.abortController.signal,
						}
					)
					.then(response => {
						this.loader_stations = response.data
						if (this.loader_stations.some(s => s.color === "red"))
							this.soundClick()
					})
					.catch(e => {
						if (!["CanceledError", "AbortError"].includes(e?.name)) {
							console.log("Ошибка сервера: ", e)
						}
					})
					.finally(() => {
						if (this.isActive) {
							this.pollTimeoutId = setTimeout(() => {
								if (this.isActive) this.getButtonsListByProduction()
							}, 10000)
						}
					})
			}
		},
		soundClick() {
			this.loader_stations.forEach(station => {
				station.melodu?.forEach(melodyName => {
					const audioItem = this.audios.find(a => a.name === melodyName)
					if (audioItem) {
						const audio = new Audio(audioItem.src)
						audio.play().catch(e => console.warn("Audio play failed:", e))
					}
				})
			})
		},
		getIconSrc(color) {
			return (
				{
					red: require("../../../public/Red.gif"),
					green: require("../../../public/Green.gif"),
					orange: require("../../../public/Orange.gif"),
					grey: require("../../../public/Gray.gif"),
				}[color] || require("../../../public/Green.gif")
			)
		},

		isMessageLong(message, threshold = 20) {
			let text = Array.isArray(message) ? message.join(" • ") : message
			return (text?.length || 0) > threshold
		},
		formatStationMessage(message) {
			if (Array.isArray(message)) return message.filter(Boolean).join(" • ")
			return message || ""
		},
	},
}
</script>

<style scoped>
.andon-fullscreen-wrapper {
	position: fixed;
	top: 0;
	left: 0;
	width: 100vw;
	height: 100vh;

	overflow: hidden;
	background: #000;
	display: flex;
	justify-content: center;
	align-items: center;
}

.layout-wrapper {
	position: relative;
	width: 100%;
	height: 100%;
	display: flex;
	justify-content: center;
	align-items: center;
}

.layout-image {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	top: 0;
	height: 100vh;
	width: 100%;
	/* fill (растяжение без crop/letterbox) — единый режим для всех 4 компонентов
	   с контрольными точками, чтобы x_percent/y_percent совпадали между редактором
	   и вьювером на любом соотношении сторон экрана */
	object-fit: fill;
}

.points-overlay {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	pointer-events: auto;
}

.station-layer:hover {
	z-index: 1000;
}

.station-content {
	position: relative;
	display: inline-block;
}

.problem-popup {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 110px;
	height: auto;
	min-height: 30px;
	background-color: red;
	color: white;
	border-radius: 4px;
	padding: 3px;
	z-index: 10;
	overflow: hidden;
	font-size: 10px;
	font-weight: bold;
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
	text-align: center;
	white-space: nowrap;
	opacity: 0.7;
	transition: opacity 0.2s ease, width 0.2s ease, transform 0.2s ease;
}

.problem-popup:hover {
	opacity: 1;
	width: 130px;
	transform: translate(-50%, -50%) scale(1.02);
	z-index: 1500;
}

.popup-content {
	width: 100%;
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.marquee-wrapper {
	width: 100%;
	height: 18px;
	overflow: hidden;
	position: relative;
}

.marquee-content {
	position: absolute;
	top: 0;
	left: 50%;
	transform: translateX(-50%);
	white-space: nowrap;
	max-width: 100%;
	overflow: hidden;
	text-overflow: ellipsis;
}

.marquee-content.marquee-animated {
	left: 100%;
	animation: marquee 15s linear infinite;
}

.marquee-item {
	display: inline;
	margin-right: 0;
}

.downtime-static {
	font-size: 10px;
	font-weight: bold;
	text-align: center;
	width: 100%;
	white-space: nowrap;
}

@keyframes marquee {
	0% {
		transform: translateX(0);
	}
	100% {
		transform: translateX(-100%);
	}
}

.popup-slide {
	display: none;
}
.popup-slide:first-child {
	display: block;
}

@keyframes slidePopup {
	0%,
	49.9% {
		display: block;
	}
	50%,
	100% {
		display: none;
	}
}

.status-icon-wrapper {
	position: relative;
	z-index: 5;
	pointer-events: auto;
}

.status-icon {
	display: block;
}

.icon-red {
	width: 35px;
	height: 35px;
}
.icon-green,
.icon-orange {
	width: 35px;
	height: 35px;
}

.back-button {
	position: absolute;
	top: 20px;
	left: 20px;
	z-index: 9999;
}

.forklift-circle {
	position: absolute;
	right: 15px;
	bottom: 15px;
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 9999;
	width: 75px;
	height: 75px;
	background: #1a237e;
	border-radius: 50px;
	cursor: pointer;
}

.forklift-dialog {
	overflow: hidden;
	border-radius: 18px;
	background: #f7f9fc;
}

.forklift-dialog__header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 22px 26px;
	background: linear-gradient(135deg, #eef4ff 0%, #ffffff 58%, #f3f6fb 100%);
	border-bottom: 1px solid #e4e9f2;
}

.forklift-dialog__eyebrow {
	margin-bottom: 4px;
	color: #1f4fd8;
	font-size: 12px;
	font-weight: 700;
	letter-spacing: 0.08em;
	text-transform: uppercase;
}

.forklift-dialog__title {
	color: #1d2530;
	font-size: 22px;
	font-weight: 700;
	line-height: 1.25;
}

.forklift-dialog__body {
	display: flex;
	flex-direction: column;
	gap: 18px;
	padding: 24px 26px 26px;
}

.forklift-hint {
	margin-top: -10px;
	padding: 10px 14px;
	border-radius: 10px;
	background: #ffffff;
	color: #667085;
	font-size: 13px;
	font-weight: 500;
}

.forklift-material {
	padding: 14px 16px;
	border: 1px solid #dfe6f1;
	border-radius: 14px;
	background: #ffffff;
	box-shadow: 0 8px 24px rgba(31, 79, 216, 0.06);
}

.forklift-material__label,
.forklift-section__title,
.forklift-barcode__title {
	margin-bottom: 6px;
	color: #667085;
	font-size: 12px;
	font-weight: 700;
	letter-spacing: 0.06em;
	text-transform: uppercase;
}

.forklift-material__name {
	color: #1d2530;
	font-size: 16px;
	font-weight: 600;
	line-height: 1.35;
}

.forklift-section {
	padding: 16px;
	border-radius: 14px;
	background: #edf3ff;
}

.forklift-lines {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
}

.forklift-line {
	min-width: 116px;
	border-radius: 10px;
	color: #ffffff;
	font-weight: 700;
	letter-spacing: 0.02em;
	text-transform: none;
}

.forklift-empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
	padding: 24px 16px;
	border: 1px dashed #c7d0df;
	border-radius: 14px;
	background: #ffffff;
	color: #344054;
	font-weight: 700;
	text-align: center;
}

.forklift-empty span {
	color: #7b8494;
	font-size: 13px;
	font-weight: 500;
}

.forklift-barcode {
	padding: 16px;
	border: 1px solid #dfe6f1;
	border-radius: 14px;
	background: #ffffff;
	box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
}

.forklift-barcode__canvas {
	display: flex;
	justify-content: center;
	overflow-x: auto;
	padding: 14px;
	border-radius: 10px;
	background: #ffffff;
}

.forklift-barcode__canvas::v-deep svg {
	max-width: 100%;
}
</style>
