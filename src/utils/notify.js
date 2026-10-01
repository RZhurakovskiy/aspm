/**
 * Единый сервис уведомлений приложения (вместо vue-toastification и v-snackbar).
 *
 * Отрисовывает уведомления компонент AppNotifications.vue (подключён один раз в App.vue),
 * сервис только хранит их состояние и таймеры.
 *
 * Использование:
 *   import { notify } from "@/utils/notify"
 *   notify.success("Сохранено")
 *   notify.error("Не удалось сохранить", { timeout: 8000 })
 *   notify.show("Текст", { type: "warning", background: "#7b1fa2", position: "top-center" })
 *
 * В компонентах доступно также как this.$notify (то же самое) и this.$toast
 * (совместимый алиас для кода, написанного под vue-toastification).
 */
import Vue from "vue"
import { getNextOverlayZIndex } from "@/utils/overlayZIndex"

export const NOTIFY_TYPES = ["success", "error", "warning", "info"]

export const NOTIFY_POSITIONS = [
	"top-left",
	"top-center",
	"top-right",
	"bottom-left",
	"bottom-center",
	"bottom-right",
]

// Настройки по умолчанию; меняются через notify.configure({...})
const defaults = {
	position: "bottom-right",
	// длительность показа, мс (0 - не скрывать автоматически)
	timeouts: { success: 3000, info: 4000, warning: 5000, error: 7000 },
	// одновременно видимых уведомлений в одном углу; старейшие вытесняются
	maxVisible: 5,
}

const state = Vue.observable({
	items: [],
	// z-index контейнера: берётся из общего счётчика оверлеев, чтобы быть выше открытых диалогов
	zIndex: 0,
})

const timers = new Map()
let nextId = 1

/** Приводит что угодно (строку, Error, объект ответа, массив) к тексту уведомления. */
export function toText(message) {
	if (message === null || message === undefined) return ""
	if (typeof message === "string") return message
	if (Array.isArray(message)) return message.map(toText).filter(Boolean).join(". ")
	if (message instanceof Error) return message.message || String(message)
	if (typeof message === "object") {
		const text = message.message || message.text || message.error
		return text ? toText(text) : ""
	}
	return String(message)
}

function dismiss(id) {
	const index = state.items.findIndex(item => item.id === id)
	if (index === -1) return
	state.items.splice(index, 1)
	clearTimeout(timers.get(id))
	timers.delete(id)
}

function clear() {
	;[...state.items].forEach(item => dismiss(item.id))
}

/**
 * Показывает уведомление.
 * @param {*} message - текст (строка, Error, объект с message)
 * @param {Object} [options]
 * @param {"success"|"error"|"warning"|"info"} [options.type="info"]
 * @param {string} [options.title] - необязательный заголовок
 * @param {number} [options.timeout] - мс; 0 - не скрывать автоматически
 * @param {string} [options.position] - один из NOTIFY_POSITIONS
 * @param {string} [options.background] - свой цвет фона (перекрывает цвет типа)
 * @param {string} [options.color] - свой цвет текста
 * @returns {number|null} id уведомления или null, если текста нет
 */
function show(message, options = {}) {
	const text = toText(message).trim()
	if (!text) return null

	const type = NOTIFY_TYPES.includes(options.type) ? options.type : "info"
	const position = NOTIFY_POSITIONS.includes(options.position)
		? options.position
		: defaults.position
	const timeout =
		typeof options.timeout === "number" ? options.timeout : defaults.timeouts[type]

	const id = nextId++
	const style = {}
	if (options.background) style["--notify-bg"] = options.background
	if (options.color) style["--notify-color"] = options.color

	state.zIndex = getNextOverlayZIndex()

	// лимит видимых в этом углу: вытесняем самые старые
	const sameCorner = state.items.filter(item => item.position === position)
	while (sameCorner.length >= defaults.maxVisible) {
		dismiss(sameCorner.shift().id)
	}

	state.items.push({
		id,
		type,
		position,
		message: text,
		title: options.title ? toText(options.title) : "",
		timeout,
		style,
	})

	if (timeout > 0) {
		timers.set(
			id,
			setTimeout(() => dismiss(id), timeout)
		)
	}
	return id
}

export const notify = {
	show,
	success: (message, options) => show(message, { ...options, type: "success" }),
	error: (message, options) => show(message, { ...options, type: "error" }),
	warning: (message, options) => show(message, { ...options, type: "warning" }),
	info: (message, options) => show(message, { ...options, type: "info" }),
	dismiss,
	clear,
	/** Меняет настройки по умолчанию: notify.configure({ position: "top-right", timeouts: { error: 10000 } }) */
	configure(options = {}) {
		if (NOTIFY_POSITIONS.includes(options.position)) defaults.position = options.position
		if (options.timeouts) Object.assign(defaults.timeouts, options.timeouts)
		if (typeof options.maxVisible === "number" && options.maxVisible > 0) {
			defaults.maxVisible = options.maxVisible
		}
	},
	/** Реактивное состояние для компонента AppNotifications. */
	state,
}

/**
 * Совместимый алиас под API vue-toastification: this.$toast.success(...), .error(...),
 * .warning(...), .info(...), this.$toast(text, { type }), this.$toast.dismiss(id), .clear().
 */
function toast(message, options) {
	return show(message, options)
}
Object.assign(toast, {
	success: notify.success,
	error: notify.error,
	warning: notify.warning,
	info: notify.info,
	dismiss: notify.dismiss,
	clear: notify.clear,
})

export default {
	install(VueConstructor) {
		VueConstructor.prototype.$notify = notify
		VueConstructor.prototype.$toast = toast
	},
}
