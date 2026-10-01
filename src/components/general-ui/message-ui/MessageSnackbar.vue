<script>
import { notify, NOTIFY_TYPES } from "@/utils/notify"

// цвета Vuetify, которые раньше передавались экранами, -> типы уведомлений
const COLOR_TO_TYPE = { orange: "warning", red: "error", green: "success" }

/**
 * Обёртка над общим сервисом уведомлений (utils/notify.js) с прежним API:
 * showSnackbar (.sync) переключается в true - показывается уведомление и флаг сразу сбрасывается.
 * backgroundSnackbarMessage: "success" | "error" | "warning" | "info" или произвольный цвет фона.
 * Сам ничего не рисует.
 */
export default {
	name: "MessageSnackbar",
	props: {
		showSnackbar: {
			type: Boolean,
			required: true,
		},
		backgroundSnackbarMessage: {
			type: String,
			required: true,
		},
		textSnackbarMessage: {
			type: String,
			required: true,
		},
	},
	watch: {
		showSnackbar: {
			immediate: true,
			handler(value) {
				if (!value) return
				const color = this.backgroundSnackbarMessage
				const type = COLOR_TO_TYPE[color] || color
				if (!color || NOTIFY_TYPES.includes(type)) {
					notify.show(this.textSnackbarMessage, { type })
				} else {
					notify.show(this.textSnackbarMessage, { type: "info", background: color })
				}
				this.$emit("update:showSnackbar", false)
			},
		},
	},
	render() {
		return null
	},
}
</script>
