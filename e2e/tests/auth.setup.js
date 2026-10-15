// Один раз входит в приложение и сохраняет сессию для тестов проекта.
const path = require("path")
const { test, expect } = require("../fixtures")

test("вход в приложение", async ({ page, location }) => {
	const login = process.env.E2E_LOGIN
	const password = process.env.E2E_PASSWORD
	expect(login && password, "задайте E2E_LOGIN и E2E_PASSWORD (см. e2e/.env.example)").toBeTruthy()

	// без сессии приложение перенаправит на страницу входа своей площадки
	await page.goto("/")
	await page.locator('input[type="password"]').fill(password)
	await page.locator('input[type="text"]').first().fill(login)
	await page.locator('input[type="password"]').press("Enter")

	await expect(page).toHaveURL(/\/LayoutsList/)

	// окно «Обновления» показывается после выхода новой версии и закрывается один раз
	const releaseNotes = page.getByText("Понятно", { exact: true })
	if (await releaseNotes.isVisible().catch(() => false)) {
		await releaseNotes.click()
	}

	await page.context().storageState({
		path: path.join(__dirname, "..", ".auth", `${location.toLowerCase()}.json`),
	})
})
