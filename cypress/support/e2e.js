// cypress/support/e2e.js

import './commands'

before(() => {
	cy.log('Запуск E2E-тестов...')
})

beforeEach(() => {
	cy.window().then(window => {
		window.localStorage.clear()
		window.sessionStorage.clear()
	})

	// cy.clearCookies();
})
