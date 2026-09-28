/**
 * @file OpenEditShiftDialog.spec.js
 * @description Модульные тесты для компонента `OpenEditShiftDialog.vue`.
 * Проверяется бизнес-логика кнопки "сохранить":
 * - При активном флаге 18 Way и наличии моделей предыдущей смены — открывается окно переноса моделей (prevModel = true).
 * - При активном флаге 18 Way и пустом списке моделей — эмитится событие `openingShift` с payload.
 * - При неактивном флаге 18 Way — эмитится событие `openingShift`.
 *
 * Окружение тестов:
 * - Jest 27
 * - Vue 2.7.x
 * - @vue/test-utils 1.x
 * - Трансформер @vue/vue2-jest
 *
 * Как запустить только этот файл:
 * ```bash
 * npm run test:unit -- tests/unit/components/OpenEditShiftDialog.spec.js
 * ```
 *
 * Примечания:
 * - Стаб `BaseDialog` упрощён до контейнера со слотами.
 * - Для надёжности вместо клика по кнопке вызывается метод `openingShift()` напрямую,
 *   чтобы не зависеть от реализации стабов Vuetify-кнопок.
 */
import OpenEditShiftDialog from '@/components/masterReport/dialog-window/OpenEditShiftDialog.vue'
import { createLocalVue, shallowMount } from '@vue/test-utils'
import Vuex from 'vuex'

const localVue = createLocalVue()
localVue.use(Vuex)

function createStore({ flag18Way = false, models = [], dataH = [] } = {}) {
	return new Vuex.Store({
		modules: {
			getAreaTitle: {
				namespaced: true,
				getters: {
					getFlag18Way: () => flag18Way,
				},
			},
			getPreviosModelShift: {
				namespaced: true,
				getters: {
					getPreviosShiftModelsData: () => models,
					getPreviosShiftDataH: () => dataH,
				},
				actions: {
					fetchPreviosModelShift: jest.fn().mockResolvedValue(),
				},
			},
			addShift2Area: {
				namespaced: true,
				getters: {
					getModelId: () => 777,
				},
				actions: {
					openShiftEdit: jest.fn().mockResolvedValue(),
				},
			},
		},
	})
}

function mountComponent({ flag18Way = false, models = [], dataH = [] } = {}) {
	const store = createStore({ flag18Way, models, dataH })

	const wrapper = shallowMount(OpenEditShiftDialog, {
		localVue,
		store,
		stubs: {
			BaseDialog: {
				template:
					'<div><slot name="header"/><slot/><slot name="footer"/></div>',
				props: ['value', 'width', 'maxWidth'],
			},
			CalenarDate: {
				template: '<div />',
				props: ['value', 'dateLabel'],
			},
		},
		mocks: {
			$route: { params: { id: 123 } },
			$router: { push: jest.fn() },
			$toast: { error: jest.fn(), success: jest.fn() },
		},
		propsData: {
			isOpenShifDialog: true,
			modelToPrevShift: [],
			mastersList: [{ id: 1, full_name: 'Мастер' }],
			date: {},
			master: 1,
			shift: '1',
			timeShift: '480',
			personalQnt: '10',
			dialogTitle: 'Открытие новой смены',
			dateStr: '01.01.2025',
			flag18Way,
		},
	})

	return { wrapper, store }
}

describe('OpenEditShiftDialog.vue — логика открытия окна переноса моделей', () => {
	async function flushAll(wrapper) {
		await wrapper.vm.$nextTick()
		await Promise.resolve()
		await wrapper.vm.$nextTick()
	}

	test('flag18Way=true и есть модели → открывается окно переноса (prevModel = true)', async () => {
		const models = [{ id: 11, article: 'A1', model: 'M1' }]
		const { wrapper } = mountComponent({ flag18Way: true, models })

		await wrapper.vm.openingShift()
		await flushAll(wrapper)

		expect(wrapper.vm.prevModel).toBe(true)
	})

	test('flag18Way=true и моделей нет → эмитится openingShift', async () => {
		const { wrapper } = mountComponent({ flag18Way: true, models: [] })

		await wrapper.vm.openingShift()
		await flushAll(wrapper)

		const emitted = wrapper.emitted().openingShift
		expect(emitted).toBeTruthy()

		const payload = emitted[0][0]
		expect(payload).toMatchObject({
			master_id: 1,
			shift: '1',
			time_shift: '480',
			quantity_personnel: '10',
		})
	})

	test('flag18Way=false → эмитится openingShift', async () => {
		const { wrapper } = mountComponent({ flag18Way: false })

		await wrapper.vm.openingShift()
		await flushAll(wrapper)

		expect(wrapper.emitted().openingShift).toBeTruthy()
	})
})

describe('OpenEditShiftDialog.vue — смена под графиком смен', () => {
	it('обычная смена: время редактируется, подсказки нет', () => {
		const { wrapper } = mountComponent()

		expect(wrapper.vm.isScheduleBound).toBe(false)
		expect(wrapper.vm.scheduleHint).toBe('')
	})

	it('смена под графиком: время заблокировано, в подсказке границы по графику', async () => {
		const { wrapper } = mountComponent()
		await wrapper.setProps({ isScheduleBound: true, scheduleRange: '08:00–16:00' })

		expect(wrapper.vm.scheduleHint).toBe(
			'Время смены взято из графика смен (08:00–16:00) и вручную не меняется'
		)
		// в тестовом окружении поле Vuetify рендерится заглушкой с теми же атрибутами
		const timeFields = wrapper.findAll('[label*="время смены"]').wrappers
		expect(timeFields.length).toBeGreaterThan(0)
		timeFields.forEach(field => expect(field.attributes('disabled')).toBeTruthy())
	})
})
