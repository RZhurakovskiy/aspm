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

		<v-btn
			v-if="canEditPositions"
			class="edit-mode-button"
			fab
			dark
			small
			:loading="isSavingPositions"
			:disabled="isSavingPositions"
			:color="isEditMode ? accentBackground : '#2d2d2d'"
			@click="toggleEditMode"
		>
			<v-icon>{{ isEditMode ? "mdi-check" : "mdi-pencil" }}</v-icon>
		</v-btn>

		<div v-if="canEditPositions && isEditMode" class="edit-mode-hint">
			Режим редактирования: перетащите точки мышью или пальцем
		</div>

		<div v-if="stationsLoading" class="stations-loading-hint">
			<span class="stations-loading-hint__label">Загрузка контрольных точек…</span>
			<div class="stations-loading-hint__bar">
				<div
					class="stations-loading-hint__bar-fill"
					:style="{ width: loadingProgress + '%' }"
				></div>
			</div>
			<span class="stations-loading-hint__percent">{{ loadingProgress }}%</span>
		</div>

		<div class="layout-wrapper">
			<img
				v-if="layoutImage"
				ref="layoutImg"
				:src="layoutImage"
				alt="Layout"
				class="layout-image"
				@load="onImageLoad"
			/>

			<div class="points-overlay">
				<ControlPointMarker
					v-for="station in loader_stations_func"
					:key="station.id"
					:x-percent="station.x_percent"
					:y-percent="station.y_percent"
					:draggable="canEditPositions && isEditMode"
					class="station-layer"
					:class="{ 'station-layer--edit-mode': canEditPositions && isEditMode }"
					@drag="onStationDrag(station, $event)"
				>
					<div class="station-content">
						<div
							v-if="station.color === 'red'"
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

						<div v-if="station.color === 'red'">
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

						<div v-if="station.color === 'green'">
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

						<div v-if="station.color === 'orange'">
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

						<div v-if="station.color === 'grey'">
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
				</ControlPointMarker>
			</div>
		</div>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import ControlPointMarker from "@/components/layoutInterface/ControlPointMarker.vue"
import { baseUri } from "@/config/appEnv"
import { accentBackground } from "@/constans/colors.js"
import { mapState } from "vuex"

export default {
	name: "CustomChoosenLayout",
	components: {
		ControlPointMarker,
	},
	data() {
		return {
			accentBackground,
			isEditMode: false,
			isSavingPositions: false,
			movedStationIds: new Set(),
			filename: null,
			layoutImage: null,
			layoutImageSmall: null,
			layoutImageMedium: null,
			layoutImageOriginal: null,
			isImageLoaded: false,

			loader_stations: [],
			stationsLoading: true,
			loadingProgress: 0,
			fakeProgressInterval: null,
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
		...mapState("auth", ["role"]),
		canEditPositions() {
			return ["администратор", "менеджер"].includes(this.role)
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
	},
	mounted() {
		document.body.classList.add("andon-no-scroll")
		this.startFakeProgress()
		this.getLayoutImage()
		this.getButtonsListByProduction()
	},
	beforeDestroy() {
		document.body.classList.remove("andon-no-scroll")
		this.isActive = false
		if (this.pollTimeoutId) clearTimeout(this.pollTimeoutId)
		if (this.fakeProgressInterval) clearInterval(this.fakeProgressInterval)
		if (this.abortController) this.abortController.abort()
	},
	methods: {
		// имитация прогресса загрузки точек — реального прогресса у одного POST-запроса
		// нет, это чисто визуальная анимация, и она остаётся так даже после появления
		// бэкенда — не временная затычка
		startFakeProgress() {
			this.loadingProgress = 0
			this.fakeProgressInterval = setInterval(() => {
				if (this.loadingProgress >= 90) return
				const step = Math.max(1, (90 - this.loadingProgress) / 10)
				this.loadingProgress = Math.min(90, Math.round(this.loadingProgress + step))
			}, 200)
		},
		stopFakeProgress() {
			if (this.fakeProgressInterval) {
				clearInterval(this.fakeProgressInterval)
				this.fakeProgressInterval = null
			}
			this.loadingProgress = 100
		},
		boardImageSrc(image, size = "small") {
			const baseUrl = baseUri
			if (image.startsWith("http")) return image
			let filename = image
			if (image.includes("/images/")) {
				filename = image.split("/images/")[1]
			}
			return `${baseUrl}/api/files/images/layouts/${filename}?size=${size}`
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
						// в режиме редактирования не затираем позиции, которые двигает пользователь
						if (this.isEditMode) return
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
						this.stopFakeProgress()
						this.stationsLoading = false
						if (this.isActive) {
							this.pollTimeoutId = setTimeout(() => {
								if (this.isActive) this.getButtonsListByProduction()
							}, 10000)
						}
					})
			}
		},

		onStationDrag(station, { xPercent, yPercent }) {
			station.x_percent = xPercent
			station.y_percent = yPercent
			this.movedStationIds.add(station.id)
		},
		async toggleEditMode() {
			if (this.isEditMode) {
				await this.saveMovedStationPositions()
			}
			this.isEditMode = !this.isEditMode
		},
		async saveMovedStationPositions() {
			if (this.movedStationIds.size === 0) return

			this.isSavingPositions = true
			try {
				const idsToSave = [...this.movedStationIds]
				await Promise.all(
					idsToSave.map(id => {
						const station = this.loader_stations.find(s => s.id === id)
						if (!station) return Promise.resolve()
						return httpServer.post("/andon/updateControlPointPosition_parent", {
							id: station.id,
							x_percent: station.x_percent,
							y_percent: station.y_percent,
						})
					})
				)
				this.movedStationIds.clear()
				this.$toast.success("Расположение точек сохранено")
			} catch (error) {
				this.$toast.error("Ошибка сохранения расположения точек")
			} finally {
				this.isSavingPositions = false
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
	pointer-events: none;
	overflow: visible;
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
	position: relative;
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

.edit-mode-button {
	position: absolute;
	top: 20px;
	left: 76px;
	z-index: 9999;
}

.edit-mode-hint {
	position: fixed;
	top: 20px;
	left: 50%;
	transform: translateX(-50%);
	z-index: 9999;
	background: rgba(113, 136, 150, 0.15);
	border: 1px solid rgba(113, 136, 150, 0.55);
	color: #fff;
	padding: 6px 18px;
	border-radius: 20px;
	font-size: 13px;
	font-weight: 600;
	backdrop-filter: blur(4px);
	pointer-events: none;
	white-space: nowrap;
}

.stations-loading-hint {
	position: fixed;
	bottom: 24px;
	left: 50%;
	transform: translateX(-50%);
	z-index: 9999;
	display: flex;
	align-items: center;
	gap: 12px;
	background: rgba(20, 20, 20, 0.45);
	color: #fff;
	padding: 10px 18px;
	border-radius: 4px;
	font-size: 12px;
	font-weight: 600;
	border: 1px solid rgba(255, 255, 255, 0.18);
	backdrop-filter: blur(14px);
	-webkit-backdrop-filter: blur(14px);
	box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
	pointer-events: none;
	white-space: nowrap;
}

.stations-loading-hint__bar {
	width: 100px;
	height: 4px;
	background: rgba(255, 255, 255, 0.2);
	border-radius: 2px;
	overflow: hidden;
}

.stations-loading-hint__bar-fill {
	height: 100%;
	background: rgba(255, 255, 255, 0.9);
	transition: width 0.2s ease-out;
}

.stations-loading-hint__percent {
	font-variant-numeric: tabular-nums;
	min-width: 30px;
	text-align: right;
}

.station-layer--edit-mode::before,
.station-layer--edit-mode::after {
	content: "";
	position: absolute;
	top: 50%;
	left: 50%;
	width: 46px;
	height: 46px;
	border-radius: 50%;
	pointer-events: none;
}

.station-layer--edit-mode::before {
	transform: translate(-50%, -50%);
	box-shadow: 0 0 0 3px rgba(113, 136, 150, 0.75), 0 0 10px 2px rgba(113, 136, 150, 0.55);
}

.station-layer--edit-mode::after {
	border: 2px solid rgba(113, 136, 150, 0.65);
	animation: edit-mode-pulse 1.8s ease-out infinite;
}

@keyframes edit-mode-pulse {
	0% {
		transform: translate(-50%, -50%) scale(0.85);
		opacity: 0.9;
	}
	100% {
		transform: translate(-50%, -50%) scale(1.5);
		opacity: 0;
	}
}
</style>
