describe('Страница входа в систему', () => {
	beforeEach(() => {
		cy.intercept('POST', '**/Auth/CheckAuth', {
			statusCode: 401,
			body: { message: 'Unauthorized' },
		}).as('checkAuth');

		cy.visit('/');
	});

	/**
	 * Проверяет, что все ключевые элементы интерфейса страницы входа присутствуют и видимы:
	 * логотип, заголовок, поля ввода логина и пароля, кнопки входа и входа как гость.
	 */
	it('должна отображать все элементы страницы входа', () => {
		cy.get('[data-cy="login-logo"]').should('be.visible');
		cy.get('[data-cy="login-title"]')
			.should('be.visible')
			.and('contain.text', 'ВХОД В СИСТЕМУ');
		cy.get('[data-cy="login-username"]')
			.should('be.visible')
			.and('have.attr', 'name', 'username');
		cy.get('[data-cy="login-password"]')
			.should('be.visible')
			.and('have.attr', 'name', 'current-password');
		cy.get('[data-cy="login-submit"]')
			.should('be.visible')
			.and('contain.text', 'войти');
		cy.get('[data-cy="login-guest"]')
			.should('be.visible')
			.and('contain.text', 'Войти как гость');
	});

	/**
	 * Проверяет, что при загрузке страницы фокус автоматически устанавливается
	 * на поле ввода имени пользователя.
	 */
	it('должна фокусироваться на поле имени пользователя при загрузке', () => {
		cy.get('[data-cy="login-username"]').should('be.focused');
	});

	/**
	 * Проверяет функциональность переключения видимости пароля:
	 * при клике на иконку пароль должен становиться видимым/скрытым.
	 */
	it('должна переключать видимость пароля', () => {
		cy.get('[data-cy="login-password"]').should(
			'have.attr',
			'type',
			'password'
		);
		cy.get('[data-cy="toggle-password-visibility"]').click();
		cy.get('[data-cy="login-password"]').should('have.attr', 'type', 'text');
		cy.get('[data-cy="toggle-password-visibility"]').click();
		cy.get('[data-cy="login-password"]').should(
			'have.attr',
			'type',
			'password'
		);
	});

	/**
	 * Проверяет корректность ввода данных в поля формы:
	 * введённые значения логина и пароля должны соответствовать ожидаемым.
	 */
	it('должна обрабатывать ввод данных в поля формы', () => {
		const testUsername = 'admin';
		const testPassword = 'admin';

		cy.get('[data-cy="login-username"]')
			.type(testUsername)
			.should('have.value', testUsername);

		cy.get('[data-cy="login-password"]')
			.type(testPassword)
			.should('have.value', testPassword);
	});

	/**
	 * Проверяет, что форма отправляется при нажатии Enter в поле пароля,
	 * и происходит редирект на страницу LayoutsList после успешного входа.
	 */
	it('должна отправлять форму по нажатию Enter', () => {
		cy.intercept('POST', '**/Auth/Login', {
			statusCode: 200,
			body: { expiresIn: '3600' },
		}).as('loginRequest');

		cy.intercept('POST', '**/Auth/CheckAuth', {
			statusCode: 200,
			body: { role: 'user', fullname: 'Test User', expiresIn: '3600' },
		}).as('checkAuthAfterLogin');

		cy.get('[data-cy="login-username"]').type('admin');
		cy.get('[data-cy="login-password"]').type('admin');
		cy.get('[data-cy="login-password"]').type('{enter}');

		cy.wait('@loginRequest');
		cy.get('@loginRequest').its('request.body').should('deep.equal', {
			login: 'admin',
			password: 'admin',
		});
		cy.url().should('include', '/LayoutsList');
	});

	/**
	 * Проверяет состояние загрузки кнопки входа во время отправки запроса:
	 * кнопка должна быть заблокирована, пока идёт запрос, и разблокирована после его завершения.
	 */
	it('должна показывать состояние загрузки при отправке формы', () => {
		cy.intercept('POST', '**/Auth/Login', {
			statusCode: 200,
			body: { expiresIn: '3600' },
			delay: 1000,
		}).as('slowLoginRequest');

		cy.intercept('POST', '**/Auth/CheckAuth', {
			statusCode: 200,
			body: { role: 'user', fullname: 'Test User', expiresIn: '3600' },
		}).as('checkAuthAfterLogin');

		cy.get('[data-cy="login-username"]').type('admin');
		cy.get('[data-cy="login-password"]').type('admin');
		cy.get('[data-cy="login-submit"]').click();

		cy.get('[data-cy="login-submit"]').should('be.disabled');
		cy.wait('@slowLoginRequest');
		cy.get('[data-cy="login-submit"]').should('not.be.disabled');
		cy.url().should('include', '/LayoutsList');
	});

	/**
	 * Проверяет отображение сообщения об ошибке при неверных данных для входа.
	 * Также проверяется, что переход на другую страницу не происходит.
	 */
	it('должна показывать сообщение об ошибке при неверных данных', () => {
		cy.intercept('POST', '**/Auth/Login', {
			statusCode: 401,
			body: { message: 'Unauthorized' },
		}).as('failedLoginRequest');

		cy.get('[data-cy="login-username"]').type('admin');
		cy.get('[data-cy="login-password"]').type('admin1');
		cy.get('[data-cy="login-submit"]').click();

		cy.wait('@failedLoginRequest');
		cy.get('[data-cy="message-snackbar"]').should('exist');
		cy.get('[data-cy="message-snackbar"]').should(
			'contain.text',
			'Введен неверный пароль!'
		);
		cy.url().should('not.include', '/LayoutsList');
	});

	/**
	 * Проверяет функциональность входа как гостя: отправка запроса, проверка аутентификации
	 * и редирект на страницу LayoutsList.
	 */
	it('должна обрабатывать вход как гость', () => {
		cy.intercept('POST', '**/Auth/Login_guest', {
			statusCode: 200,
			body: { message: 'Guest login successful' },
			delay: 1000,
		}).as('guestLoginRequest');

		cy.intercept('POST', '**/Auth/CheckAuth', {
			statusCode: 200,
			body: { role: 'guest', fullname: 'Guest User', expiresIn: '3600' },
		}).as('checkAuthAfterGuestLogin');

		cy.get('[data-cy="login-guest"]').click();
		cy.get('[data-cy="login-guest"]').should('be.disabled');
		cy.wait('@guestLoginRequest');
		cy.get('[data-cy="login-guest"]').should('not.be.disabled');
		cy.url().should('include', '/LayoutsList');
	});

	/**
	 * Проверяет поведение формы при попытке отправки с пустыми полями:
	 * данные не должны исчезать, но валидация может быть на уровне бэкенда.
	 */
	it('должна валидировать пустые поля', () => {
		cy.get('[data-cy="login-submit"]').click();
		cy.get('[data-cy="login-username"]').should('have.value', '');
		cy.get('[data-cy="login-password"]').should('have.value', '');
	});

	/**
	 * Проверяет корректность обработки длинных строк в полях ввода логина и пароля.
	 */
	it('должна корректно работать с длинными значениями', () => {
		const longUsername = 'a'.repeat(100);
		const longPassword = 'b'.repeat(100);

		cy.get('[data-cy="login-username"]').type(longUsername);
		cy.get('[data-cy="login-password"]').type(longPassword);

		cy.get('[data-cy="login-username"]').should('have.value', longUsername);
		cy.get('[data-cy="login-password"]').should('have.value', longPassword);
	});

	/**
	 * Проверяет корректность ввода специальных символов в поля логина и пароля,
	 * включая символы электронной почты и спецсимволы в пароле.
	 */
	it('должна корректно работать с специальными символами', () => {
		const specialUsername = 'user@test.com';
		const specialPassword = 'pass!@#$%^&*()';

		cy.get('[data-cy="login-username"]').type(specialUsername);
		cy.get('[data-cy="login-password"]').type(specialPassword);

		cy.get('[data-cy="login-username"]').should('have.value', specialUsername);
		cy.get('[data-cy="login-password"]').should('have.value', specialPassword);
	});
});
