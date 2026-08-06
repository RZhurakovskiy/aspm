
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

		// сокет мог быть уже открыт до монтирования этого экрана (обычный случай —
		// соединение поднимается ещё при старте приложения) — тогда onopen второй раз
		// не сработает, подписываемся сразу; на реконнект (обрыв сети, рестарт бэкенда)
		// отвечает sockets.onopen ниже
		if (this.$socket && this.$socket.readyState === WebSocket.OPEN) {
			this.subscribeToCustomLayoutControlPoints()
		}
	},
	beforeDestroy() {
		document.body.classList.remove("andon-no-scroll")
		if (this.fakeProgressInterval) clearInterval(this.fakeProgressInterval)
		this.unsubscribeFromCustomLayoutControlPoints()
	},
	sockets: {
		/**
		 * WebSocket-соединение общее на всё приложение (см. src/utils/websocket.js) —
		 * сюда прилетают события и от других экранов, поэтому реагируем только на своё
		 * (`customLayoutControlPoints`), остальное молча игнорируем.
		 * @param {MessageEvent} event - сырое сообщение WebSocket, `data` — JSON-строка
		 * @returns {void}
		 */
		onmessage(event) {
			let message
			try {
				message = JSON.parse(event.data)
			} catch (error) {
				return
			}

			if (message.event === "customLayoutControlPoints") {
				this.applyCustomLayoutControlPoints(message.data)
			}
		},

		/**
		 * Открытие (и переоткрытие после разрыва — `reconnection: true` в конфиге сокета)
		 * WebSocket-соединения. Подписки живут на стороне сервера привязанными к
		 * конкретному соединению — при реконнекте это технически новое соединение,
		 * поэтому подписку нужно оформлять заново при каждом onopen, а не только один
		 * раз в mounted.
		 * @returns {void}
		 */
		onopen() {
			this.subscribeToCustomLayoutControlPoints()
		},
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

		/**
		 * Подписывается по WebSocket на статусы/цвета точек этого кастомного лейаута —
		 * замена REST-поллинга (раньше — отдельный HTTP-запрос от каждого открытого
		 * экрана раз в 10 сек) на серверный поллинг с рассылкой всем подписчикам
		 * одним запросом к БД.
		 * @returns {void}
		 */
		subscribeToCustomLayoutControlPoints() {
			this.$socket.sendObj({
				action: "subscribe",
				event: "customLayoutControlPoints",
				data: { parentLayoutId: this.$route.params.id },
			})
		},

		/**
		 * Отписывается от статусов/цвета точек этого кастомного лейаута при уходе
		 * с экрана — иначе сервер продолжит опрашивать БД по этому фильтру для
		 * никого не слушающего экрана.
		 * @returns {void}
		 */
		unsubscribeFromCustomLayoutControlPoints() {
			if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN) return

			this.$socket.sendObj({
				action: "unsubscribe",
				event: "customLayoutControlPoints",
				data: { parentLayoutId: this.$route.params.id },
			})
		},

		/**
		 * Применяет пришедший по WebSocket список точек кастомного лейаута — тот же
		 * формат, что раньше отдавал REST-эндпоинт getControlPoinsByLayoutIdWithColor_parent.
		 * @param {Array<Object>} controlPoints
		 * @returns {void}
		 */
		applyCustomLayoutControlPoints(controlPoints) {
			// в режиме редактирования не затираем позиции, которые двигает пользователь
			if (this.isEditMode) return

			this.loader_stations = controlPoints
			const hasRed = this.loader_stations.some(station => station.color === "red")
			if (hasRed) this.soundClick()

			if (this.stationsLoading) {
				this.stopFakeProgress()
				this.stationsLoading = false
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
