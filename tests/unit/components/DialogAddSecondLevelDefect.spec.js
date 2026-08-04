/**
 * @file DialogAddSecondLevelDefect.spec.js
 * @description Набор модульных тестов для компонента 'DialogAddSecondLevelDefect.vue'.
 * Проверяет корректность передачи данных и использование Vuex:
 * - Использование правильных геттеров для получения состояния
 * - Вызов правильных экшенов с правильными параметрами
 * - Проверка локального состояния компонента
 */
import WindowAddDefectSecondLevel from '@/components/defects-administration/WindowAddDefectSecondLevel.vue'

import { createLocalVue, mount } from '@vue/test-utils'
import Vuex from 'vuex'

const localVue = createLocalVue()
localVue.use(Vuex)

const BaseDialogStub = {
	name: 'BaseDialog',
	props: ['value', 'width'],
	template:
		'<div class="base-dialog-stub"><slot name="header" /><slot /><slot name="footer" /></div>',
}

const vuetifyStubs = {
	'v-text-field': {
		props: ['label', 'required', 'solo', 'dense', 'value'],
		template:
			'<input :value="value" @input="$emit(\'input\', $event.target.value)" :placeholder="label" />',
	},
	'v-btn': {
		props: ['disabled'],
		template:
			'<button @click="$listeners.click" :disabled="disabled"><slot /></button>',
	},
}

/**
 * Фабрика монтирования компонента 'WindowAddDefectSecondLevel' с преднастроенным окружением.
 * Гарантирует наличие моков Vuex и предоставляет дефолтные стабы.
 *
 * @param {Object} [overrides] Пользовательские переопределения настроек монтирования.
 * @param {Object} [overrides.store] Переопределение Vuex Store.
 * @param {Object} [overrides.stubs] Переопределение стабов компонентов.
 * @param {Object} [overrides.mocks] Моки для инстанса Vue.
 * @returns {import('@vue/test-utils').Wrapper<Vue>} Обёртка смонтированного компонента.
 */
function mountComponent(overrides = {}) {
	// Моки действий Vuex
	const mockToggleModal = jest.fn()
	const mockClearCurrentEditItem = jest.fn()
	const mockFetchAddDefect = jest.fn(() => Promise.resolve())
	const mockFetchGetDefects = jest.fn(() => Promise.resolve())
	const mockShowLoader = jest.fn()
	const mockUpdateProgress = jest.fn()
	const mockHideLoader = jest.fn()

	const stateModalWindow = {
		namespaced: true,
		getters: {
			getStateWindowAddSecondLevelDefect: () => true, // По умолчанию окно открыто
		},
		actions: {
			toggleModalAddSecondDefect: mockToggleModal,
			clearCurrentEditItemAndClose: mockClearCurrentEditItem,
		},
	}

	const addSecondLevelDefects = {
		namespaced: true,
		actions: {
			fetchAddSecondLevelDefects: mockFetchAddDefect,
		},
	}

	const getSecondLevelDefects = {
		namespaced: true,
		actions: {
			fetchSecondLevelDefects: mockFetchGetDefects,
		},
	}

	const systemLoader = {
		namespaced: true,
		actions: {
			showLoader: mockShowLoader,
			updateProgress: mockUpdateProgress,
			hideLoader: mockHideLoader,
		},
	}

	const store = new Vuex.Store({
		modules: {
			stateModalWindow,
			addSecondLevelDefects,
			getSecondLevelDefects,
			systemLoader,
		},
	})

	return {
		wrapper: mount(WindowAddDefectSecondLevel, {
			localVue,
			store,
			stubs: {
				BaseDialog: BaseDialogStub,
				...vuetifyStubs,
				...overrides.stubs,
			},
			mocks: {
				...overrides.mocks,
			},
			...overrides,
		}),

		actions: {
			toggleModalAddSecondDefect: mockToggleModal,
			clearCurrentEditItemAndClose: mockClearCurrentEditItem,
			fetchAddSecondLevelDefects: mockFetchAddDefect,
			fetchSecondLevelDefects: mockFetchGetDefects,
			showLoader: mockShowLoader,
			updateProgress: mockUpdateProgress,
			hideLoader: mockHideLoader,
		},
	}
}

describe('WindowAddDefectSecondLevel.vue', () => {
	afterEach(() => {
		jest.clearAllMocks()
	})

	/**
	 * Проверяет, что компонент использует правильный геттер для получения состояния модального окна.
	 */
	it('использует правильный геттер для получения состояния модального окна', () => {
		const mockGetState = jest.fn(() => true)
		const stateModalWindow = {
			namespaced: true,
			getters: {
				getStateWindowAddSecondLevelDefect: mockGetState,
			},
			actions: {
				toggleModalAddSecondDefect: jest.fn(),
				clearCurrentEditItemAndClose: jest.fn(),
			},
		}

		const store = new Vuex.Store({
			modules: {
				stateModalWindow,
				addSecondLevelDefects: {
					namespaced: true,
					actions: { fetchAddSecondLevelDefects: jest.fn() },
				},
				getSecondLevelDefects: {
					namespaced: true,
					actions: { fetchSecondLevelDefects: jest.fn() },
				},
				systemLoader: {
					namespaced: true,
					actions: {
						showLoader: jest.fn(),
						updateProgress: jest.fn(),
						hideLoader: jest.fn(),
					},
				},
			},
		})

		const wrapper = mount(WindowAddDefectSecondLevel, {
			localVue,
			store,
			stubs: {
				BaseDialog: BaseDialogStub,
				...vuetifyStubs,
			},
		})

		expect(mockGetState).toHaveBeenCalled()

		expect(wrapper.vm.getStateWindowAddSecondLevelDefect).toBe(true)
	})

	/**
	 * Проверяет, что при вызове метода close вызывается правильный экшен Vuex.
	 */
	it('вызывает toggleModalAddSecondDefect при закрытии окна', () => {
		const { wrapper, actions } = mountComponent()

		wrapper.vm.close()

		expect(actions.toggleModalAddSecondDefect).toHaveBeenCalled()
		expect(actions.toggleModalAddSecondDefect).toHaveBeenCalledTimes(1)
	})

	/**
	 * Проверяет, что при вызове onDialogInput с false вызывается метод close.
	 */
	it('вызывает close при onDialogInput(false)', () => {
		const { wrapper } = mountComponent()
		const closeSpy = jest.spyOn(wrapper.vm, 'close')

		wrapper.vm.onDialogInput(false)

		expect(closeSpy).toHaveBeenCalled()
	})

	/**
	 * @function
	 * @name testSuccessfulSaveDispatchesCorrectActions
	 * @description
	 * Проверяет, что при успешном выполнении метода save компонент вызывает ожидаемые экшены Vuex
	 * с корректными аргументами. Учитывает, что экшены Vuex получают объект контекста первым
	 * аргументом, а также могут получать `undefined` в качестве второго аргумента, если
	 * `dispatch` вызывается без payload.
	 * Тестирует:
	 * - Вызов `systemLoader/showLoader` с ожидаемым объектом параметров.
	 * - Вызов `addSecondLevelDefects/fetchAddSecondLevelDefects` с payload `{ title: ... }`.
	 * - Вызов `getSecondLevelDefects/fetchSecondLevelDefects` без payload (передаётся `undefined`).
	 * - Вызов `systemLoader/hideLoader` без payload (передаётся `undefined`).
	 * - Вызов `stateModalWindow/toggleModalAddSecondDefect` без payload (передаётся `undefined`).
	 * - Вызов `stateModalWindow/clearCurrentEditItemAndClose` без payload (передаётся `undefined`).
	 */
	it('вызывает правильные экшены Vuex при успешном сохранении', async () => {
		const { wrapper, actions } = mountComponent()
		const title = 'Тестовый дефект'
		await wrapper.setData({ localDefectSecondLevelTitle: title })

		// Замокаем setTimeout, чтобы избежать ожидания
		const originalSetTimeout = global.setTimeout
		global.setTimeout = (fn, delay) => {
			// Вызываем функцию сразу, но асинхронно
			return originalSetTimeout(fn, 0)
		}

		// Вызываем метод save
		await wrapper.vm.save()

		// Восстанавливаем оригинальный setTimeout
		global.setTimeout = originalSetTimeout

		// Проверяем, что экшены были вызваны с правильными параметрами
		// При вызове через $store.dispatch('module/action', payload), мок получает:
		// - первый аргумент: объект контекста Vuex ({ dispatch, commit, getters, state, ... })
		// - второй аргумент: payload (или undefined, если payload не передан)

		// showLoader вызывается с объектом контекста и объектом параметров
		expect(actions.showLoader).toHaveBeenCalledWith(
			expect.any(Object), // контекст Vuex
			{
				title: 'Добавление дефекта 2-го уровня',
				subtitle: 'Обработка запроса...',
				showProgress: true,
			}
		)

		// payload - это объект { title: и тд }
		expect(actions.fetchAddSecondLevelDefects).toHaveBeenCalledWith(
			expect.any(Object),
			{ title }
		)

		expect(actions.fetchSecondLevelDefects).toHaveBeenCalledWith(
			expect.any(Object),
			undefined
		)

		expect(actions.hideLoader).toHaveBeenCalledWith(
			expect.any(Object),
			undefined
		)

		expect(actions.toggleModalAddSecondDefect).toHaveBeenCalledWith(
			expect.any(Object),
			undefined
		)
		expect(actions.clearCurrentEditItemAndClose).toHaveBeenCalledWith(
			expect.any(Object),
			undefined
		)
	})

	/**
	 * Проверяет, что вычисляемое свойство isFormValid корректно определяет валидность формы.
	 */
	it('вычисляемое свойство isFormValid корректно определяет валидность', () => {
		const { wrapper } = mountComponent()

		// Пустая строка
		wrapper.setData({ localDefectSecondLevelTitle: '' })
		expect(wrapper.vm.isFormValid).toBe(false)

		// Только пробелы
		wrapper.setData({ localDefectSecondLevelTitle: '   ' })
		expect(wrapper.vm.isFormValid).toBe(false)

		// Непустая строка
		wrapper.setData({ localDefectSecondLevelTitle: 'Тест' })
		expect(wrapper.vm.isFormValid).toBe(true)
	})

	/**
	 * Проверяет, что локальное состояние компонента инициализируется корректно.
	 */
	it('локальное состояние компонента инициализировано корректно', () => {
		const { wrapper } = mountComponent()

		expect(wrapper.vm.localDefectSecondLevelTitle).toBe('')
	})
})
