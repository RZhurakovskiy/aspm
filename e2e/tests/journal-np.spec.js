// Журнал НП на локальном стенде (копия рабочей базы). Данные берутся из дампа,
// поэтому тесты привязаны к участку E2E_AREA_ID (по умолчанию 35 «ПЕЧЬ 1» лейаута BRL1).
const { test, expect } = require("../fixtures")

const AREA_ID = process.env.E2E_AREA_ID || "35"
const JOURNAL_URL = `/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/${AREA_ID}`

// на Бору остаётся «НП», на остальных площадках пишется «несоответствующая продукция»
const np = (location) => (location === "Bor" ? "НП" : "несоответствующей продукции")
const journalTitle = (location) => new RegExp("^Журнал " + np(location) + " /")
const manualEntryTitle = (location) => "Добавление в ручной журнал " + np(location) + ":"
// на кнопке короткая подпись, полная фраза - во всплывающей подсказке и в заголовке диалога
const manualEntryButton = (page) => page.getByRole("button", { name: "Добавить вручную" })
const dialog = (page) => page.locator(".v-dialog--active")

// поле диалога по подписи: в разметке это <div.col><span>Подпись:</span><v-input/></div>
const field = (page, label) =>
	dialog(page).locator("div.col", { has: page.locator("span", { hasText: new RegExp(`^${label}:?\\s*$`) }) }).first()

test.describe("журнал НП", () => {
	test.beforeEach(async ({ page, location }) => {
		await page.goto(JOURNAL_URL)
		await expect(page.getByText(journalTitle(location))).toBeVisible()
		await expect(page.getByText("Загрузка данных...")).toBeHidden()
	})

	test("показывает таблицу журнала или «Список пуст»", async ({ page }) => {
		await expect(page.getByText("Список пуст").or(page.getByText("Мастер/Участок"))).toBeVisible()
	})

	test("панель фильтров открывается и закрывается", async ({ page }) => {
		const resetButton = page.getByRole("button", { name: "Сбросить фильтр" })
		await expect(resetButton).toBeHidden()

		await page.locator(".control-item", { hasText: "Показать фильтры" }).locator(".v-input--selection-controls__ripple").click()
		await expect(resetButton).toBeVisible()

		await page.locator(".control-item", { hasText: "Показать фильтры" }).locator(".v-input--selection-controls__ripple").click()
		await expect(resetButton).toBeHidden()
	})

	test.describe("ручное добавление в журнал НП", () => {
		test.beforeEach(async ({ page, location }) => {
			await manualEntryButton(page).click()
			await expect(page.getByText(manualEntryTitle(location))).toBeVisible()
		})

		test("поле «Артикль» стоит выше поля «Модель»", async ({ page }) => {
			const article = await field(page, "Артикль").boundingBox()
			const model = await field(page, "Модель").boundingBox()

			expect(article.y).toBeLessThan(model.y)
		})

		test("категории брака грузятся для участка из «Откуда»", async ({ page }) => {
			const categoriesRequest = page.waitForRequest(
				(request) =>
					request.url().endsWith("/master_workplace/list_defects_area") &&
					request.method() === "POST" &&
					request.postDataJSON()?.id_area !== Number(AREA_ID) &&
					request.postDataJSON()?.id_area !== AREA_ID
			)

			// любой другой участок лейаута, не тот, что в адресе страницы
			await field(page, "Откуда").locator(".v-input__slot").click()
			const otherArea = page.getByRole("option").filter({ hasNotText: /^ПЕЧЬ 1$/ }).first()
			await otherArea.click()

			const request = await categoriesRequest
			expect(request.postDataJSON().id_area).toBeTruthy()
		})

		test("категории участка с дефектами 1 уровня видны в выпадающем списке", async ({ page }) => {
			await field(page, "Откуда").locator(".v-input__slot").click()
			await page.getByRole("option", { name: "ПЕЧЬ 1", exact: true }).click()

			await field(page, "Категория брака").locator(".v-input__slot").click()
			await expect(page.getByRole("option", { name: "ЦАРАПИНА" })).toHaveCount(1)
		})
	})

	test("Jss: справочник артикулов грузится целиком при открытии диалога", async ({ page, location }) => {
		test.skip(location !== "Jss", "справочник целиком только вне Бора")

		const catalogRequest = page.waitForRequest(
			(request) =>
				request.url().endsWith("/ControlList/getmaterialname2articlelike") &&
				request.postDataJSON()?.article === ""
		)
		await manualEntryButton(page).click()

		await catalogRequest
	})

	test("Bor: поиск артикула стартует с 7 символов, справочник целиком не грузится", async ({ page, location }) => {
		test.skip(location !== "Bor", "поиск по SAP номеру только на Бору")

		const searches = []
		page.on("request", (request) => {
			if (request.url().endsWith("/ControlList/getmaterialname2articlelike")) {
				searches.push(request.postDataJSON()?.article)
			}
		})

		await manualEntryButton(page).click()
		await expect(page.getByText(manualEntryTitle(location))).toBeVisible()
		expect(searches).toEqual([])

		await field(page, "Артикль").locator('input[type="text"]').pressSequentially("123456")
		await page.waitForTimeout(500)
		expect(searches).toEqual([])

		await field(page, "Артикль").locator('input[type="text"]').pressSequentially("7")
		await expect.poll(() => searches).toContain("1234567")
	})
})

test("кнопка группового пересмотра ведёт в журнал", async ({ page, location }) => {
	await page.goto("/LayoutsList/")
	await page.getByRole("button", { name: "Рабочее место" }).nth(7).click()
	await page.getByText(new RegExp("^Групповое пересмотр " + np(location))).click()

	await expect(page).toHaveURL(/\/RevisionNp\/\d+/)
	await expect(page.getByText(journalTitle(location))).toBeVisible()
})
