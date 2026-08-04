<template>
	<div class="andon-fullscreen-wrapper">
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

		<div class="layout-wrapper">
			<img
				v-if="layoutImage"
				ref="layoutImg"
				:src="layoutImage"
				alt="Layout"
				class="layout-image"
				@load="onImageLoad"
			/>

			<div class="block-overlay">
				<div
					v-for="(block, index) in arr"
					:key="index"
					class="grid-cell"
					:style="{
						width: `${100 / qntX}%`,
						height: `${100 / qntY}%`,
						display: 'inline-flex',
					}"
				>
					<div
						v-for="(station, station_index) in loader_stations_func"
						:key="station_index"
					>
						<div
							v-if="index === station.block && station.color === 'red'"
							class="problem-popup"
							:style="{ backgroundColor: station.color }"
						>
							<div class="popup-content">
								<div class="marquee-wrapper">
									<div class="marquee-content">
										<span class="marquee-item">
											{{ formatStationMessage(station.message) }}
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

						<div v-if="index === station.block && station.color === 'red'">
							<v-tooltip bottom>
								<template v-slot:activator="{ on, attrs }">
									<v-img
										v-bind="attrs"
										v-on="on"
										:src="require('../../../public/Red.gif')"
										class="status-icon icon-red"
									/>
								</template>
								<span>
									{{ station.area_title }}:
									{{ formatStationMessage(station.message) }}
								</span>
							</v-tooltip>
						</div>

						<div v-if="index === station.block && station.color === 'green'">
							<v-tooltip bottom>
								<template v-slot:activator="{ on, attrs }">
									<v-img
										v-bind="attrs"
										v-on="on"
										src="../../../public/Green.gif"
										class="status-icon icon-green"
									/>
								</template>
								<span>{{ station.title }}</span>
							</v-tooltip>
						</div>

						<div v-if="index === station.block && station.color === 'orange'">
							<v-tooltip bottom>
								<template v-slot:activator="{ on, attrs }">
									<v-img
										v-bind="attrs"
										v-on="on"
										:src="require('../../../public/Orange.gif')"
										class="status-icon icon-orange"
									/>
								</template>
								<span>{{ station.title }}</span>
							</v-tooltip>
						</div>

						<div v-if="index === station.block && station.color === 'grey'">
							<v-tooltip bottom>
								<template v-slot:activator="{ on, attrs }">
									<v-img
										v-bind="attrs"
										v-on="on"
										:src="require('../../../public/Gray.gif')"
										class="status-icon icon-orange"
									/>
								</template>
								<span>{{ station.title }}</span>
							</v-tooltip>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import { baseUri } from "@/config/appEnv"

export default {
	name: "CustomChoosenLayout",
	data() {
		return {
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
			arr: [],
			qntX: 80, // ← можно менять
			qntY: 40, // ← можно менять
			allQnt: 0,
		}
	},
	computed: {
		routeName() {
			return this.$route.name
		},
		loader_stations_func() {
			return this.loader_stations
		},
	},
	mounted() {
		document.body.classList.add("andon-no-scroll")
		this.initializeGrid()
		this.getLayoutImage()
		this.getButtonsListByProduction()
	},
	beforeDestroy() {
		document.body.classList.remove("andon-no-scroll")
		this.isActive = false
		if (this.pollTimeoutId) clearTimeout(this.pollTimeoutId)
		if (this.abortController) this.abortController.abort()
	},
	methods: {
		boardImageSrc(image, size = "small") {
			const baseUrl = baseUri
			if (image.startsWith("http")) return image
			let filename = image
			if (image.includes("/images/")) {
				filename = image.split("/images/")[1]
			}
			return `${baseUrl}/api/files/images/layouts/${filename}?size=${size}`
		},

		initializeGrid() {
			this.allQnt = this.qntX * this.qntY
			this.arr = Array.from({ length: this.allQnt }, (_, index) => ({
				id: index + 1,
				cell: "1",
				color: "",
			}))
		},

		async getLayoutImage() {
			if (this.routeName === "CustomChoosenLayout") {
				try {
					const res = await httpServer.post("/andon/getImageGroup", {
						id: this.$route.params.id,
					})
					const filename = res.data.path
					this.filename = filename
					this.layoutImageSmall = this.boardImageSrc(filename, "small")
					this.layoutImage = this.layoutImageSmall
					this.loadNextImage(this.layoutImageSmall, "medium")
				} catch (error) {
					console.error("Ошибка загрузки изображения:", error)
				}
			}
		},

		loadNextImage(src, nextSize) {
			const img = new Image()
			img.src = src
			img.onload = () => {
				if (nextSize === "medium") {
					this.layoutImageMedium = this.boardImageSrc(this.filename, "medium")
					this.layoutImage = this.layoutImageMedium
					this.loadNextImage(this.layoutImageMedium, "original")
				} else if (nextSize === "original") {
					this.layoutImageOriginal = this.boardImageSrc(
						this.filename,
						"original"
					)
					this.layoutImage = this.layoutImageOriginal
				}
			}
			img.onerror = () => {
				if (nextSize === "medium") {
					this.layoutImageMedium = null
					this.loadNextImage(
						this.boardImageSrc(this.filename, "original"),
						"original"
					)
				} else {
					console.error("Не удалось загрузить изображение")
				}
			}
		},

		onImageLoad() {
			this.isImageLoaded = true
		},

		getButtonsListByProduction() {
			if (this.routeName === "CustomChoosenLayout" && this.isActive) {
				if (this.abortController) this.abortController.abort()
				this.abortController = new AbortController()

				httpServer
					.post(
						"/andon/getControlPoinsByLayoutIdWithColor_parent",
						{ id: this.$route.params.id },
						{
							headers: { Authorization: "Bearer " + localStorage.jwt },
							signal: this.abortController.signal,
						}
					)
					.then(response => {
						this.loader_stations = response.data
						const hasRed = this.loader_stations.some(s => s.color === "red")
						if (hasRed) this.soundClick()
					})
					.catch(e => {
						if (!["CanceledError", "AbortError"].includes(e?.name)) {
							console.log(e)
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
				station.melodu.forEach(melodyName => {
					const audioItem = this.audios.find(a => a.name === melodyName)
					if (audioItem) {
						const audio = new Audio(audioItem.src)
						audio.play().catch(e => console.warn("Audio play failed:", e))
					}
				})
			})
		},
		isMessageLong(message, threshold = 20) {
			const text = Array.isArray(message)
				? message.join(" ")
				: String(message || "")
			return text.length > threshold
		},
		formatStationMessage(message) {
			if (Array.isArray(message)) return message.filter(Boolean).join(" • ")
			return String(message || "")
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
	left: -10px;
	right: 0;
	bottom: 0;
	top: 0;
	height: 100vh;
	width: 100%;
}

.block-overlay {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
	overflow: visible;
}

.grid-cell {
	position: relative;
	display: inline-flex;
	width: calc(100% / var(--qntX));
	height: calc(100% / var(--qntY));
	overflow: visible;
}

.problem-popup {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 110px;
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
	pointer-events: auto;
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

/* Иконки */
.status-icon {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	z-index: 5;
	pointer-events: all;
}

.icon-red {
	width: 40px !important;
	height: 40px !important;
}
.icon-green,
.icon-orange {
	width: 30px !important;
	height: 30px !important;
}

.back-button {
	position: absolute;
	top: 20px;
	left: 20px;
	z-index: 9999;
}
</style>
