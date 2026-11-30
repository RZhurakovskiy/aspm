const DEFAULT_BASE_URI = "http://localhost:8000"

export function normalizeBaseUri(uri = DEFAULT_BASE_URI) {
	return String(uri).replace(/\/$/, "")
}

const runtimeConfig = (typeof window !== "undefined" && window.APP_CONFIG) || {}
export const DEMO_MODE = process.env.VUE_APP_DEMO_MODE === '1'
const demoOrigin = typeof window !== 'undefined' ? window.location.origin : DEFAULT_BASE_URI

/** Базовый URL бэкенда (без /api) */
export const baseUri = DEMO_MODE ? demoOrigin : normalizeBaseUri(
	runtimeConfig.BASE_URI || process.env.VUE_APP_BASE_URI || DEFAULT_BASE_URI
)

export const API_BASE_URL = `${baseUri}/api`

export const MAINTENANCE_API_BASE_URL = `${baseUri}/api/proxy/maitanence/`

export const BASE_DOMAIN = runtimeConfig.BASE_DOMAIN || process.env.VUE_APP_BASE_DOMAIN || ""

export const BASE_LOCATION = runtimeConfig.BASE_LOCATION || process.env.VUE_APP_BASE_LOCATION || "Jss"

/**
 * HTTPS-URL для соседних приложений на том же домене (sidebar, production-board, …).
 */
export function externalAppUrl(subdomain, path = "") {
	if (DEMO_MODE) return '/not-found'
	const domain =
		BASE_DOMAIN ||
		(typeof window !== "undefined" ? window.location.hostname : "")
	if (!domain) {
		return path || "/"
	}
	const host = subdomain ? `${subdomain}.${domain}` : domain
	const normalizedPath = path
		? path.startsWith("/")
			? path
			: `/${path}`
		: ""
	return `https://${host}${normalizedPath}`
}

/**
 * Адрес локального драйвера этикеточного принтера (mark3-driver). Драйвер работает на компьютере
 * оператора, поэтому адрес — loopback: с https-страницы браузер пустит только на 127.0.0.1.
 */
export const LABEL_DRIVER_URL = normalizeBaseUri(
	runtimeConfig.LABEL_DRIVER_URL ||
		process.env.VUE_APP_LABEL_DRIVER_URL ||
		"http://127.0.0.1:8790"
)

export const SIDEBAR_API_URL = DEMO_MODE ? `${demoOrigin}/api/sidebar` : runtimeConfig.SIDEBAR_URL
	? normalizeBaseUri(runtimeConfig.SIDEBAR_URL)
	: process.env.VUE_APP_SIDEBAR_URL
		? normalizeBaseUri(process.env.VUE_APP_SIDEBAR_URL)
		: externalAppUrl("sidebar", "/api/v1/sidebar")
