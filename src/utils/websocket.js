// src/utils/websocket.js
import VueNativeSock from "vue-native-websocket"

let isWebSocketInitialized = false

import { baseUri as BASE_URI } from "@/config/appEnv"

export const getWebSocketProtocol = url => {
	return url.replace(/^http(s)?/, "ws$1")
}

export function initWebSocket(Vue, type, options = {}) {
	if (isWebSocketInitialized) {
		console.warn(
			"WebSocket уже инициализирован. Пропускаем повторную инициализацию."
		)
		return
	}

	const wsUrl = `${getWebSocketProtocol(
		BASE_URI
	)}/wss?type=${encodeURIComponent(type)}`

	const defaultOptions = {
		reconnection: true,
		reconnectionAttempts: 20,
		reconnectionDelay: 5000,
		reconnectionDelayMax: 30000,
		timeout: 10000,
		format: "json",
	}

	const mergedOptions = { ...defaultOptions, ...options }

	Vue.use(VueNativeSock, wsUrl, mergedOptions)

	isWebSocketInitialized = true

	console.log(`WebSocket инициализирован: ${wsUrl}`)
}

export const connectWebSocket = initWebSocket
