import Vue from 'vue'
import Vuetify from 'vuetify/lib/framework'
import ru from 'vuetify/lib/locale/ru'

Vue.use(Vuetify)

// Русская локаль: стандартные подписи Vuetify («Нет данных», «Строк на странице» и т.п.)
// вместо английских там, где текст не задан явно.
export default new Vuetify({
	lang: {
		locales: { ru },
		current: 'ru',
	},
})
