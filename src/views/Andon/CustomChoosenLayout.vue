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

		<div v-if="placingConfirmation" class="placement-hint">
			<span v-if="!placementPreview">
				Кликните на схему, чтобы разместить точку «{{ placingConfirmation.area_title }}»
			</span>
			<span v-else>Позиция выбрана</span>
			<v-btn
				v-if="placementPreview"
				x-small
				:style="{ backgroundColor: accentBackground }"
				class="white--text ml-3"
				:loading="isSavingPlacement"
				@click="savePlacement"
			>
				Сохранить
			</v-btn>
			<v-btn
				x-small
				:style="{ backgroundColor: buttonCanselBackground }"
				class="white--text ml-2"
				:disabled="isSavingPlacement"
				@click="cancelPlacement"
			>
				Отмена
			</v-btn>
		</div>

		<v-btn
			v-if="canEditPositions && pendingConfirmations.length > 0"
			class="control-point-confirmations-button"
			fab
			dark
			small
			color="red"
			@click="toggleConfirmationsPanel"
		>
			<v-badge
				class="control-point-confirmations-badge"
				:content="pendingConfirmations.length"
				color="white"
				overlap
			>
				<v-icon color="white">mdi-lightbulb-on</v-icon>
			</v-badge>
		</v-btn>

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
				:class="{ 'layout-image--placing': placingConfirmation }"
				@load="onImageLoad"
				@click="handleLayoutImageClick"
			/>

			<div class="points-overlay">
				<ControlPointMarker
					v-if="placementPreview"
					:x-percent="placementPreview.x_percent"
					:y-percent="placementPreview.y_percent"
				>
					<div class="placement-preview-point"></div>
				</ControlPointMarker>

				<ControlPointMarker
					v-for="pendingPlacement in pendingPlacements"
					:key="`pending-placement-${pendingPlacement.areaId}`"
					:x-percent="pendingPlacement.x_percent"
					:y-percent="pendingPlacement.y_percent"
				>
					<div class="placement-pending-point">
						<span class="placement-pending-point__dot"></span>
						<span class="placement-pending-point__spinner"></span>
					</div>
				</ControlPointMarker>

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
								<div v-if="station.area_title" class="popup-area-title">
									{{ station.area_title }}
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

						<div v-if="station.color === 'green'" class="icon-wrapper">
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
							<button
								type="button"
								class="icon-goto-button"
								title="Открыть участок в новой вкладке"
								@click.stop="goToWorkplace(station)"
							>
								<v-icon size="10" color="white">mdi-open-in-new</v-icon>
							</button>
						</div>

						<div v-if="station.color === 'orange'" class="icon-wrapper">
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
							<button
								type="button"
								class="icon-goto-button"
								title="Открыть участок в новой вкладке"
								@click.stop="goToWorkplace(station)"
							>
								<v-icon size="10" color="white">mdi-open-in-new</v-icon>
							</button>
						</div>

						<div v-if="station.color === 'grey'" class="icon-wrapper">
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
							<button
								type="button"
								class="icon-goto-button"
								title="Открыть участок в новой вкладке"
								@click.stop="goToWorkplace(station)"
							>
								<v-icon size="10" color="white">mdi-open-in-new</v-icon>
							</button>
						</div>
					</div>
				</ControlPointMarker>
			</div>
		</div>

	<PendingControlPointConfirmationsPanel
		:dialogVisible.sync="isConfirmationsPanelOpen"
		:pendingConfirmations="pendingConfirmations"
		@place="startPlacingConfirmation"
		@cancelled="handleConfirmationResolved"
	/>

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
import ControlPointMarker from "@/components/layoutInterface/ControlPointMarker.vue"
import PendingControlPointConfirmationsPanel from "@/components/layoutInterface/PendingControlPointConfirmationsPanel.vue"
import { baseUri, BASE_LOCATION } from "@/config/appEnv"
import { accentBackground, buttonCanselBackground } from "@/constans/colors.js"
import { boardReconnectMixin } from "@/mixins/boardReconnect"
import { mapState } from "vuex"

/**
 * Сколько ждать появления только что сохранённой точки в WS-рассылке
 * `customLayoutControlPoints`, прежде чем убрать «призрачный» маркер и без этого -
 * запас в разы больше интервала опроса (5 сек, см. `websocket/config.js`), чтобы
 * переживать пропущенный цикл, но не висеть вечно, если что-то пошло не так.
 * @type {number}
 */
const PENDING_PLACEMENT_TIMEOUT_MS = 20000

/**
 * Сколько удерживать локально только что сохранённую позицию точки поверх входящих
 * WS-рассылок `customLayoutControlPoints`, прежде чем снова полностью доверять серверу.
 *
 * Без этого - гонка: опрос БД на сервере (раз в 5 сек, см. `websocket/config.js`)
 * работает независимо от конкретного сохранения позиции и может успеть снять снимок
 * данных ДО того, как наш POST `updateControlPointPosition_parent` закоммитился (сам
 * запрос при этом отвечает успешно - toast «Расположение точек сохранено» это
 * подтверждает). Если этот более старый снимок долетает до клиента уже ПОСЛЕ выхода
 * из режима редактирования (`isEditMode` стал false, guard в
 * `applyCustomLayoutControlPoints` больше не блокирует применение), точка на экране
 * на секунду прыгает назад в старое положение - и только следующий цикл опроса (уже
 * с посвежевшими данными) её сам поправляет. Запас в разы больше интервала опроса,
 * чтобы гарантированно пережить один пропущенный/гоночный цикл.
 * @type {number}
 */
const POSITION_SAVE_GRACE_MS = 15000

export default {
	name: "CustomChoosenLayout",
	mixins: [boardReconnectMixin],
	components: {
		ControlPointMarker,
		PendingControlPointConfirmationsPanel,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			isEditMode: false,
			isSavingPositions: false,
			movedStationIds: new Set(),
			/**
			 * Позиции точек, только что сохранённые на сервере, которые нужно удерживать
			 * поверх входящих WS-обновлений ещё POSITION_SAVE_GRACE_MS - см. её JSDoc.
			 * Map: id точки -> { x_percent, y_percent, timeoutId }.
			 * @type {Map<number, { x_percent: number, y_percent: number, timeoutId: number }>}
			 */
			recentlySavedPositions: new Map(),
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

			/** Id таймеров ожидания открытия сокета при монтировании, см. subscribeWhenSocketOpen. */
			socketOpenRetryIntervalId: null,
			socketOpenRetryTimeoutId: null,

			/** Заявки на подтверждение добавления точки на этот кастомный лейаут, ожидающие решения. */
			pendingConfirmations: [],
			isConfirmationsPanelOpen: false,
			/** Заявка, которую сейчас размещают кликом по картинке. */
			placingConfirmation: null,
			/** Выбранная кликом позиция для placingConfirmation, ещё не отправленная на сервер. */
			placementPreview: null,
			isSavingPlacement: false,
			/**
			 * Точки, уже сохранённые на сервере (`confirm`), но ещё не пришедшие в
			 * WS-рассылке `customLayoutControlPoints` - показываются «призрачным»
			 * маркером со спиннером, пока не появится настоящая точка (или не истечёт
			 * PENDING_PLACEMENT_TIMEOUT_MS). Элемент: { areaId, x_percent, y_percent, timeoutId }.
			 */
			pendingPlacements: [],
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
			return this.loader_stations.filter(
				station => station.x_percent != null && station.y_percent != null
			)
		},
	},
	mounted() {
		document.body.classList.add("andon-no-scroll")
		this.startFakeProgress()
		this.getLayoutImage()
		this.subscribeWhenSocketOpen()
	},
	beforeDestroy() {
		document.body.classList.remove("andon-no-scroll")
		if (this.fakeProgressInterval) clearInterval(this.fakeProgressInterval)
		if (this.socketOpenRetryIntervalId) clearInterval(this.socketOpenRetryIntervalId)
		if (this.socketOpenRetryTimeoutId) clearTimeout(this.socketOpenRetryTimeoutId)
		this.pendingPlacements.forEach(pendingPlacement => clearTimeout(pendingPlacement.timeoutId))
		this.recentlySavedPositions.forEach(saved => clearTimeout(saved.timeoutId))
		this.unsubscribeFromCustomLayoutControlPoints()
		this.unsubscribeFromControlPointConfirmations()
	},
	/**
	 * Роут `/LayoutsGroup/CustomChoosenLayout/:id` использует один и тот же экземпляр
	 * компонента при смене `:id` (это одна и та же route-запись, Vue Router по
	 * умолчанию не пересоздаёт для неё компонент) - mounted()/beforeDestroy() при этом
	 * НЕ срабатывают повторно. Без этого хука WS-подписка и картинка молча оставались
	 * бы привязанными к старому лейауту - на экране показывались бы чужие точки и
	 * простои того лейаута, с которого ушли (баг: точки старого лейаута видны на
	 * новом сразу после перехода).
	 * @param {import('vue-router').Route} to
	 * @param {import('vue-router').Route} from
	 * @param {Function} next
	 * @returns {void}
	 */
	beforeRouteUpdate(to, from, next) {
		if (to.params.id === from.params.id) {
			next()
			return
		}

		this.unsubscribeFromCustomLayoutControlPoints(from.params.id)
		this.unsubscribeFromControlPointConfirmations(from.params.id)

		this.pendingPlacements.forEach(pendingPlacement => clearTimeout(pendingPlacement.timeoutId))
		this.pendingPlacements = []
		this.recentlySavedPositions.forEach(saved => clearTimeout(saved.timeoutId))
		this.recentlySavedPositions = new Map()
		this.loader_stations = []
		this.stationsLoading = true
		this.layoutImage = null
		this.layoutImageSmall = null
		this.layoutImageMedium = null
		this.layoutImageOriginal = null
		this.pendingConfirmations = []
		this.isEditMode = false
		this.movedStationIds = new Set()
		this.placingConfirmation = null
		this.placementPreview = null

		this.startFakeProgress()
		this.getLayoutImage(to.params.id)
		this.subscribeToCustomLayoutControlPoints(to.params.id)
		if (this.canEditPositions) {
			this.subscribeToControlPointConfirmations(to.params.id)
		}

		next()
	},
	sockets: {
		/**
		 * WebSocket-соединение общее на всё приложение (см. src/utils/websocket.js) —
		 * сюда прилетают события и от других экранов, поэтому реагируем только на свои
		 * (`customLayoutControlPoints`/`controlPointConfirmations`), остальное молча
		 * игнорируем. Дополнительно сверяем `message.filter.parentLayoutId` с текущим
		 * `$route.params.id` - защита от редкой гонки при смене лейаута (сообщение по
		 * старому фильтру ещё летит, когда подписка уже переоформлена на новый), чтобы
		 * данные чужого лейаута точно не попали на экран, даже если что-то в подписках
		 * пошло не по плану.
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

			const isForThisLayout =
				String(message.filter?.parentLayoutId) === String(this.$route.params.id)

			if (message.event === "customLayoutControlPoints") {
				if (!isForThisLayout) return
				this.applyCustomLayoutControlPoints(message.data)
			} else if (message.event === "controlPointConfirmations") {
				if (!isForThisLayout) return
				this.pendingConfirmations = message.data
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

			if (this.canEditPositions) {
				this.subscribeToControlPointConfirmations()
			}
		},
	},
	methods: {
		/**
		 * Имитация прогресса загрузки точек - реального прогресса у одного запроса нет,
		 * это чисто визуальная анимация.
		 * @returns {void}
		 */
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

		async getLayoutImage(parentLayoutId = this.$route.params.id) {
			if (this.routeName === "CustomChoosenLayout") {
				try {
					const res = await httpServer.post("/andon/getImageGroup", {
						id: parentLayoutId,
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
		 * Ждёт, пока WebSocket-соединение реально откроется, и только тогда оформляет
		 * подписки — закрывает гонку между mounted() и событием onopen. Соединение
		 * поднимается ещё в main.js при старте приложения, а этот компонент грузится
		 * через асинхронный `import()` в роутере: если JS-чанк уже в браузерном кэше
		 * (обычная ситуация при повторных заходах), created() отрабатывает почти
		 * мгновенно — быстрее, чем успевает пройти реальный сетевой хендшейк сокета.
		 * Из-за этого возможны оба промаха разом: onopen срабатывает раньше, чем
		 * компонент успел на него подписаться, а readyState на момент mounted() ещё
		 * "CONNECTING", не "OPEN" — подписка в итоге просто не происходит. Отсюда и
		 * баг «точка появляется через минуту и только после нескольких перезагрузок»:
		 * помогала только та перезагрузка, которой случайно повезло с таймингом. Если за
		 * 10 сек сокет так и не открылся, дальше отвечает sockets.onopen.
		 * @returns {void}
		 */
		subscribeWhenSocketOpen() {
			const trySubscribe = () => {
				if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN) return false

				this.subscribeToCustomLayoutControlPoints()
				if (this.canEditPositions) {
					this.subscribeToControlPointConfirmations()
				}
				return true
			}

			if (trySubscribe()) return

			this.socketOpenRetryIntervalId = setInterval(() => {
				if (trySubscribe() && this.socketOpenRetryIntervalId) {
					clearInterval(this.socketOpenRetryIntervalId)
					this.socketOpenRetryIntervalId = null
				}
			}, 200)

			this.socketOpenRetryTimeoutId = setTimeout(() => {
				if (this.socketOpenRetryIntervalId) {
					clearInterval(this.socketOpenRetryIntervalId)
					this.socketOpenRetryIntervalId = null
				}
			}, 10000)
		},

		/**
		 * Подписывается по WebSocket на статусы/цвета точек этого кастомного лейаута —
		 * замена REST-поллинга (раньше — отдельный HTTP-запрос от каждого открытого
		 * экрана раз в 10 сек) на серверный поллинг с рассылкой всем подписчикам
		 * одним запросом к БД.
		 * @param {string|number} [parentLayoutId] - по умолчанию берётся из текущего роута;
		 *   явно передаётся из beforeRouteUpdate, где $route ещё не обновился на новый id
		 * @returns {void}
		 */
		subscribeToCustomLayoutControlPoints(parentLayoutId = this.$route.params.id) {
			this.$socket.sendObj({
				action: "subscribe",
				event: "customLayoutControlPoints",
				data: { parentLayoutId },
			})
		},

		/**
		 * Отписывается от статусов/цвета точек этого кастомного лейаута при уходе
		 * с экрана — иначе сервер продолжит опрашивать БД по этому фильтру для
		 * никого не слушающего экрана.
		 * @param {string|number} [parentLayoutId] - см. subscribeToCustomLayoutControlPoints
		 * @returns {void}
		 */
		unsubscribeFromCustomLayoutControlPoints(parentLayoutId = this.$route.params.id) {
			if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN) return

			this.$socket.sendObj({
				action: "unsubscribe",
				event: "customLayoutControlPoints",
				data: { parentLayoutId },
			})
		},

		/**
		 * Применяет пришедший по WebSocket список точек кастомного лейаута - тот же
		 * формат, что раньше отдавал REST-эндпоинт getControlPoinsByLayoutIdWithColor_parent.
		 * В режиме редактирования не затирает позиции, которые двигает пользователь.
		 * Заодно убирает «призрачные» маркеры уже сохранённых точек, которые теперь
		 * пришли по-настоящему (см. pendingPlacements), и защищает от «прыжка назад»
		 * недавно сохранённые вручную позиции (см. POSITION_SAVE_GRACE_MS) - подменяет
		 * x_percent/y_percent на локально сохранённые значения, если пришедший снимок
		 * ещё не успел отразить наше сохранение.
		 * @param {Array<Object>} controlPoints
		 * @returns {void}
		 */
		applyCustomLayoutControlPoints(controlPoints) {
			if (this.isEditMode) return

			if (this.recentlySavedPositions.size > 0) {
				controlPoints.forEach(station => {
					const saved = this.recentlySavedPositions.get(station.id)
					if (!saved) return
					station.x_percent = saved.x_percent
					station.y_percent = saved.y_percent
				})
			}

			this.loader_stations = controlPoints
			const hasRed = this.loader_stations.some(station => station.color === "red")
			if (hasRed) this.soundClick()

			if (this.stationsLoading) {
				this.stopFakeProgress()
				this.stationsLoading = false
			}

			if (this.pendingPlacements.length > 0) {
				const arrivedAreaIds = new Set(controlPoints.map(station => station.area_id))
				this.pendingPlacements
					.filter(pendingPlacement => arrivedAreaIds.has(pendingPlacement.areaId))
					.forEach(pendingPlacement => this.removePendingPlacement(pendingPlacement.areaId))
			}
		},

		/**
		 * Подписывается по WebSocket на заявки на подтверждение добавления точки на
		 * этот кастомный лейаут, ожидающие решения (индикатор в правом нижнем углу).
		 * Вызывается только когда `canEditPositions` - рядовым сотрудникам эта
		 * подписка не нужна.
		 * @param {string|number} [parentLayoutId] - см. subscribeToCustomLayoutControlPoints
		 * @returns {void}
		 */
		subscribeToControlPointConfirmations(parentLayoutId = this.$route.params.id) {
			this.$socket.sendObj({
				action: "subscribe",
				event: "controlPointConfirmations",
				data: { parentLayoutId },
			})
		},

		/**
		 * Отписывается от заявок на подтверждение при уходе с экрана.
		 * @param {string|number} [parentLayoutId] - см. subscribeToCustomLayoutControlPoints
		 * @returns {void}
		 */
		unsubscribeFromControlPointConfirmations(parentLayoutId = this.$route.params.id) {
			if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN) return

			this.$socket.sendObj({
				action: "unsubscribe",
				event: "controlPointConfirmations",
				data: { parentLayoutId },
			})
		},

		/**
		 * Открывает/закрывает панель со списком заявок на подтверждение по клику на
		 * иконку-индикатор. Содержимое самой панели - отдельный компонент.
		 * @returns {void}
		 */
		toggleConfirmationsPanel() {
			this.isConfirmationsPanelOpen = !this.isConfirmationsPanelOpen
		},

		/**
		 * Убирает обработанную (подтверждённую/отменённую) заявку из локального списка
		 * сразу по ответу REST-запроса в PendingControlPointConfirmationsPanel - не
		 * дожидаясь следующего WS-обновления.
		 * @param {number} confirmationId
		 * @returns {void}
		 */
		handleConfirmationResolved(confirmationId) {
			this.pendingConfirmations = this.pendingConfirmations.filter(
				confirmation => confirmation.id !== confirmationId
			)
		},

		/**
		 * Включает режим размещения точки на кастомном лейауте - вызывается по событию
		 * `place` из PendingControlPointConfirmationsPanel. Координаты НЕ копируются с
		 * обычного лейаута - их выбирает человек кликом по картинке этого экрана.
		 * @param {Object} confirmation
		 * @returns {void}
		 */
		startPlacingConfirmation(confirmation) {
			this.placingConfirmation = confirmation
			this.placementPreview = null
		},

		/**
		 * Клик по картинке кастомного лейаута в режиме размещения — запоминает
		 * выбранную позицию (в процентах от размеров картинки). Окончательная отправка
		 * на сервер — отдельным действием (`savePlacement`, кнопка «Сохранить» в
		 * баннере режима размещения).
		 * @param {MouseEvent} event
		 * @returns {void}
		 */
		handleLayoutImageClick(event) {
			if (!this.placingConfirmation) return

			const rect = event.currentTarget.getBoundingClientRect()
			const xPercent = ((event.clientX - rect.left) / rect.width) * 100
			const yPercent = ((event.clientY - rect.top) / rect.height) * 100

			this.placementPreview = {
				x_percent: Math.min(100, Math.max(0, Math.round(xPercent * 100) / 100)),
				y_percent: Math.min(100, Math.max(0, Math.round(yPercent * 100) / 100)),
			}
		},

		/**
		 * Отправляет выбранную позицию на сервер — точка окончательно сохраняется на
		 * кастомном лейауте (Backend-сервис confirm,
		 * `POST /andon/controlPointConfirmations/confirm`). До прихода настоящей точки
		 * по WebSocket на её месте остаётся «призрачный» маркер со спиннером
		 * (см. addPendingPlacement).
		 * @returns {Promise<void>}
		 */
		async savePlacement() {
			if (!this.placingConfirmation || !this.placementPreview) return

			const areaId = this.placingConfirmation.area_id
			const position = this.placementPreview

			this.isSavingPlacement = true
			try {
				await httpServer.post("/andon/controlPointConfirmations/confirm", {
					id: this.placingConfirmation.id,
					x_percent: position.x_percent,
					y_percent: position.y_percent,
				})
				this.handleConfirmationResolved(this.placingConfirmation.id)
				this.$toast.success("Точка добавлена на кастомный лейаут")
				this.addPendingPlacement(areaId, position)
				this.placingConfirmation = null
				this.placementPreview = null
			} catch (error) {
				this.$toast.error("Ошибка сохранения точки")
			} finally {
				this.isSavingPlacement = false
			}
		},

		/**
		 * Заводит «призрачный» маркер уже сохранённой точки на месте клика - до её
		 * появления в WS-рассылке (applyCustomLayoutControlPoints) или истечения
		 * PENDING_PLACEMENT_TIMEOUT_MS, смотря что раньше.
		 * @param {number} areaId
		 * @param {{ x_percent: number, y_percent: number }} position
		 * @returns {void}
		 */
		addPendingPlacement(areaId, position) {
			const timeoutId = setTimeout(() => {
				this.removePendingPlacement(areaId)
			}, PENDING_PLACEMENT_TIMEOUT_MS)

			this.pendingPlacements = [
				...this.pendingPlacements,
				{
					areaId,
					x_percent: position.x_percent,
					y_percent: position.y_percent,
					timeoutId,
				},
			]
		},

		/**
		 * Убирает «призрачный» маркер точки по id участка-источника.
		 * @param {number} areaId
		 * @returns {void}
		 */
		removePendingPlacement(areaId) {
			const pendingPlacement = this.pendingPlacements.find(
				candidate => candidate.areaId === areaId
			)
			if (!pendingPlacement) return

			clearTimeout(pendingPlacement.timeoutId)
			this.pendingPlacements = this.pendingPlacements.filter(
				candidate => candidate.areaId !== areaId
			)
		},

		/**
		 * Запоминает только что сохранённую на сервере позицию точки — на
		 * POSITION_SAVE_GRACE_MS перекрывает ею любые входящие WS-обновления для этой
		 * точки (см. applyCustomLayoutControlPoints и JSDoc POSITION_SAVE_GRACE_MS), пока
		 * опрос на сервере не подтянет действительно свежие данные и «прыжок назад» из-за
		 * гонки станет невозможен.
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

		/**
		 * Выходит из режима размещения без сохранения — заявка остаётся `pending`,
		 * разместить можно будет позже через тот же индикатор.
		 * @returns {void}
		 */
		cancelPlacement() {
			this.placingConfirmation = null
			this.placementPreview = null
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
				const stationsToSave = idsToSave
					.map(id => this.loader_stations.find(s => s.id === id))
					.filter(Boolean)

				await Promise.all(
					stationsToSave.map(station =>
						httpServer.post("/andon/updateControlPointPosition_parent", {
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
		 * Открывает в новой вкладке экран простоев участка-источника этой точки - чтобы
		 * можно было сразу проверить, действительно ли простой ещё активен, не покидая
		 * само табло. Экран выбирается той же развилкой по локации, что и в
		 * WorkPlaceList.vue#navigateToWorkPlaceInterface - Бор всё ещё на старом
		 * OperatorWorkPlace, остальные локации уже на новом ProductionPanel.
		 * @param {Object} station
		 * @returns {void}
		 */
		goToWorkplace(station) {
			if (!station.area_id) return

			const route = this.$router.resolve({
				name: BASE_LOCATION === "Bor" ? "OperatorWorkPlace" : "ProductionPanel",
				params: { id: station.area_id },
			})
			window.open(route.href, "_blank")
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

.layout-image--placing {
	cursor: crosshair;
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
	user-select: none;
	-webkit-user-select: none;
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
	padding-right: 16px;
}

.popup-area-title {
	font-size: 9px;
	font-weight: 600;
	opacity: 0.85;
	text-transform: uppercase;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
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

.icon-wrapper {
	position: relative;
	display: inline-block;
	pointer-events: all;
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

.control-point-confirmations-button {
	position: absolute;
	bottom: 20px;
	right: 20px;
	z-index: 9999;
	animation: control-point-confirmations-pulse 1.8s ease-out infinite;
}

@keyframes control-point-confirmations-pulse {
	0% {
		box-shadow: 0 0 0 0 rgba(244, 67, 54, 0.65);
	}
	70% {
		box-shadow: 0 0 0 16px rgba(244, 67, 54, 0);
	}
	100% {
		box-shadow: 0 0 0 0 rgba(244, 67, 54, 0);
	}
}

.control-point-confirmations-badge ::v-deep .v-badge__badge {
	color: #c62828;
	font-weight: 700;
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

.placement-hint {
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
	white-space: nowrap;
	display: flex;
	align-items: center;
}

.placement-preview-point {
	width: 14px;
	height: 14px;
	border-radius: 50%;
	background: #4caf50;
	border: 2px solid #fff;
	box-shadow: 0 0 4px rgba(0, 0, 0, 0.6);
	pointer-events: none;
}

.placement-pending-point {
	position: relative;
	width: 14px;
	height: 14px;
	pointer-events: none;
}

.placement-pending-point__dot {
	position: absolute;
	inset: 0;
	border-radius: 50%;
	background: #4caf50;
	border: 2px solid #fff;
	box-shadow: 0 0 4px rgba(0, 0, 0, 0.6);
	opacity: 0.85;
}

.placement-pending-point__spinner {
	position: absolute;
	top: -7px;
	left: -7px;
	width: 28px;
	height: 28px;
	border-radius: 50%;
	border: 2px solid rgba(255, 255, 255, 0.35);
	border-top-color: #fff;
	animation: placement-pending-spin 0.8s linear infinite;
}

@keyframes placement-pending-spin {
	to {
		transform: rotate(360deg);
	}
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
