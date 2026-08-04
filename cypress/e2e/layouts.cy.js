describe('Компонент Перечень информационных табло (LayoutsList)', () => {
	// --- Константы ---
	const ROUTES = {
		layoutList: '**/andon/getLayoutList',
		checkAuth: '**/Auth/CheckAuth',
	}

	const MOCK_DATA = {
		layouts: [
			{ id: 1, title: 'Линия 1', image: 'layout1.jpg' },
			{ id: 2, title: 'Линия 2', image: 'layout2.png' },
		],
		user: {
			role: 'администратор',
			fullname: 'Test User',
			expiresIn: '3600',
		},
	}

	const SELECTORS = {
		pageTitle: '[data-cy="page-title"]',
		layoutButton: '[data-cy="layout-button"]',
		addButton: '[data-cy="add-layout-button"]',
		layoutCard: '[data-cy="layout-card"]',
	}

	// --- Вспомогательные функции ---
	const visitPage = () => {
		cy.visit('/LayoutsList')
	}

	// --- Хуки ---
	beforeEach(() => {
		cy.clearCookies()
		cy.clearLocalStorage()

		// ГЛОБАЛЬНЫЙ МОК: работает на ВСЕ запросы к CheckAuth в течение всего теста
		// По умолчанию — администратор
		cy.intercept('POST', /\/Auth\/CheckAuth$/, req => {
			req.reply({
				statusCode: 200,
				body: { ...MOCK_DATA.user, role: 'администратор' },
			})
		})

		// ГЛОБАЛЬНЫЙ МОК для списка лэйаутов (по умолчанию — полный список)
		cy.intercept('GET', ROUTES.layoutList, {
			statusCode: 200,
			body: MOCK_DATA.layouts,
		})
	})

	// --- Тесты ---
	context('Отображение базовых элементов', () => {
		beforeEach(() => {
			visitPage()
		})

		it('должен отображать заголовок страницы', () => {
			cy.contains('ПЕРЕЧЕНЬ ИНФОРМАЦИОННЫХ ТАБЛО').should('be.visible')
		})

		it('должен отображать все лэйауты из API', () => {
			cy.get(SELECTORS.layoutButton).should(
				'have.length',
				MOCK_DATA.layouts.length
			)

			MOCK_DATA.layouts.forEach(layout => {
				cy.contains(layout.title).should('be.visible')
			})
		})
	})

	context('Права доступа по ролям', () => {
		const testCases = [
			{
				role: 'администратор',
				shouldShowLayoutButton: true,
				shouldShowAddButton: true,
			},
			{
				role: 'менеджер',
				shouldShowLayoutButton: true,
				shouldShowAddButton: true,
			},
			{
				role: 'сотрудник',
				shouldShowLayoutButton: false,
				shouldShowAddButton: true,
			},
			{
				role: 'наблюдатель',
				shouldShowLayoutButton: true,
				shouldShowAddButton: false,
			},
		]

		testCases.forEach(
			({ role, shouldShowLayoutButton, shouldShowAddButton }) => {
				context(`Роль: ${role}`, () => {
					beforeEach(() => {
						// Переопределяем мок CheckAuth для нужной роли
						cy.intercept('POST', ROUTES.checkAuth, {
							statusCode: 200,
							body: { ...MOCK_DATA.user, role },
						})
						visitPage()
					})

					it(`кнопка "Информационное табло" ${
						shouldShowLayoutButton ? 'отображается' : 'скрыта'
					}`, () => {
						const assertion = shouldShowLayoutButton ? 'exist' : 'not.exist'
						cy.get(SELECTORS.layoutButton).should(assertion)

						if (shouldShowLayoutButton) {
							cy.get(SELECTORS.layoutButton)
								.first()
								.should('contain.text', 'Информационное табло')
						}
					})

					it(`кнопка "Добавить информационное табло" ${
						shouldShowAddButton ? 'отображается' : 'скрыта'
					}`, () => {
						const assertion = shouldShowAddButton ? 'be.visible' : 'not.exist'
						cy.contains('button', 'Добавить информационное табло').should(
							assertion
						)
					})
				})
			}
		)
	})

	context('Навигация', () => {
		beforeEach(() => {
			visitPage()
		})

		it('должна перейти на страницу лэйаута при клике на кнопку', () => {
			const targetLayout = MOCK_DATA.layouts[0]

			cy.get(SELECTORS.layoutButton).first().click()

			cy.url().should(
				'include',
				`/LayoutsList/ChoosenLayout/${targetLayout.id}`
			)
		})

		it('должна корректно обрабатывать клик на разные лэйауты', () => {
			MOCK_DATA.layouts.forEach((layout, index) => {
				cy.get(SELECTORS.layoutButton).eq(index).click()
				cy.url().should('include', `/LayoutsList/ChoosenLayout/${layout.id}`)
				cy.go('back')
			})
		})
	})

	context('Обработка ошибок', () => {
		it('должен корректно обрабатывать ошибку загрузки списка', () => {
			// Переопределяем только layoutList — CheckAuth остаётся 200
			cy.intercept('GET', ROUTES.layoutList, {
				statusCode: 500,
				body: { error: 'Server error' },
			})

			cy.visit('/LayoutsList')

			cy.get(SELECTORS.layoutButton).should('not.exist')
		})

		it('должен обрабатывать пустой список лэйаутов', () => {
			cy.intercept('GET', ROUTES.layoutList, {
				statusCode: 200,
				body: [],
			})

			cy.visit('/LayoutsList')

			cy.get(SELECTORS.layoutButton).should('not.exist')
		})
	})
})
