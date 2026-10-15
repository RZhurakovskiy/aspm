// Экран «Точки контроля» (/LayoutsList/ControlPoints/:id) на локальном стенде.
// Тесты страхуют рефакторинг: фиксируют, какие запросы уходят на каждое действие, и проверяют
// изменения данных, которые тут же откатываются (для уборки используется API напрямую).
const { test, expect, API_URL } = require("../fixtures")
const { trackApiCalls } = require("../helpers/api-calls")

const LAYOUT_ID = process.env.E2E_LAYOUT_ID || "3" // BRL1
const AREA_ID = Number(process.env.E2E_AREA_ID || 35) // «ПЕЧЬ 1»: у участка есть типы простоев и рассылки
const URL = `/LayoutsList/ControlPoints/${LAYOUT_ID}`
const E2E_EMAIL = "e2e-control-points@example.com"

// запросы, которые относятся к этому экрану (остальное - служебные запросы оболочки приложения)
const SCREEN_ENDPOINTS = /^\/(andon\/|ControlList\/|Auth\/getAppsUsers$|defects\/|downtime-directory\/|maitanence\/)/

const TABS = {
	downtimeTypes: "Типы простоев",
	responsible: "Ответственный",
	defects: "Типы дефектов",
	emailList: "Рассылка отчета",
	downtimeMailing: "Рассылка простоев",
	integrations: "Связка участка со сторонними системами",
	settings: "Настройки участка: потоки и SBS",
}

// карточка точки по названию участка (первая на странице может оказаться без данных)
let pointTitle
const card = (page) => page.locator(".card.logo").filter({ has: page.locator(`.card-row__title[title="${pointTitle}"]`) })
const tab = (page, title) => card(page).locator(`[title="${title}"]`)

const post = (page, path, data) => page.request.post(`${API_URL}/api${path}`, { data })

test.describe("точки контроля", () => {
	let api
	const pointId = AREA_ID

	test.beforeEach(async ({ page }) => {
		api = trackApiCalls(page, SCREEN_ENDPOINTS)
		const pointsResponse = page.waitForResponse((response) => response.url().endsWith("/andon/getControlPoinsByLayoutId"))
		await page.goto(URL)
		const points = await (await pointsResponse).json()
		// карточки показывают только активные точки, как и сам экран
		pointTitle = points.find((point) => point.id === AREA_ID && point.status === "active").area_title
		await expect(card(page)).toBeVisible()
	})

	test("при открытии запрашивает участок, точки и пользователей", async () => {
		await expect.poll(() => api.lines().sort()).toEqual(
			[
				`POST /Auth/getAppsUsers {"app_id":1}`,
				`POST /andon/getControlPoinsByLayoutId {"id":"${LAYOUT_ID}"}`,
				`POST /andon/getLayoutById {"id":"${LAYOUT_ID}"}`,
			].sort()
		)
	})

	test.describe("вкладки карточки точки: какие запросы уходят", () => {
		test.beforeEach(async ({ page }) => {
			await expect.poll(() => api.calls.length).toBeGreaterThanOrEqual(3)
			api.clear()
		})

		test("«Типы простоев»", async ({ page }) => {
			await tab(page, TABS.downtimeTypes).click()

			await expect.poll(() => api.lines()).toEqual([`POST /andon/getProblemListByArea {"point_id":${pointId}}`])
			await expect(page.getByText("Добавить простой из справочника")).toBeVisible()
		})

		test("«Ответственный»", async ({ page }) => {
			await tab(page, TABS.responsible).click()

			await expect.poll(() => api.lines()).toEqual([
				`POST /andon/getProblemListByArea {"point_id":${pointId}}`,
				`POST /andon/responsibleArea {"point_id":${pointId}}`,
			])
			await expect(page.getByText("Тип простоя", { exact: true }).first()).toBeVisible()
		})

		test("«Типы дефектов»", async ({ page }) => {
			await tab(page, TABS.defects).click()

			await expect.poll(() => api.lines()).toEqual([`POST /defects/defects_get_area {"id_area":${pointId}}`])
		})

		test("«Рассылка отчета»", async ({ page }) => {
			await tab(page, TABS.emailList).click()

			await expect.poll(() => api.lines()).toEqual([`POST /andon/mailing_MW_get2area {"area_id":${pointId}}`])
			await expect(page.getByText("Добавить email")).toBeVisible()
		})

		test("«Рассылка простоев»", async ({ page }) => {
			await tab(page, TABS.downtimeMailing).click()

			await expect.poll(() => api.lines()).toEqual([`POST /andon/downtimeMailingGetByArea {"area_id":${pointId}}`])
		})

		test("«Сторонние системы»: дочерняя панель сама грузит справочники техобслуживания", async ({ page }) => {
			await tab(page, TABS.integrations).click()

			await expect
				.poll(() => api.lines().map((line) => line.split(" {")[0]))
				.toEqual([
					"POST /maitanence/get_productions_maitanence",
					"POST /maitanence/get_production_lines_maitanence",
					"POST /maitanence/get_production_areas_maitanence",
				])
		})

		test("«Настройки»: панель открывается без запросов, данные берёт из карточки точки", async ({ page }) => {
			await tab(page, TABS.settings).click()
			await page.waitForTimeout(1500)

			expect(api.lines()).toEqual([])
		})

		test("повторный клик по открытой вкладке сворачивает её без запросов", async ({ page }) => {
			await tab(page, TABS.emailList).click()
			await expect(page.getByText("Добавить email")).toBeVisible()
			api.clear()

			await tab(page, TABS.emailList).click()

			await expect(page.getByText("Добавить email")).toBeHidden()
			expect(api.lines()).toEqual([])
		})

		test("диалог «Добавить простой из справочника» грузит справочник простоев", async ({ page }) => {
			await tab(page, TABS.downtimeTypes).click()
			api.clear()

			await page.getByText("Добавить простой из справочника").click()

			await expect.poll(() => api.lines()).toEqual([`GET /downtime-directory/list null`])
		})
	})

	test.describe("изменения данных (откатываются)", () => {
		test("email рассылки отчёта: добавление и удаление", async ({ page }) => {
			try {
				await tab(page, TABS.emailList).click()
				api.clear()

				await page.getByText("Добавить email").click()
				await page.getByLabel("email", { exact: true }).fill(E2E_EMAIL)
				await page.getByRole("button", { name: "Добавить", exact: true }).click()

				await expect.poll(() => api.lines()).toEqual([
					`POST /andon/mailing_MW_insert {"area_id":${pointId},"mail":"${E2E_EMAIL}"}`,
					`POST /andon/mailing_MW_get2area {"area_id":${pointId}}`,
				])
				const row = page.getByRole("row", { name: new RegExp(E2E_EMAIL) })
				await expect(row).toBeVisible()
				api.clear()

				await row.locator(".mdi-delete").click()

				await expect.poll(() => api.lines().map((line) => line.split(" {")[0])).toEqual([
					"POST /andon/mailing_MW_delete",
					"POST /andon/mailing_MW_get2area",
				])
				await expect(page.getByRole("row", { name: new RegExp(E2E_EMAIL) })).toHaveCount(0)
			} finally {
				const list = await (await post(page, "/andon/mailing_MW_get2area", { area_id: pointId })).json()
				for (const item of list.mailing_list || []) {
					if (item.mail_url === E2E_EMAIL) await post(page, "/andon/mailing_MW_delete", { id: item.mailing_id })
				}
			}
		})

		test("email рассылки простоев: добавление и удаление", async ({ page }) => {
			const mailingOfArea = async () => (await (await post(page, "/andon/downtimeMailingGetByArea", { area_id: pointId })).json())
			try {
				await tab(page, TABS.downtimeMailing).click()
				const firstRow = page.locator(".v-alert .v-data-table tbody tr").first()
				await expect(firstRow).toBeVisible()
				api.clear()

				await firstRow.locator(".mdi-email-plus").click()
				await page.locator(".v-dialog--active").getByLabel("Email", { exact: true }).fill(E2E_EMAIL)
				await page.locator(".v-dialog--active").getByRole("button", { name: "Добавить", exact: true }).click()

				await expect.poll(() => api.lines().map((line) => line.replace(/"problem_id":\d+/, '"problem_id":N'))).toEqual([
					`POST /andon/downtimeMailingAdd {"problem_id":N,"email":"${E2E_EMAIL}","notify_start":true,"notify_end":true}`,
					`POST /andon/downtimeMailingGetByArea {"area_id":${pointId}}`,
				])
				const chip = page.locator(".v-chip", { hasText: E2E_EMAIL })
				await expect(chip).toBeVisible()
				api.clear()

				await chip.locator(".v-chip__close").click()

				await expect.poll(() => api.lines().map((line) => line.split(" {")[0])).toEqual([
					"POST /andon/downtimeMailingDelete",
					"POST /andon/downtimeMailingGetByArea",
				])
				await expect(page.locator(".v-chip", { hasText: E2E_EMAIL })).toHaveCount(0)
			} finally {
				for (const problem of await mailingOfArea()) {
					for (const mailing of problem.mailings || []) {
						if (mailing.email === E2E_EMAIL) await post(page, "/andon/downtimeMailingDelete", { id: mailing.id })
					}
				}
			}
		})

		test("статус точки: выключение и включение", async ({ page }) => {
			try {
				api.clear()

				await card(page).locator(".v-input--switch .v-input--selection-controls__ripple").click()

				await expect.poll(() => api.lines()).toEqual([
					`POST /andon/changePointStatus {"id":${pointId},"status":"not_active"}`,
					`POST /andon/getControlPoinsByLayoutId {"id":"${LAYOUT_ID}"}`,
				])
			} finally {
				await post(page, "/andon/changePointStatus", { id: pointId, status: "active" })
			}
		})
	})
})
