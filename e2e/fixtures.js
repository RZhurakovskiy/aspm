// Общие настройки e2e: подмена площадки через /config.js и контроль ошибок страницы.
const base = require("@playwright/test")

const API_URL = process.env.E2E_API_URL || "http://localhost:20000"

const test = base.test.extend({
	// площадку задаёт проект (jss или bor) в playwright.config.js
	location: ["Jss", { option: true }],

	page: async ({ page, location }, use) => {
		// фронт читает window.APP_CONFIG из /config.js (файла нет в репозитории), см. src/config/appEnv.js
		await page.route("**/config.js", (route) =>
			route.fulfill({
				contentType: "application/javascript",
				body: `window.APP_CONFIG = ${JSON.stringify({
					BASE_URI: API_URL,
					BASE_LOCATION: location,
				})};`,
			})
		)

		const pageErrors = []
		page.on("pageerror", (error) => pageErrors.push(error.message))

		await use(page)

		base.expect(pageErrors, "необработанные ошибки JavaScript на странице").toEqual([])
	},
})

module.exports = { test, expect: base.expect, API_URL }
