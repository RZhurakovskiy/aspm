// e2e против локального стенда (см. e2e/README.md): фронт на :8080, бэкенд на :20000.
// Площадка (Jss или Bor) подменяется через /config.js отдельно для каждого проекта,
// поэтому достаточно одного dev-сервера. Для проекта bor бэкенд нужно запустить с TENANT=BOR.
const fs = require("fs")
const path = require("path")
const { defineConfig } = require("@playwright/test")

// минимальный разбор e2e/.env.local (учётные данные стенда, файл в .gitignore)
const localEnvFile = path.join(__dirname, ".env.local")
if (fs.existsSync(localEnvFile)) {
	for (const line of fs.readFileSync(localEnvFile, "utf8").split(/\r?\n/)) {
		const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
		if (match && !(match[1] in process.env)) process.env[match[1]] = match[2]
	}
}

const FRONT_URL = process.env.E2E_FRONT_URL || "http://localhost:8080"

const projectFor = (location) => ({
	name: location.toLowerCase(),
	testIgnore: /auth\.setup\.js/,
	dependencies: [`setup-${location.toLowerCase()}`],
	use: {
		location,
		storageState: path.join(__dirname, ".auth", `${location.toLowerCase()}.json`),
	},
})

const setupFor = (location) => ({
	name: `setup-${location.toLowerCase()}`,
	testMatch: /auth\.setup\.js/,
	use: { location },
})

module.exports = defineConfig({
	testDir: path.join(__dirname, "tests"),
	outputDir: path.join(__dirname, "..", "test-results"),
	reporter: [
		["list"],
		["html", { open: "never", outputFolder: path.join(__dirname, "..", "playwright-report") }],
	],
	// стенд один и данные общие, поэтому тесты идут последовательно
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 60_000,
	expect: { timeout: 10_000 },
	use: {
		baseURL: FRONT_URL,
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
	},
	webServer: {
		command: "pnpm run serve",
		cwd: path.join(__dirname, ".."),
		url: FRONT_URL,
		reuseExistingServer: true,
		timeout: 300_000,
	},
	projects: [setupFor("Jss"), projectFor("Jss"), setupFor("Bor"), projectFor("Bor")],
})
