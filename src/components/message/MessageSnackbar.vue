<script>
import { notify } from "@/utils/notify"

/**
 * Обёртка над общим сервисом уведомлений (utils/notify.js) с прежним API:
 * родитель выставляет message / successSnackbar / errorSnackbar и вызывает
 * this.$refs.messageSnackbar.showMessageSnackbar(). Сам ничего не рисует.
 */
export default {
	name: "MessageSnackbar",
	props: {
		message: {
			type: String,
		},
		successSnackbar: {
			type: Boolean,
			default: false,
		},
		errorSnackbar: {
			type: Boolean,
			default: false,
		},
	},
	methods: {
		showMessageSnackbar() {
			// родитель обычно меняет props и сразу вызывает метод: ждём, пока props дойдут до компонента
			this.$nextTick(() => {
				const type = this.errorSnackbar ? "error" : this.successSnackbar ? "success" : "info"
				notify.show(this.message, { type })
			})
		},
	},
	render() {
		return null
	},
}
</script>
