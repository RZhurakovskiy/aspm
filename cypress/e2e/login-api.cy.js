/**
 * @file Тесты страницы входа в систему
 * Проверяют отображение, взаимодействие, валидацию и поведение при работе с API
 */

describe('Страница входа в систему', () => {
	// Селекторы
	const selectors = {
		logo: '[data-cy="login-logo"]',
		title: '[data-cy="login-title"]',
		username: '[data-cy="login-username"]',
		password: '[data-cy="login-password"]',
		togglePassword: '[data-cy="toggle-password-visibility"]',
		submit: '[data-cy="login-submit"]',
		guest: '[data-cy="login-guest"]',
		snackbar: '[data-cy="message-snackbar"]',
	};

	// Тестовые данные
	const credentials = {
		valid: { username: 'admin', password: 'admin' },
		invalid: { username: 'admin', password: 'wrong' },
		long: { username: 'a'.repeat(100), password: 'b'.repeat(100) },
		special: { username: 'user@test.com', password: 'pass!@#$%^&*()' },
	};

	// API-эндпоинты
	const endpoints = {
		login: '**/Auth/Login',
		loginGuest: '**/Auth/Login_guest',
		checkAuth: '**/Auth/CheckAuth',
	};

	beforeEach(() => {
		// Мок проверки аутентификации — пользователь не авторизован
		cy.intercept('POST', endpoints.checkAuth, {
			statusCode: 401,
			body: { message: 'Unauthorized' },
		}).as('checkAuth');

		// Открываем страницу входа
		cy.visit('/');
	});

	/**
	 * Проверяет наличие и видимость всех ключевых элементов интерфейса:
	 * логотип, заголовок, поля ввода, кнопки.
	 */
	it('должна отображать все элементы страницы входа', () => {
		cy.get(selectors.logo).should('be.visible');
		cy.get(selectors.title)
			.should('be.visible')
			.and('contain.text', 'ВХОД В СИСТЕМУ');
		cy.get(selectors.username)
			.should('be.visible')
			.and('have.attr', 'name', 'username');
		cy.get(selectors.password)
			.should('be.visible')
			.and('have.attr', 'name', 'current-password');
		cy.get(selectors.submit).should('be.visible').and('contain.text', 'войти');
		cy.get(selectors.guest)
			.should('be.visible')
			.and('contain.text', 'Войти как гость');
	});

	/**
	 * Проверяет, что при загрузке страницы фокус автоматически устанавливается
	 * на поле ввода имени пользователя.
	 */
	it('должна фокусироваться на поле имени пользователя при загрузке', () => {
		cy.get(selectors.username).should('be.focused');
	});

	/**
	 * Проверяет функциональность переключения видимости пароля.
	 * При клике на иконку тип поля меняется с password на text и обратно.
	 */
	it('должна переключать видимость пароля', () => {
		cy.get(selectors.password).should('have.attr', 'type', 'password');
		cy.get(selectors.togglePassword).click();
		cy.get(selectors.password).should('have.attr', 'type', 'text');
		cy.get(selectors.togglePassword).click();
		cy.get(selectors.password).should('have.attr', 'type', 'password');
	});

	/**
	 * Проверяет корректность ввода данных в поля формы.
	 * Введённые значения должны сохраняться и соответствовать ожидаемым.
	 */
	it('должна обрабатывать ввод данных в поля формы', () => {
		cy.get(selectors.username)
			.type(credentials.valid.username)
			.should('have.value', credentials.valid.username);

		cy.get(selectors.password)
			.type(credentials.valid.password)
			.should('have.value', credentials.valid.password);
	});

	/**
	 * Проверяет отправку формы по нажатию Enter в поле пароля.
	 * После успешного ответа от API происходит редирект на /LayoutsList.
	 */
	it('должна отправлять форму по нажатию Enter', () => {
		cy.intercept('POST', endpoints.login, {
			statusCode: 200,
			body: { expiresIn: '3600' },
		}).as('loginRequest');

		cy.intercept('POST', endpoints.checkAuth, {
			statusCode: 200,
			body: { role: 'user', fullname: 'Test User', expiresIn: '3600' },
		}).as('checkAuthAfterLogin');

		cy.get(selectors.username).type(credentials.valid.username);
		cy.get(selectors.password).type(credentials.valid.password);
		cy.get(selectors.password).type('{enter}');

		cy.wait('@loginRequest').its('request.body').should('deep.equal', {
			login: credentials.valid.username,
			password: credentials.valid.password,
		});

		cy.url().should('include', '/LayoutsList');
	});

	/**
	 * Проверяет состояние загрузки кнопки входа во время отправки запроса.
	 * Кнопка должна быть отключена во время запроса и включена после.
	 */
	it('должна показывать состояние загрузки при отправке формы', () => {
		cy.intercept('POST', endpoints.login, {
			statusCode: 200,
			body: { expiresIn: '3600' },
			delay: 1000,
		}).as('slowLoginRequest');

		cy.intercept('POST', endpoints.checkAuth, {
			statusCode: 200,
			body: { role: 'user', fullname: 'Test User', expiresIn: '3600' },
		}).as('checkAuthAfterLogin');

		cy.get(selectors.username).type(credentials.valid.username);
		cy.get(selectors.password).type(credentials.valid.password);
		cy.get(selectors.submit).click();

		cy.get(selectors.submit).should('be.disabled');
		cy.wait('@slowLoginRequest');
		cy.get(selectors.submit).should('not.be.disabled');
		cy.url().should('include', '/LayoutsList');
	});

	/**
	 * Проверяет отображение сообщения об ошибке при неверных данных.
	 * Переход на другую страницу не должен происходить.
	 */
	it('должна показывать сообщение об ошибке при неверных данных', () => {
		cy.intercept('POST', endpoints.login, {
			statusCode: 401,
			body: { message: 'Unauthorized' },
		}).as('failedLoginRequest');

		cy.get(selectors.username).type(credentials.invalid.username);
		cy.get(selectors.password).type(credentials.invalid.password);
		cy.get(selectors.submit).click();

		cy.wait('@failedLoginRequest');
		cy.get(selectors.snackbar)
			.should('exist')
			.and('contain.text', 'Введен неверный пароль!');
		cy.url().should('not.include', '/LayoutsList');
	});

	/**
	 * Проверяет функциональность входа как гостя.
	 * После успешного запроса происходит редирект на /LayoutsList.
	 */
	it('должна обрабатывать вход как гость', () => {
		cy.intercept('POST', endpoints.loginGuest, {
			statusCode: 200,
			body: { message: 'Guest login successful' },
			delay: 1000,
		}).as('guestLoginRequest');

		cy.intercept('POST', endpoints.checkAuth, {
			statusCode: 200,
			body: { role: 'guest', fullname: 'Guest User', expiresIn: '3600' },
		}).as('checkAuthAfterGuestLogin');

		cy.get(selectors.guest).click();
		cy.get(selectors.guest).should('be.disabled');
		cy.wait('@guestLoginRequest');
		cy.get(selectors.guest).should('not.be.disabled');
		cy.url().should('include', '/LayoutsList');
	});

	/**
	 * Проверяет поведение формы при попытке отправки с пустыми полями.
	 * Поля должны сохранять пустое состояние.
	 */
	it('должна валидировать пустые поля', () => {
		cy.get(selectors.submit).click();
		cy.get(selectors.username).should('have.value', '');
		cy.get(selectors.password).should('have.value', '');
	});

	/**
	 * Проверяет корректность обработки длинных строк в полях ввода.
	 */
	it('должна корректно работать с длинными значениями', () => {
		cy.get(selectors.username).type(credentials.long.username);
		cy.get(selectors.password).type(credentials.long.password);

		cy.get(selectors.username).should('have.value', credentials.long.username);
		cy.get(selectors.password).should('have.value', credentials.long.password);
	});

	/**
	 * Проверяет корректность ввода специальных символов в логин и пароль.
	 */
	it('должна корректно работать с специальными символами', () => {
		cy.get(selectors.username).type(credentials.special.username);
		cy.get(selectors.password).type(credentials.special.password);

		cy.get(selectors.username).should(
			'have.value',
			credentials.special.username
		);
		cy.get(selectors.password).should(
			'have.value',
			credentials.special.password
		);
	});
});
