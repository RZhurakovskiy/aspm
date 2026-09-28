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
					:draggable="canEditPositions && isEditMode"
					class="station-layer"
					:class="{ 'station-layer--edit-mode': canEditPositions && isEditMode }"
					@drag="onStationDrag(station, $event)"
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
							<button
								type="button"
								class="icon-goto-button"
								title="Открыть участок в новой вкладке"
								@click.stop="goToWorkplace(station)"
							>
								<v-icon size="10" color="white">mdi-open-in-new</v-icon>
							</button>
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
									<button
										type="button"
										class="popup-goto-button"
										title="Открыть участок в новой вкладке"
										@click.stop="goToWorkplace(station)"
									>
										<v-icon size="12" color="white">mdi-open-in-new</v-icon>
									</button>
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

		<div v-if="isConnectionLost" class="connection-lost-overlay">
			<div class="connection-lost-overlay__box">
				<v-progress-circular indeterminate color="#fff" size="28" width="3" />
				<span>Нет связи с сервером. Переподключение…</span>
			</div>
		</div>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import VueBarcode from "vue-barcode"
import ControlPointMarker from "@/components/layoutInterface/ControlPointMarker.vue"
import { baseUri, BASE_LOCATION } from "@/config/appEnv"
import { accentBackground } from "@/constans/colors.js"
import { boardReconnectMixin } from "@/mixins/boardReconnect"
import { mapState } from "vuex"

/**
 * Сколько удерживать локально только что сохранённую позицию точки поверх ответов
 * REST-опроса `getControlPoinsByLayoutIdWithColor` (раз в 10 сек, см.
 * getButtonsListByProduction), прежде чем снова полностью доверять серверу.
 *
 * Без этого - гонка: опрос запускается независимо от сохранения позиции, и запрос,
 * отправленный ДО того, как наш POST `updateControlPointPosition` закоммитился в БД,
 * может вернуться уже ПОСЛЕ выхода из режима редактирования (`isEditMode` стал false,
 * guard в getButtonsListByProduction больше не блокирует применение) - со старой
 * позицией в ответе. Сам POST при этом отвечает успешно (toast «Расположение точек
 * сохранено» это подтверждает) - просто ответ опроса, снятый чуть раньше, долетает
 * позже. Точка на секунду прыгает назад в старое положение, пока следующий цикл
 * опроса (уже с посвежевшими данными) её не поправит сам. Запас в разы больше
 * интервала опроса, чтобы гарантированно пережить один пропущенный/гоночный цикл.
 * @type {number}
 */
const POSITION_SAVE_GRACE_MS = 25000

export default {
	name: "ChoosenLayout",
	mixins: [boardReconnectMixin],
	components: {
		VueBarcode,
		ControlPointMarker,
	},
	data() {
		return {
			accentBackground,
			isEditMode: false,
			isSavingPositions: false,
			movedStationIds: new Set(),
			/**
			 * Позиции точек, только что сохранённые на сервере, которые нужно удерживать
			 * поверх ответов REST-опроса ещё POSITION_SAVE_GRACE_MS - см. её JSDoc.
			 * Map: id точки -> { x_percent, y_percent, timeoutId }.
			 * @type {Map<number, { x_percent: number, y_percent: number, timeoutId: number }>}
			 */
			recentlySavedPositions: new Map(),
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
		this.startFakeProgress()
		this.getLayoutImage()
		this.getButtonsListByProduction()
	},
	beforeDestroy() {
		document.body.classList.remove("andon-no-scroll")
		this.isActive = false
		if (this.pollTimeoutId) clearTimeout(this.pollTimeoutId)
		if (this.articleSearchTimeoutId) clearTimeout(this.articleSearchTimeoutId)
		if (this.abortController) this.abortController.abort()
		if (this.fakeProgressInterval) clearInterval(this.fakeProgressInterval)
		this.recentlySavedPositions.forEach(saved => clearTimeout(saved.timeoutId))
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
						// в режиме редактирования не затираем позиции, которые двигает пользователь
						if (this.isEditMode) return

						const stations = response.data
						if (this.recentlySavedPositions.size > 0) {
							stations.forEach(station => {
								const saved = this.recentlySavedPositions.get(station.id)
								if (!saved) return
								station.x_percent = saved.x_percent
								station.y_percent = saved.y_percent
							})
						}

						this.loader_stations = stations
						if (this.loader_stations.some(s => s.color === "red"))
							this.soundClick()
					})
					.catch(e => {
						if (!["CanceledError", "AbortError"].includes(e?.name)) {
							console.log("Ошибка сервера: ", e)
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
		/**
		 * Запоминает только что сохранённую на сервере позицию точки — на
		 * POSITION_SAVE_GRACE_MS перекрывает ею ответы REST-опроса для этой точки (см.
		 * getButtonsListByProduction и JSDoc POSITION_SAVE_GRACE_MS), пока опрос не
		 * подтянет действительно свежие данные и «прыжок назад» из-за гонки не станет
		 * невозможен.
		 * @param {number} id
		 * @param {number} x_percent
		 * @param {number} y_percent
		 * @returns {void}
		 */
		rememberRecentlySavedPosition(id, x_percent, y_percent) {
			const existing = this.recentlySavedPositions.get(id)
			if (existing) clearTimeout(existing.timeoutId)

			const timeoutId = setTimeout(() => {
				this.recentlySavedPositions.delete(id)
			}, POSITION_SAVE_GRACE_MS)

			this.recentlySavedPositions.set(id, { x_percent, y_percent, timeoutId })
		},
		async saveMovedStationPositions() {
			if (this.movedStationIds.size === 0) return

			this.isSavingPositions = true
			try {
				const idsToSave = [...this.movedStationIds]
				const stationsToSave = idsToSave
					.map(id => this.loader_stations.find(s => s.id === id))
					.filter(Boolean)

				await Promise.all(
					stationsToSave.map(station =>
						httpServer.post("/andon/updateControlPointPosition", {
							id: station.id,
							x_percent: station.x_percent,
							y_percent: station.y_percent,
						})
					)
				)

				stationsToSave.forEach(station =>
					this.rememberRecentlySavedPosition(
						station.id,
						station.x_percent,
						station.y_percent
					)
				)

				this.movedStationIds.clear()
				this.$toast.success("Расположение точек сохранено")
			} catch (error) {
				this.$toast.error("Ошибка сохранения расположения точек")
			} finally {
				this.isSavingPositions = false
			}
		},
		/**
		 * Открывает в новой вкладке экран простоев/рабочего места участка этой точки —
		 * тот же переход, что и на кастомном лейауте (CustomChoosenLayout.vue#goToWorkplace),
		 * но здесь station — это сама запись участка (andon_areas), а не ссылка на неё,
		 * поэтому используется station.id, а не station.area_id.
		 * @param {Object} station
		 * @returns {void}
		 */
		goToWorkplace(station) {
			if (!station.id) return

			const route = this.$router.resolve({
				name: BASE_LOCATION === "Bor" ? "OperatorWorkPlace" : "ProductionPanel",
				params: { id: station.id },
			})
			window.open(route.href, "_blank")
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
	padding-right: 16px;
}

.popup-goto-button {
	position: absolute;
	top: 2px;
	right: 2px;
	width: 16px;
	height: 16px;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.25);
	border: none;
	border-radius: 3px;
	padding: 0;
	cursor: pointer;
	z-index: 1;
}

.popup-goto-button:hover {
	background: rgba(0, 0, 0, 0.45);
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

.icon-goto-button {
	position: absolute;
	top: -4px;
	right: -4px;
	width: 16px;
	height: 16px;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.55);
	border: none;
	border-radius: 3px;
	padding: 0;
	cursor: pointer;
	z-index: 6;
}

.icon-goto-button:hover {
	background: rgba(0, 0, 0, 0.75);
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

.connection-lost-overlay {
	position: fixed;
	inset: 0;
	z-index: 10000;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.55);
	backdrop-filter: blur(2px);
	-webkit-backdrop-filter: blur(2px);
}

.connection-lost-overlay__box {
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 16px 24px;
	border-radius: 8px;
	background: rgba(20, 20, 20, 0.85);
	border: 1px solid rgba(255, 255, 255, 0.2);
	color: #fff;
	font-size: 16px;
	font-weight: 600;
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
