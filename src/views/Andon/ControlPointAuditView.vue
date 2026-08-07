<template>
	<div class="audit-page">
		<div class="audit-page__header">
			<button type="button" class="back-link" @click="$router.go(-1)">
				&lt;&lt; Вернуться
			</button>
			<PageTitle :title="pageTitle" />
		</div>

		<div class="audit-filters">
			<div ref="statusDropdown" class="custom-select">
				<button
					type="button"
					class="custom-select__control"
					@click="toggleStatusDropdown"
				>
					<span>{{ selectedStatusLabel }}</span>
					<span class="custom-select__arrow" :class="{ 'custom-select__arrow--open': isStatusDropdownOpen }">▾</span>
				</button>
				<ul v-if="isStatusDropdownOpen" class="custom-select__options">
					<li
						v-for="option in statusFilterOptions"
						:key="option.value || 'all'"
						class="custom-select__option"
						:class="{ 'custom-select__option--active': option.value === selectedStatus }"
						@click="selectStatus(option)"
					>
						{{ option.label }}
					</li>
				</ul>
			</div>
		</div>

		<div class="audit-table-wrapper">
			<table class="audit-table">
				<colgroup>
					<col class="audit-table__col--expand" />
					<col class="audit-table__col--area" />
					<col class="audit-table__col--initiator" />
					<col class="audit-table__col--status" />
					<col class="audit-table__col--event" />
					<col class="audit-table__col--date" />
					<col class="audit-table__col--actions" />
				</colgroup>
				<thead>
					<tr>
						<th class="audit-table__expand-col"></th>
						<th>Участок</th>
						<th>Инициатор</th>
						<th>Статус</th>
						<th>Последнее действие</th>
						<th>Создана</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					<template v-for="confirmation in confirmations">
						<tr :key="confirmation.id" class="audit-table__row">
							<td class="audit-table__expand-col">
								<button
									type="button"
									class="expand-button"
									:class="{ 'expand-button--open': isRowExpanded(confirmation.id) }"
									aria-label="Развернуть хронологию"
									@click="toggleRowExpanded(confirmation)"
								>
									▾
								</button>
							</td>
							<td>{{ confirmation.area_title }}</td>
							<td>
								{{ confirmation.initiator_fullname }}
								<span v-if="confirmation.initiator_role" class="audit-table__muted">
									({{ confirmation.initiator_role }})
								</span>
							</td>
							<td>
								<span
									class="status-badge"
									:class="`status-badge--${confirmation.status}`"
								>
									{{ formatStatusLabel(confirmation.status) }}
								</span>
							</td>
							<td>
								<span v-if="confirmation.latestEvent">
									{{ formatEventLabel(confirmation.latestEvent.event) }} -
									{{ confirmation.latestEvent.actor_fullname }}
									({{ formatConfirmationDate(confirmation.latestEvent.created_at) }})
								</span>
								<span v-else>-</span>
							</td>
							<td>{{ formatConfirmationDate(confirmation.created_at) }}</td>
							<td>
								<button
									v-if="confirmation.status === 'cancelled' && role === 'администратор'"
									type="button"
									class="btn btn--accent btn--compact"
									:disabled="forceConfirmingId !== null"
									@click="openForceConfirmDialog(confirmation)"
								>
									Принудительно добавить
								</button>
							</td>
						</tr>
						<tr
							v-if="isRowExpanded(confirmation.id)"
							:key="`${confirmation.id}-trail`"
							class="trail-row"
						>
							<td colspan="7" class="trail-cell">
								<div
									v-if="isLoadingTrailConfirmationId === confirmation.id"
									class="pa-inline"
								>
									Загрузка хронологии…
								</div>
								<div
									v-else-if="!trailByConfirmationId[confirmation.id]"
									class="pa-inline audit-table__muted"
								>
									Хронология недоступна
								</div>
								<div v-else class="trail-list">
									<div
										v-for="event in trailByConfirmationId[confirmation.id]"
										:key="event.id"
										class="trail-list__item"
									>
										<span class="trail-list__rail">
											<span
												class="trail-list__dot"
												:class="`trail-list__dot--${event.event}`"
											></span>
										</span>
										<span class="trail-list__text">
											<strong>{{ formatEventLabel(event.event) }}</strong>
											-
											{{ event.actor_fullname }}
											<span v-if="event.actor_role" class="audit-table__muted">
												({{ event.actor_role }})
											</span>
											<span class="trail-list__date">
												{{ formatConfirmationDate(event.created_at) }}
											</span>
											<span v-if="event.comment" class="trail-list__comment">
												- {{ event.comment }}
											</span>
										</span>
									</div>
								</div>
							</td>
						</tr>
					</template>
				</tbody>
			</table>

			<div v-if="isLoadingConfirmations" class="loading-overlay">
				<span class="spinner"></span>
				<span>Загрузка…</span>
			</div>
			<div
				v-if="!isLoadingConfirmations && confirmations.length === 0"
				class="empty-state"
			>
				Заявок не найдено
			</div>
		</div>

		<div class="pagination">
			<span class="pagination__total">Всего заявок: {{ totalConfirmations }}</span>
			<div class="pagination__controls">
				<button
					type="button"
					class="pagination__button"
					:disabled="page <= 1"
					@click="goToPage(page - 1)"
				>
					‹
				</button>
				<template v-for="(pageItem, index) in paginationItems">
					<span
						v-if="pageItem === 'ellipsis'"
						:key="`ellipsis-${index}`"
						class="pagination__ellipsis"
					>
						…
					</span>
					<button
						v-else
						:key="pageItem"
						type="button"
						class="pagination__page-button"
						:class="{ 'pagination__page-button--active': pageItem === page }"
						@click="goToPage(pageItem)"
					>
						{{ pageItem }}
					</button>
				</template>
				<button
					type="button"
					class="pagination__button"
					:disabled="page >= totalPages"
					@click="goToPage(page + 1)"
				>
					›
				</button>
			</div>
		</div>

		<BaseDialog
			:value="isForceConfirmDialogOpen"
			@input="handleForceConfirmDialogInput"
			minimal-header
			hide-close-button
			fullscreen
		>
			<template #default>
				<div v-if="forceConfirmTarget" class="force-confirm-content">
					<div class="force-confirm-toolbar">
						<div class="force-confirm-toolbar__text">
							Точка «{{ forceConfirmTarget.area_title }}» ранее была отклонена.
							Кликните на схему кастомного лейаута
							«{{ forceConfirmTarget.parent_layout_title }}», чтобы выбрать,
							куда её добавить.
						</div>
						<div class="force-confirm-toolbar__actions">
							<button
								type="button"
								class="btn btn--cancel"
								@click="isForceConfirmDialogOpen = false"
							>
								Отмена
							</button>
							<button
								type="button"
								class="btn btn--accent"
								:disabled="!forceConfirmPosition || isSubmittingForceConfirm"
								@click="submitForceConfirm"
							>
								{{ isSubmittingForceConfirm ? "Добавление…" : "Добавить" }}
							</button>
						</div>
					</div>

					<div v-if="isLoadingForceConfirmImage" class="text-center pa-inline">
						Загрузка схемы…
					</div>
					<div
						v-else-if="!forceConfirmImageUrl"
						class="text-center pa-inline audit-table__muted"
					>
						Не удалось загрузить схему кастомного лейаута
					</div>
					<div v-else class="force-confirm-image-wrapper">
						<img
							:src="forceConfirmImageUrl"
							alt="Кастомный лейаут"
							class="force-confirm-image"
							@click="handleForceConfirmImageClick"
						/>
						<ControlPointMarker
							v-if="forceConfirmPosition"
							:x-percent="forceConfirmPosition.x_percent"
							:y-percent="forceConfirmPosition.y_percent"
						>
							<div class="force-confirm-preview-point"></div>
						</ControlPointMarker>
					</div>

					<!--
					<textarea
						v-model="forceConfirmComment"
						class="plain-textarea force-confirm-comment"
						placeholder="Комментарий (необязательно)"
						rows="2"
					></textarea>
					-->
				</div>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
/**
 * @fileoverview Панель аудита заявок на подтверждение контрольных точек — журнал
 * инициации/подтверждения/отмены добавления точки на конкретный кастомный лейаут,
 * плюс принудительное добавление ранее отклонённой заявки администратором.
 * Открывается с карточки кастомного лейаута в LayoutsGroup.vue,
 * роут `/LayoutsGroup/ControlPointAudit/:id`.
 *
 * Намеренно без Vuetify (таблица/дропдаун/кнопки/спиннер — свои, на чистом CSS) —
 * по просьбе пользователя, единственные переиспользуемые компоненты здесь —
 * BaseDialog и PageTitle, они и так не используют Vuetify внутри.
 *
 * Список заявок — серверная пагинация (30 на страницу) и серверная фильтрация по
 * статусу, оба уже поддерживались бэкендом (`andon_control_point_audit/package.js`),
 * фронтенд просто не использовал эти параметры до этого момента.
 *
 * Хронология разворачиваемой строки — история ОДНОЙ заявки (`confirmation_id`), не
 * всей точки: одна и та же точка обычного лейаута может быть предложена сразу на
 * несколько кастомных лейаутов, у каждого своя независимая заявка.
 *
 * Принудительное добавление требует выбрать позицию на кастомном лейауте так же, как
 * и обычное подтверждение (CustomChoosenLayout.vue) — координаты нельзя скопировать с
 * обычного лейаута, это разные изображения разного масштаба. Картинка кастомного
 * лейаута встроена прямо в диалог, с прогрессивной загрузкой small→medium→original.
 */

import { httpServer } from "@/api/httpClient"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import PageTitle from "@/components/general-ui/PageTitle.vue"
import ControlPointMarker from "@/components/layoutInterface/ControlPointMarker.vue"
import { baseUri } from "@/config/appEnv"
import { formatDateTimeToMask } from "@/utils/dateTimeMask.js"
import { mapState } from "vuex"

const STATUS_LABELS = {
	pending: "Ожидает решения",
	confirmed: "Подтверждена",
	cancelled: "Отклонена",
	force_confirmed: "Добавлена принудительно",
}

const EVENT_LABELS = {
	init: "Инициирована",
	confirm: "Подтверждена",
	cancel: "Отклонена",
	force_confirm: "Добавлена принудительно",
}

/**
 * Записей на страницу — серверная пагинация.
 * @type {number}
 */
const PAGE_SIZE = 30

export default {
	name: "ControlPointAuditView",
	components: {
		BaseDialog,
		PageTitle,
		ControlPointMarker,
	},
	data() {
		return {
			/** Название кастомного лейаута (parent_layouts.title) — выводится в шапке экрана. */
			parentLayoutTitle: null,

			confirmations: [],
			totalConfirmations: 0,
			isLoadingConfirmations: false,
			page: 1,

			/** Фильтр текущей WS-подписки на журнал - для отписки при уходе с экрана. */
			currentAuditFilter: null,
			/** Id таймеров ожидания открытия сокета при монтировании, см. subscribeWhenSocketOpen. */
			socketOpenRetryIntervalId: null,
			socketOpenRetryTimeoutId: null,

			selectedStatus: null,
			isStatusDropdownOpen: false,
			statusFilterOptions: [
				{ label: "Все статусы", value: null },
				{ label: "Ожидает решения", value: "pending" },
				{ label: "Подтверждена", value: "confirmed" },
				{ label: "Отклонена", value: "cancelled" },
				{ label: "Добавлена принудительно", value: "force_confirmed" },
			],

			expandedConfirmationIds: [],
			/** Кэш хронологии по id заявки, чтобы не перезапрашивать /trail повторно. */
			trailByConfirmationId: {},
			isLoadingTrailConfirmationId: null,

			isForceConfirmDialogOpen: false,
			forceConfirmTarget: null,
			forceConfirmComment: "",
			forceConfirmingId: null,
			isSubmittingForceConfirm: false,
			/** Картинка кастомного лейаута для клика по позиции — прогрессивная загрузка small→medium→original. */
			forceConfirmImageFilename: null,
			forceConfirmImageUrl: null,
			isLoadingForceConfirmImage: false,
			/** Выбранная кликом позиция на кастомном лейауте, ещё не отправленная на сервер. */
			forceConfirmPosition: null,
		}
	},
	computed: {
		...mapState("auth", ["role"]),

		/**
		 * Заголовок экрана с названием кастомного лейаута, если оно уже подгружено —
		 * пока не пришёл ответ, показываем нейтральный заголовок без "мигания" пустоты.
		 * @returns {string}
		 */
		pageTitle() {
			return this.parentLayoutTitle
				? `Аудит подтверждений контрольных точек - ${this.parentLayoutTitle}`
				: "Аудит подтверждений контрольных точек"
		},

		/**
		 * Число страниц по общему количеству заявок на сервере.
		 * @returns {number}
		 */
		totalPages() {
			return Math.max(1, Math.ceil(this.totalConfirmations / PAGE_SIZE))
		},

		/**
		 * Номера страниц для кнопок пагинации, с многоточиями вместо больших
		 * промежутков — всегда первая и последняя страница, плюс соседи текущей.
		 * @returns {Array<number|'ellipsis'>}
		 */
		paginationItems() {
			const total = this.totalPages
			const current = this.page

			if (total <= 7) {
				return Array.from({ length: total }, (_, index) => index + 1)
			}

			const items = [1]
			if (current > 3) items.push("ellipsis")

			const rangeStart = Math.max(2, current - 1)
			const rangeEnd = Math.min(total - 1, current + 1)
			for (let pageNumber = rangeStart; pageNumber <= rangeEnd; pageNumber++) {
				items.push(pageNumber)
			}

			if (current < total - 2) items.push("ellipsis")
			items.push(total)

			return items
		},

		/**
		 * Подпись текущего выбранного статуса для кнопки кастомного дропдауна.
		 * @returns {string}
		 */
		selectedStatusLabel() {
			const found = this.statusFilterOptions.find(
				option => option.value === this.selectedStatus
			)
			return found ? found.label : "Статус"
		},
	},
	mounted() {
		this.loadParentLayoutTitle()
		this.subscribeWhenSocketOpen()
		document.addEventListener("click", this.handleOutsideClick)
	},
	beforeDestroy() {
		document.removeEventListener("click", this.handleOutsideClick)
		if (this.socketOpenRetryIntervalId) clearInterval(this.socketOpenRetryIntervalId)
		if (this.socketOpenRetryTimeoutId) clearTimeout(this.socketOpenRetryTimeoutId)
		this.unsubscribeFromAudit()
	},
	sockets: {
		/**
		 * WebSocket-соединение общее на всё приложение (см. src/utils/websocket.js) —
		 * сюда прилетают события и от других экранов, поэтому реагируем только на своё
		 * (`controlPointAudit`), остальное молча игнорируем.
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

			if (message.event === "controlPointAudit") {
				this.applyAuditUpdate(message.data)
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
			this.subscribeToAudit()
		},
	},
	methods: {
		/**
		 * Подгружает название кастомного лейаута (parent_layouts.title) этой страницы —
		 * для заголовка экрана, чтобы было видно, какое это производство. Переиспользует
		 * /andon/getImageGroup (тот же эндпоинт, что и для картинки в getLayoutImage
		 * на CustomChoosenLayout.vue/SettingUpInformation.vue) — он уже читает всю
		 * строку parent_layouts, просто раньше отдавал только path.
		 * @returns {Promise<void>}
		 */
		async loadParentLayoutTitle() {
			try {
				const response = await httpServer.post("/andon/getImageGroup", {
					id: this.$route.params.id,
				})
				this.parentLayoutTitle = response.data.title || null
			} catch (error) {
				this.parentLayoutTitle = null
			}
		},

		/**
		 * Собирает URL картинки лейаута по имени файла с бэкенда — тот же приём, что и
		 * в CustomChoosenLayout.vue/SettingUpInformation.vue.
		 * @param {string} image - имя файла или полный путь из БД
		 * @param {string} [size] - "small"|"medium"|"original"
		 * @returns {string}
		 */
		boardImageSrc(image, size = "small") {
			const baseUrl = baseUri
			if (image.startsWith("http")) return image
			let filename = image
			if (image.includes("/images/")) {
				filename = image.split("/images/")[1]
			}
			return `${baseUrl}/api/files/images/layouts/${filename}?size=${size}`
		},

		/**
		 * Собирает фильтр текущей страницы/статуса журнала — те же параметры, что раньше
		 * уходили в REST `/andon-control-point-audit/list`, теперь это фильтр WS-подписки.
		 * @returns {Object}
		 */
		buildAuditFilter() {
			return {
				parentLayoutId: this.$route.params.id,
				status: this.selectedStatus || undefined,
				page: this.page,
				pageSize: PAGE_SIZE,
			}
		},

		/**
		 * Подписывается по WebSocket на текущую страницу/фильтр журнала заявок — замена
		 * REST-поллинга (раньше — отдельный запрос при каждой смене страницы/фильтра) на
		 * серверный поллинг с мгновенной рассылкой при появлении новых событий (заявка
		 * подтверждена/отклонена/принудительно добавлена с любого другого экрана — без
		 * перезагрузки страницы). Смена страницы/статуса — это просто повторная подписка:
		 * сервер сам снимает предыдущий фильтр этого же события у клиента
		 * (см. ws-subscriptions.js#subscribe).
		 * @returns {void}
		 */
		subscribeToAudit() {
			if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN) return

			this.currentAuditFilter = this.buildAuditFilter()
			this.isLoadingConfirmations = true
			this.$socket.sendObj({
				action: "subscribe",
				event: "controlPointAudit",
				data: this.currentAuditFilter,
			})
		},

		/**
		 * Отписывается от текущей подписки на журнал при уходе с экрана.
		 * @returns {void}
		 */
		unsubscribeFromAudit() {
			if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN || !this.currentAuditFilter) {
				return
			}

			this.$socket.sendObj({
				action: "unsubscribe",
				event: "controlPointAudit",
				data: this.currentAuditFilter,
			})
		},

		/**
		 * Ждёт, пока WebSocket-соединение реально откроется, и только тогда оформляет
		 * первую подписку — тот же приём и то же обоснование, что в
		 * CustomChoosenLayout.vue#subscribeWhenSocketOpen (гонка mounted()/onopen, если
		 * JS-чанк этого роута уже в браузерном кэше).
		 * @returns {void}
		 */
		subscribeWhenSocketOpen() {
			if (this.$socket && this.$socket.readyState === WebSocket.OPEN) {
				this.subscribeToAudit()
				return
			}

			this.socketOpenRetryIntervalId = setInterval(() => {
				if (!this.$socket || this.$socket.readyState !== WebSocket.OPEN) return

				this.subscribeToAudit()
				if (this.socketOpenRetryIntervalId) {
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
		 * Применяет пришедший по WebSocket список заявок текущей страницы/фильтра — тот же
		 * формат, что раньше отдавал REST-эндпоинт `/andon-control-point-audit/list`.
		 * Дополнительно обновляет уже развёрнутую хронологию заявок, чьи данные изменились
		 * (см. refreshChangedExpandedTrails) — без этого разворачиваемая строка молча
		 * показывала бы устаревшее «последнее событие» до ручного сворачивания/разворачивания.
		 * @param {{ confirmations: Array<Object>, total: number }} data
		 * @returns {void}
		 */
		applyAuditUpdate(data) {
			const previousConfirmations = this.confirmations

			this.confirmations = data.confirmations
			this.totalConfirmations = data.total
			this.isLoadingConfirmations = false

			this.refreshChangedExpandedTrails(previousConfirmations, data.confirmations)
		},

		/**
		 * Для уже развёрнутых строк, чьи данные реально изменились с прошлого обновления,
		 * перезапрашивает хронологию заново — иначе после закрытия/повторного открытия
		 * панели там осталась бы устаревшая версия из кэша trailByConfirmationId.
		 * @param {Array<Object>} previousConfirmations
		 * @param {Array<Object>} newConfirmations
		 * @returns {void}
		 */
		refreshChangedExpandedTrails(previousConfirmations, newConfirmations) {
			newConfirmations.forEach(confirmation => {
				if (!this.isRowExpanded(confirmation.id)) return

				const previous = previousConfirmations.find(item => item.id === confirmation.id)
				if (previous && JSON.stringify(previous) === JSON.stringify(confirmation)) return

				this.loadConfirmationTrail(confirmation.id)
			})
		},

		/**
		 * Загружает полную хронологию событий одной заявки и кладёт её в кэш
		 * `trailByConfirmationId` — вынесено отдельно от toggleRowExpanded, чтобы этим же
		 * запросом мог переиспользоваться refreshChangedExpandedTrails.
		 * @param {number} confirmationId
		 * @returns {Promise<void>}
		 */
		async loadConfirmationTrail(confirmationId) {
			this.isLoadingTrailConfirmationId = confirmationId
			try {
				const response = await httpServer.post("/andon-control-point-audit/trail", {
					confirmation_id: confirmationId,
				})
				this.$set(this.trailByConfirmationId, confirmationId, response.data)
			} catch (error) {
				this.$toast.error("Ошибка загрузки хронологии")
			} finally {
				this.isLoadingTrailConfirmationId = null
			}
		},

		/**
		 * Переключает видимость кастомного дропдауна фильтра по статусу.
		 * @returns {void}
		 */
		toggleStatusDropdown() {
			this.isStatusDropdownOpen = !this.isStatusDropdownOpen
		},

		/**
		 * Закрывает дропдаун статуса при клике вне его области.
		 * @param {MouseEvent} event
		 * @returns {void}
		 */
		handleOutsideClick(event) {
			if (!this.isStatusDropdownOpen) return
			if (this.$refs.statusDropdown && !this.$refs.statusDropdown.contains(event.target)) {
				this.isStatusDropdownOpen = false
			}
		},

		/**
		 * Выбирает фильтр по статусу — сбрасывает на первую страницу и перезагружает
		 * список заявок с сервера с новым фильтром.
		 * @param {{ label: string, value: string|null }} option
		 * @returns {void}
		 */
		selectStatus(option) {
			this.selectedStatus = option.value
			this.isStatusDropdownOpen = false
			this.page = 1
			this.subscribeToAudit()
		},

		/**
		 * Переключает страницу пагинации и перезагружает список.
		 * @param {number} newPage
		 * @returns {void}
		 */
		goToPage(newPage) {
			if (newPage < 1 || newPage > this.totalPages) return
			this.page = newPage
			this.subscribeToAudit()
		},

		/**
		 * Развёрнута ли строка заявки (показана ли под ней хронология).
		 * @param {number} confirmationId
		 * @returns {boolean}
		 */
		isRowExpanded(confirmationId) {
			return this.expandedConfirmationIds.includes(confirmationId)
		},

		/**
		 * Разворачивает/сворачивает строку заявки. При первом разворачивании подгружает
		 * полную хронологию событий ИМЕННО этой заявки
		 * (`POST /andon-control-point-audit/trail`, `confirmation_id` = id строки) — один
		 * раз, дальше берётся из кэша `trailByConfirmationId`. Не путать с хронологией по
		 * точке (`area_id`) — та же точка обычного лейаута может быть предложена на
		 * несколько кастомных лейаутов одновременно, у каждого своя отдельная заявка.
		 * @param {Object} confirmation
		 * @returns {Promise<void>}
		 */
		async toggleRowExpanded(confirmation) {
			if (this.isRowExpanded(confirmation.id)) {
				this.expandedConfirmationIds = this.expandedConfirmationIds.filter(
					id => id !== confirmation.id
				)
				return
			}

			this.expandedConfirmationIds = [...this.expandedConfirmationIds, confirmation.id]
			if (this.trailByConfirmationId[confirmation.id]) return

			await this.loadConfirmationTrail(confirmation.id)
		},

		/**
		 * Форматирует дату для отображения в таблице/хронологии.
		 * @param {string} value - ISO-строка даты из БД
		 * @returns {string}
		 */
		formatConfirmationDate(value) {
			return formatDateTimeToMask(value)
		},

		/**
		 * Человекочитаемая подпись статуса заявки.
		 * @param {string} status
		 * @returns {string}
		 */
		formatStatusLabel(status) {
			return STATUS_LABELS[status] || status
		},

		/**
		 * Человекочитаемая подпись события журнала (init/confirm/cancel/force_confirm).
		 * @param {string} event
		 * @returns {string}
		 */
		formatEventLabel(event) {
			return EVENT_LABELS[event] || event
		},

		/**
		 * BaseDialog эмитит `input` при закрытии (крестик/Esc) — синхронизируем с
		 * локальным флагом видимости.
		 * @param {boolean} value
		 * @returns {void}
		 */
		handleForceConfirmDialogInput(value) {
			if (!value) {
				this.isForceConfirmDialogOpen = false
			}
		},

		/**
		 * Открывает диалог принудительного добавления ранее отклонённой точки и
		 * подгружает картинку кастомного лейаута для выбора позиции — доступно только
		 * роли администратор (кнопка и так скрыта для остальных, это дополнительная
		 * защита на случай прямого вызова).
		 * @param {Object} confirmation
		 * @returns {Promise<void>}
		 */
		async openForceConfirmDialog(confirmation) {
			if (this.role !== "администратор") return

			this.forceConfirmTarget = confirmation
			this.forceConfirmComment = ""
			this.forceConfirmPosition = null
			this.isForceConfirmDialogOpen = true

			this.isLoadingForceConfirmImage = true
			this.forceConfirmImageFilename = null
			this.forceConfirmImageUrl = null
			try {
				const response = await httpServer.post("/andon/getImageGroup", {
					id: confirmation.parent_layout_id,
				})
				const filename = response.data.path
				this.forceConfirmImageFilename = filename
				const smallUrl = this.boardImageSrc(filename, "small")
				this.forceConfirmImageUrl = smallUrl
				this.loadNextForceConfirmImage(smallUrl, "medium")
			} catch (error) {
				this.$toast.error("Ошибка загрузки схемы кастомного лейаута")
			} finally {
				this.isLoadingForceConfirmImage = false
			}
		},

		/**
		 * Догружает следующий по качеству размер картинки схемы (small→medium→original)
		 * и подменяет отображаемый URL, когда он готов — тот же приём прогрессивной
		 * загрузки, что и в CustomChoosenLayout.vue#loadNextImage.
		 * @param {string} src - текущий (уже показанный) URL картинки
		 * @param {"medium"|"original"} nextSize - какой размер догрузить следующим
		 * @returns {void}
		 */
		loadNextForceConfirmImage(src, nextSize) {
			const img = new Image()
			img.src = src
			img.onload = () => {
				if (nextSize === "medium") {
					const mediumUrl = this.boardImageSrc(this.forceConfirmImageFilename, "medium")
					this.forceConfirmImageUrl = mediumUrl
					this.loadNextForceConfirmImage(mediumUrl, "original")
				} else if (nextSize === "original") {
					this.forceConfirmImageUrl = this.boardImageSrc(
						this.forceConfirmImageFilename,
						"original"
					)
				}
			}
			img.onerror = () => {
				if (nextSize === "medium") {
					this.loadNextForceConfirmImage(
						this.boardImageSrc(this.forceConfirmImageFilename, "original"),
						"original"
					)
				}
			}
		},

		/**
		 * Клик по картинке кастомного лейаута в диалоге принудительного добавления —
		 * запоминает выбранную позицию (в процентах от размеров картинки), не отправляя
		 * её на сервер сразу.
		 * @param {MouseEvent} event
		 * @returns {void}
		 */
		handleForceConfirmImageClick(event) {
			const rect = event.currentTarget.getBoundingClientRect()
			const xPercent = ((event.clientX - rect.left) / rect.width) * 100
			const yPercent = ((event.clientY - rect.top) / rect.height) * 100

			this.forceConfirmPosition = {
				x_percent: Math.min(100, Math.max(0, Math.round(xPercent * 100) / 100)),
				y_percent: Math.min(100, Math.max(0, Math.round(yPercent * 100) / 100)),
			}
		},

		/**
		 * Принудительно добавляет точку на кастомный лейаут в обход ранее принятой
		 * рядовым пользователем отмены
		 * (`POST /andon-control-point-audit/force-confirm`), на позицию, выбранную кликом
		 * по картинке. После успеха переподписывается на журнал — это форсирует
		 * немедленный повторный опрос сервера, не дожидаясь следующего цикла поллинга.
		 * @returns {Promise<void>}
		 */
		async submitForceConfirm() {
			if (!this.forceConfirmTarget || !this.forceConfirmPosition) return

			this.isSubmittingForceConfirm = true
			this.forceConfirmingId = this.forceConfirmTarget.id
			try {
				await httpServer.post("/andon-control-point-audit/force-confirm", {
					confirmation_id: this.forceConfirmTarget.id,
					comment: this.forceConfirmComment || null,
					x_percent: this.forceConfirmPosition.x_percent,
					y_percent: this.forceConfirmPosition.y_percent,
				})
				this.$toast.success("Точка принудительно добавлена на кастомный лейаут")
				this.isForceConfirmDialogOpen = false
				this.$delete(this.trailByConfirmationId, this.forceConfirmTarget.id)
				this.subscribeToAudit()
			} catch (error) {
				this.$toast.error("Ошибка принудительного добавления точки")
			} finally {
				this.isSubmittingForceConfirm = false
				this.forceConfirmingId = null
			}
		},
	},
}
</script>

<style scoped>
.audit-page {
	padding: 8px 4px;
	text-align: left;
}

.audit-page__header {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 12px;
}

.back-link {
	background: none;
	border: none;
	padding: 4px 0;
	font-size: 0.8rem;
	color: #444;
	cursor: pointer;
	white-space: nowrap;
}

.back-link:hover {
	color: #000;
}

.audit-filters {
	margin-bottom: 16px;
	max-width: 280px;
}

.custom-select {
	position: relative;
}

.custom-select__control {
	width: 100%;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 9px 12px;
	background: #fff;
	border: 1px solid #ccc;
	border-radius: 4px;
	font-size: 0.875rem;
	cursor: pointer;
	color: #333;
}

.custom-select__control:hover {
	border-color: #999;
}

.custom-select__arrow {
	transition: transform 0.15s ease;
	color: #777;
}

.custom-select__arrow--open {
	transform: rotate(180deg);
}

.custom-select__options {
	position: absolute;
	top: calc(100% + 4px);
	left: 0;
	right: 0;
	z-index: 20;
	background: #fff;
	border: 1px solid #ddd;
	border-radius: 4px;
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15);
	list-style: none;
	margin: 0;
	padding: 4px 0;
	max-height: 260px;
	overflow-y: auto;
}

.custom-select__option {
	padding: 9px 14px;
	font-size: 0.875rem;
	cursor: pointer;
	color: #333;
}

.custom-select__option:hover {
	background: #f2f2f2;
}

.custom-select__option--active {
	font-weight: 600;
	background: #f5f5f5;
}

.audit-table-wrapper {
	position: relative;
	overflow-x: auto;
	border: 1px solid #eaeaea;
	border-radius: 6px;
}

.audit-table {
	width: 100%;
	table-layout: fixed;
	border-collapse: collapse;
	font-size: 0.875rem;
}

.audit-table__col--expand {
	width: 44px;
}

.audit-table__col--area {
	width: 16%;
}

.audit-table__col--initiator {
	width: 18%;
}

.audit-table__col--status {
	width: 13%;
}

.audit-table__col--event {
	width: 27%;
}

.audit-table__col--date {
	width: 14%;
}

.audit-table__col--actions {
	width: 12%;
}

.audit-table thead th {
	text-align: left;
	padding: 12px 16px;
	background: #fafafa;
	border-bottom: 2px solid #e6e6e6;
	color: #555;
	font-weight: 600;
	overflow: hidden;
	text-overflow: ellipsis;
}

.audit-table__row td {
	padding: 12px 16px;
	border-bottom: 1px solid #eee;
	vertical-align: middle;
	overflow-wrap: break-word;
}
.audit-table__row:hover td {
	background: #fafafa;
}

.audit-table__expand-col {
	width: 44px;
}

.audit-table__muted {
	color: rgba(0, 0, 0, 0.5);
}

.expand-button {
	background: none;
	border: 1px solid #d5d5d5;
	border-radius: 50%;
	cursor: pointer;
	width: 26px;
	height: 26px;
	font-size: 15px;
	color: #555;
	transition: transform 0.15s ease, background-color 0.15s ease;
	line-height: 1;
	padding: 0;
	display: inline-flex;
	align-items: center;
	justify-content: center;
}

.expand-button:hover {
	background: #f0f0f0;
}

.expand-button--open {
	transform: rotate(-180deg);
}

.empty-state {
	padding: 40px 16px;
	text-align: center;
	color: rgba(0, 0, 0, 0.5);
}

.loading-overlay {
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	background: rgba(255, 255, 255, 0.75);
	font-size: 0.875rem;
	color: #444;
}

.spinner {
	width: 18px;
	height: 18px;
	border: 2px solid rgba(113, 136, 150, 0.3);
	border-top-color: #718896;
	border-radius: 50%;
	display: inline-block;
	animation: spin 0.7s linear infinite;
}

@keyframes spin {
	to {
		transform: rotate(360deg);
	}
}

.status-badge {
	display: inline-block;
	padding: 3px 10px;
	border-radius: 5px;
	font-size: 0.75rem;
	font-weight: 600;
	white-space: nowrap;
}

.status-badge--pending {
	background: #fdf1e0;
	color: #a15c00;
}

.status-badge--confirmed {
	background: #e6f4ea;
	color: #2e7d32;
}

.status-badge--cancelled {
	background: #fbe8e8;
	color: #c62828;
}

.status-badge--force_confirmed {
	background: #e3f0fc;
	color: #1565c0;
}

.btn {
	border: none;
	border-radius: 4px;
	padding: 8px 16px;
	font-size: 0.8rem;
	font-weight: 600;
	color: #fff;
	cursor: pointer;
	white-space: nowrap;
}

.btn:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

.btn--accent {
	background: #718896;
}

.btn--accent:hover:not(:disabled) {
	background: #5f7480;
}

.btn--cancel {
	background: #8a8a8a;
}

.btn--cancel:hover:not(:disabled) {
	background: #757575;
}

.pagination {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-top: 14px;
	font-size: 0.85rem;
	color: #555;
}

.pagination__controls {
	display: flex;
	align-items: center;
	gap: 14px;
}

.pagination__button {
	background: none;
	border: 1px solid #ccc;
	border-radius: 4px;
	padding: 6px 14px;
	font-size: 0.8rem;
	cursor: pointer;
	color: #333;
}

.pagination__button:hover:not(:disabled) {
	background: #f2f2f2;
}

.pagination__button:disabled {
	opacity: 0.4;
	cursor: not-allowed;
}

.pagination__page-button {
	background: none;
	border: 1px solid transparent;
	border-radius: 4px;
	min-width: 30px;
	padding: 6px 8px;
	font-size: 0.8rem;
	cursor: pointer;
	color: #333;
}

.pagination__page-button:hover {
	background: #f2f2f2;
}

.pagination__page-button--active {
	background: #718896;
	color: #fff;
	font-weight: 600;
}

.pagination__page-button--active:hover {
	background: #718896;
}

.pagination__ellipsis {
	color: #999;
	padding: 0 2px;
}

.trail-row td {
	padding: 0;
	border-bottom: 1px solid #eee;
}

.trail-cell {
	background: #fafafa;
}

.pa-inline {
	padding: 14px 24px;
}

.trail-list {
	padding: 14px 24px;
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.trail-list__item {
	display: flex;
	align-items: stretch;
	gap: 10px;
	font-size: 0.85rem;
}

.trail-list__rail {
	position: relative;
	width: 10px;
	flex-shrink: 0;
}

.trail-list__item:not(:last-child) .trail-list__rail::after {
	content: "";
	position: absolute;
	top: 14px;
	bottom: -14px;
	left: 4px;
	width: 2px;
	background: #e0e0e0;
}

.trail-list__dot {
	position: absolute;
	top: 4px;
	left: 0;
	width: 10px;
	height: 10px;
	border-radius: 50%;
	background: #9e9e9e;
}

.trail-list__dot--init {
	background: #9e9e9e;
}

.trail-list__dot--confirm {
	background: #4caf50;
}

.trail-list__dot--cancel {
	background: #f44336;
}

.trail-list__dot--force_confirm {
	background: #2196f3;
}

.trail-list__date {
	color: rgba(0, 0, 0, 0.6);
	margin-left: 4px;
}

.trail-list__comment {
	font-style: italic;
	color: rgba(0, 0, 0, 0.6);
}

.text-center {
	text-align: center;
}

.force-confirm-content {
	position: relative;
	width: 100%;
	height: 100%;
}

.force-confirm-toolbar {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	z-index: 15;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20px;
	padding: 14px 16px;
	background: rgba(20, 20, 20, 0.6);
	backdrop-filter: blur(2px);
	color: #fff;
}

.force-confirm-toolbar__text {
	font-size: 0.85rem;
	line-height: 1.4;
}

.force-confirm-toolbar__actions {
	display: flex;
	gap: 10px;
	flex: 0 0 auto;
}

.force-confirm-image-wrapper {
	position: relative;
	width: 100%;
	height: 100%;
}

.force-confirm-image {
	width: 100%;
	height: 100%;
	object-fit: fill;
	display: block;
	cursor: crosshair;
}

.force-confirm-preview-point {
	width: 14px;
	height: 14px;
	border-radius: 50%;
	background: #4caf50;
	border: 2px solid #fff;
	box-shadow: 0 0 4px rgba(0, 0, 0, 0.6);
	pointer-events: none;
}

.force-confirm-comment {
	margin: 12px 16px 16px;
	flex: 0 0 auto;
}

.plain-textarea {
	width: 100%;
	border: 1px solid #ccc;
	border-radius: 4px;
	padding: 10px 12px;
	font-family: inherit;
	font-size: 0.875rem;
	resize: vertical;
	box-sizing: border-box;
}

.plain-textarea:focus {
	outline: none;
	border-color: #718896;
}

.dialog-actions {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	padding: 16px;
}

@media (max-width: 1300px) {
	.audit-table {
		min-width: 880px;
		font-size: 0.8rem;
	}

	.audit-table__col--expand {
		width: 40px;
	}

	.audit-table__col--area {
		width: 14%;
	}

	.audit-table__col--initiator {
		width: 12%;
	}

	.audit-table__col--status {
		width: 18%;
	}

	.audit-table__col--event {
		width: 18%;
	}

	.audit-table__col--date {
		width: 10%;
	}

	.audit-table__col--actions {
		width: 14%;
	}

	.audit-table thead th,
	.audit-table__row td {
		padding: 10px 12px;
	}

	.btn--compact {
		padding: 5px 10px;
		font-size: 0.72rem;
		white-space: normal;
		text-align: center;
	}

	.status-badge {
		white-space: normal;
		overflow-wrap: normal;
		word-break: keep-all;
		max-width: 100%;
		line-height: 1.3;
	}
}

/* На больших экранах статус-бейджи чуть крупнее — тот же порог 1400px,
   что и в NavigationToInterface.vue (подобран по факту: на 14" ноуте
   должно оставаться компактно, увеличение — только на широких мониторах). */
@media (min-width: 1400px) {
	.status-badge {
		padding: 5px 14px;
		font-size: 0.85rem;
	}
}
</style>
