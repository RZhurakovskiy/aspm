// src/mixins/boardReconnect.js
import { createBoardConnectionWatchdog } from "@/utils/boardConnectionWatchdog"

/**
 * Подмешивается в экраны-табло (ChoosenLayout / CustomChoosenLayout): держит
 * активного сторожа соединения (см. boardConnectionWatchdog) всё время жизни экрана
 * и выставляет флаг isConnectionLost для оверлея «Нет связи…».
 *
 * Лайфцикл-хуки миксина сливаются с хуками компонента (Vue вызывает и те, и другие),
 * поэтому собственные mounted/beforeDestroy в компоненте трогать не нужно.
 */
export const boardReconnectMixin = {
	data() {
		return {
			/** @type {boolean} Связь с сервером потеряна — показываем оверлей переподключения */
			isConnectionLost: false,
		}
	},
	mounted() {
		this._boardConnectionWatchdog = createBoardConnectionWatchdog({
			onStatusChange: lost => {
				this.isConnectionLost = lost
			},
		})
		this._boardConnectionWatchdog.start()
	},
	beforeDestroy() {
		if (this._boardConnectionWatchdog) {
			this._boardConnectionWatchdog.stop()
			this._boardConnectionWatchdog = null
		}
	},
}
