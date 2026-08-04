// cypress.config.js
const { defineConfig } = require('cypress')

module.exports = defineConfig({
	e2e: {
		baseUrl: 'http://localhost:8080', // порт, который использует
		specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
		supportFile: 'cypress/support/e2e.js',
		setupNodeEvents(on, config) {
			// можно добавить хуки, плагины и проч
		},
	},
})
