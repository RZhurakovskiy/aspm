import AppTableComponent from '@/components/AppTableComponent.vue' // Замените на реальный путь к вашему компоненту
import { createLocalVue, shallowMount } from '@vue/test-utils'
import Vuetify from 'vuetify'
import Vuex from 'vuex'

const localVue = createLocalVue()
localVue.use(Vuex)
localVue.use(Vuetify)

describe('AppTableComponent', () => {
	let wrapper
	let store
	let vuetify
	let actions
	let getters

	beforeEach(() => {
		vuetify = new Vuetify()

		actions = {
			// Основной namespaced action для удаления
			'deleteDefectSecondLevel/fetchDeleteSecondLevelDefect': jest.fn(),
			// Actions для работы с лоадером, которые вызываются в методе
			'systemLoader/showLoader': jest.fn(),
			'systemLoader/updateProgress': jest.fn(),
			'systemLoader/hideLoader': jest.fn(),
			// Другие actions, которые могут вызываться
			'getSecondLevelDefects/fetchSecondLevelDefects': jest.fn(),
			'stateModalWindow/toggleModalAddSecondDefect': jest.fn(),
			'stateModalWindow/toggleModalEdit': jest.fn(),
			'stateModalWindow/setCurrentEditItem': jest.fn(),
		}

		getters = {
			'getSecondLevelDefects/getSecondLevelDefectsData': () => [
				{ id: 101, title: 'Дефект второго уровня 1' },
			],
			'getOneLevelDefects/getFilteredOneLevelDefectsData': () => [],
			'getOneLevelDefects/getPaginatedData': () => [
				{ id: 1, title: 'Дефект первого уровня' },
			],
			'getOneLevelDefects/getCurrentPage': () => 1,
			'getOneLevelDefects/getTotalPages': () => 1,
			'stateModalWindow/getStateWindow': () => ({}),
		}

		store = new Vuex.Store({
			actions,
			getters,
		})

		wrapper = shallowMount(AppTableComponent, {
			localVue,
			store,
			vuetify,
			stubs: {
				'v-icon': true,
				'v-card': true,
				'v-divider': true,
				'v-btn': true,
				'v-pagination': true,
			},
		})
	})

	it('должен вызвать deleteDefectSecondLevel/fetchDeleteSecondLevelDefect с правильным параметром при вызове метода', async () => {
		const defectToDelete = { id: 101, title: 'Дефект второго уровня 1' }

		await wrapper.vm.deleteDefectSecondLevel(defectToDelete)

		expect(
			actions['deleteDefectSecondLevel/fetchDeleteSecondLevelDefect']
		).toHaveBeenCalledWith(expect.any(Object), defectToDelete)
	})

	it('должен вызвать deleteDefectSecondLevel при клике на иконку удаления в DOM', async () => {
		const defectToDelete = { id: 101, title: 'Дефект второго уровня 1' }

		wrapper.setData({
			expanded: [1],
		})

		const deleteDefectSecondLevelSpy = jest.spyOn(
			wrapper.vm,
			'deleteDefectSecondLevel'
		)

		const deleteIcon = wrapper.find('v-icon-stub').at(1)
		await deleteIcon.trigger('click')

		expect(deleteDefectSecondLevelSpy).toHaveBeenCalledWith(defectToDelete)
	})
})
