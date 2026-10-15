// Запись запросов к бэкенду, чтобы проверять, какие обращения уходят на действие пользователя.
// Нужна для рефакторинга экранов: набор запросов до и после переноса на Vuex должен совпадать.
const { API_URL } = require("../fixtures")

const safeJson = (text) => {
	try {
		return text ? JSON.parse(text) : null
	} catch {
		return text
	}
}

/**
 * Начинает запись запросов к API (предзапросы OPTIONS не считаются).
 * @param {import("@playwright/test").Page} page
 * @param {RegExp} [only] - оставлять только эндпоинты, подходящие под выражение
 */
function trackApiCalls(page, only = /./) {
	const calls = []
	page.on("request", (request) => {
		if (request.method() === "OPTIONS") return
		const url = request.url()
		if (!url.startsWith(`${API_URL}/api/`)) return
		const endpoint = url.slice(`${API_URL}/api`.length)
		if (!only.test(endpoint)) return
		calls.push({ method: request.method(), endpoint, body: safeJson(request.postData()) })
	})

	return {
		/** Записанные запросы в виде строк `METHOD /endpoint {тело}`, по порядку. */
		lines: () => calls.map((call) => `${call.method} ${call.endpoint} ${JSON.stringify(call.body)}`),
		/** Забрать записанное и начать с чистого листа. */
		take() {
			return calls.splice(0)
		},
		clear() {
			calls.length = 0
		},
		calls,
	}
}

module.exports = { trackApiCalls }
