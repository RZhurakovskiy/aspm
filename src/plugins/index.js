// src/plugins/index.js
import Vue from 'vue'
import notifyPlugin from '@/utils/notify'
import AppSnackbar from '@/components/general-ui/message-ui/MessageSnackbar.vue'

export function setupPlugins() {
	// this.$notify и совместимый алиас this.$toast (см. utils/notify.js)
	Vue.use(notifyPlugin)

	// <AppSnackbar :showSnackbar.sync="flag" backgroundSnackbarMessage="error" textSnackbarMessage="..." />
	// показывает уведомление, когда flag становится true (замена прямых <v-snackbar v-model="flag">)
	Vue.component('AppSnackbar', AppSnackbar)
}
