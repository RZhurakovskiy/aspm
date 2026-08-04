Cypress.Commands.add('login', (username = 'admin', password = 'admin') => {
	cy.intercept('POST', '/Auth/Login', {
		statusCode: 200,
		body: { expiresIn: '3600' },
	}).as('loginApi')

	cy.visit('/login')
	cy.get('[data-cy="login-username"]').type(username)
	cy.get('[data-cy="login-password"]').type(password)
	cy.get('[data-cy="login-submit"]').click()

	cy.wait('@loginApi')
	cy.url().should('include', '/LayoutsList')
	cy.window().its('localStorage.expiresTimeInToken').should('exist')
})
