// npm run test:unit tests/unit/store/modules/shift-interface/getAreaListModelWork.spec.js - команда для запуска

import { httpServer } from '@/main';

import getAreaListModelWork from '@/store/modules/shift-interface/getAreaListModelWork';

import Vue from 'vue';
import Vuex from 'vuex';

jest.mock('@/main', () => ({
	httpServer: {
		post: jest.fn(),
	},
}));

Vue.use(Vuex);

describe('getAreaListModelWork модуль', () => {
	let store;

	beforeEach(() => {
		jest.clearAllMocks();

		store = new Vuex.Store({
			modules: {
				areas: { ...getAreaListModelWork, namespaced: true },
			},
		});
	});

	it('SET_AREAS_ARRAY корректно устанавливает данные', () => {
		const data = [
			{ id: 133, area_title: 'Точка 1', status: 1 },
			{ id: 134, area_title: 'Точка 2', status: 0 },
		];

		store.commit('areas/SET_AREAS_ARRAY', data);

		expect(store.state.areas.areasData).toEqual([
			{ id: 133, area_title: 'Точка 1', status: true },
			{ id: 134, area_title: 'Точка 2', status: false },
		]);

		expect(typeof store.state.areas.areasData[0].status).toBe(
			'boolean',
			'status должен быть boolean, но получил: ' +
				typeof store.state.areas.areasData[0].status
		);
		expect(typeof store.state.areas.areasData[1].status).toBe(
			'boolean',
			'status должен быть boolean, но получил: ' +
				typeof store.state.areas.areasData[1].status
		);

		expect(store.state.areas.areasData[0].status).toBe(
			true,
			'status должен быть true, но получил: ' +
				store.state.areas.areasData[0].status
		);
		expect(store.state.areas.areasData[1].status).toBe(
			false,
			'status должен быть false, но получил: ' +
				store.state.areas.areasData[1].status
		);
	});

	it('fetchAreaListModelWork вызывает httpServer.post и коммитит данные', async () => {
		const mockResponse = {
			data: {
				message: [
					{
						id: 133,
						area_title: 'Точка 1',
						flag_18_way: false,
						alert_sip: 1,
						flag_one_way: true,
						flag_two_way: false,
						status: true,
					},
				],
			},
		};

		httpServer.post.mockResolvedValue(mockResponse);

		await store.dispatch('areas/fetchAreaListModelWork', {
			layoutId: '24',
			areaId: '133',
		});

		expect(httpServer.post).toHaveBeenCalledTimes(1);

		expect(httpServer.post).toHaveBeenCalledWith(
			'/master_workplace/get_area_list_2_model_work',
			{
				layout_id: '24',
				area_id: '133',
			}
		);

		expect(store.state.areas.areasData).toHaveLength(1);

		expect(store.state.areas.areasData[0].id).toBe(133);

		expect(store.state.areas.areasData[0].status).toBe(true);
		expect(typeof store.state.areas.areasData[0].status).toBe('boolean');

		expect(typeof store.state.areas.areasData[0].area_title).toBe('string');

		expect(typeof store.state.areas.areasData[0].flag_one_way).toBe('boolean');

		const area = store.state.areas.areasData[0];

		console.log('\n🔍 Результат проверки типов данных:');
		console.table({
			Поле: ['id', 'area_title', 'status', 'flag_one_way'],
			Значение: [area.id, area.area_title, area.status, area.flag_one_way],
			Тип: [
				typeof area.id,
				typeof area.area_title,
				typeof area.status,
				typeof area.flag_one_way,
			],
			Ожидается: ['number', 'string', 'boolean', 'boolean'],
		});

		expect(typeof area.id).toBe('number');
		expect(typeof area.area_title).toBe('string');
		expect(typeof area.status).toBe('boolean');
		expect(typeof area.flag_one_way).toBe('boolean');
	});
});
