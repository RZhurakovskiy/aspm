// npm run test:unit tests/unit/store/modules/shift-interface/getModelToShift.spec.js

import { httpServer } from '@/main';
import getModelToShift from '@/store/modules/shift-interface/getModelToShift-refact';
import Vue from 'vue';
import Vuex from 'vuex';

import fixtureResponse from '../../../../fixtures/api-responses/getModelToShift/latest';

jest.mock('@/main', () => ({
	httpServer: {
		post: jest.fn(),
	},
}));

Vue.use(Vuex);

describe('getModelToShift модуль', () => {
	let store;

	beforeEach(() => {
		jest.clearAllMocks();

		store = new Vuex.Store({
			modules: {
				getModelToShift: { ...getModelToShift, namespaced: true },
			},
		});
	});

	// Вспомогательные функции для проверки типов
	const isString = value => typeof value === 'string';
	const isNumber = value => typeof value === 'number';
	const isBoolean = value => typeof value === 'boolean';
	const isArray = value => Array.isArray(value);
	const isNull = value => value === null;
	const isUndefined = value => value === undefined;

	const isValidRelatedField = value =>
		isString(value) || isNull(value) || isUndefined(value);
	const isValidTypeDefect = value =>
		value === null ||
		value === 'nrft' ||
		value === 'scrap' ||
		isUndefined(value);
	const isValidStringOrNull = value => isString(value) || isNull(value);

	// ОСНОВНОЙ ТЕСТ: строгая проверка типов
	it('getModelShiftInformation корректно обрабатывает ВСЕ данные и проверяет типы', async () => {
		httpServer.post.mockResolvedValue({
			data: fixtureResponse,
		});

		await store.dispatch('getModelToShift/getModelShiftInformation', {
			shiftId: '40',
		});

		// ПРОВЕРКА 1: запрос был вызван с правильным URL и параметрами
		expect(httpServer.post).toHaveBeenCalledWith(
			'/master_workplace/getModel2Shift',
			{
				id_shift: '40',
			}
		);

		// ПРОВЕРКА 2: после загрузки состояние "загрузка" становится false
		expect(store.state.getModelToShift.isLoading).toBe(false);

		// Получаем данные из хранилища для проверки
		const models = store.state.getModelToShift.modelInfoArray;
		const totals = store.state.getModelToShift.totalSumModelInfo;
		const label = store.state.getModelToShift.modelInfoLabelObject;

		// ПРОВЕРКА 3: количество данных
		expect(models).toHaveLength(fixtureResponse.result_refract.length);
		expect(totals).toHaveLength(fixtureResponse.total_result_refract.length);

		// ПРОВЕРКА 4: данные о смене (shift_data) - строгая проверка типов
		expect(isString(label.shift)).toBe(true);
		expect(isBoolean(label.flag_18_way)).toBe(true);
		expect(isBoolean(label.flag_two_way)).toBe(true);
		expect(isNumber(label.quantity_personnel)).toBe(true);
		expect(isBoolean(label.status)).toBe(true);

		// ПРОВЕРКА 5: каждая модель из result_refract - строгая проверка типов
		models.forEach((model, index) => {
			const originalModel = fixtureResponse.result_refract[index];

			// Основные поля модели
			expect(isString(model.id)).toBe(true);
			expect(isString(model.model)).toBe(true);
			expect(isString(model.article)).toBe(true);
			expect(isString(model.speed)).toBe(true);
			expect(isNumber(model.work_time)).toBe(true);
			expect(isBoolean(model.flag_avalible_edit)).toBe(true);
			expect(isBoolean(model.relatedStatusModel)).toBe(true);

			// Проверка вычисляемого поля
			expect(model.relatedStatusModel).toBe(
				model.related_model_id_point !== null
			);

			// Проверка вложенных массивов
			expect(isArray(model.area_in_out)).toBe(true);
			expect(isArray(model.array_defects)).toBe(true);
			expect(isArray(model.down_timers)).toBe(true);

			// Проверка area_in_out - строгая проверка типов каждого поля
			model.area_in_out.forEach((io, ioIndex) => {
				const originalIo = originalModel.area_in_out[ioIndex];
				expect(isString(io.id)).toBe(true);
				expect(isString(io.area)).toBe(true);
				expect(isString(io.in)).toBe(true);
				expect(isString(io.out)).toBe(true);
				expect(isString(io.id_model_work)).toBe(true);
				expect(isValidStringOrNull(io.id_area)).toBe(true);
			});

			// Проверка array_defects - строгая проверка типов
			model.array_defects.forEach((def, defIndex) => {
				const originalDef = originalModel.array_defects[defIndex];
				expect(isString(def.id)).toBe(true);
				expect(isString(def.defect)).toBe(true);
				expect(isString(def.quant)).toBe(true);
				expect(isValidTypeDefect(def.type_defect)).toBe(true);
				expect(isString(def.id_worker)).toBe(true);
				expect(isString(def.description)).toBe(true);
				expect(isString(def.reason)).toBe(true);
				expect(isString(def.measures)).toBe(true);

				// Гибкая проверка related полей
				expect(isValidRelatedField(def.id_defect)).toBe(true);
				expect(isValidRelatedField(def.related_model_article)).toBe(true);
				expect(isValidRelatedField(def.related_model_id)).toBe(true);
				expect(isValidRelatedField(def.related_model_id_point)).toBe(true);
				expect(isValidRelatedField(def.related_model_title)).toBe(true);
			});

			// Проверка down_timers - строгая проверка типов
			model.down_timers.forEach((dt, dtIndex) => {
				const originalDt = originalModel.down_timers[dtIndex];
				expect(isString(dt.id)).toBe(true);
				expect(isValidStringOrNull(dt.type_downtime)).toBe(true);
				expect(isValidStringOrNull(dt.time_downtime)).toBe(true);
				expect(isString(dt.description)).toBe(true);
				expect(isValidStringOrNull(dt.root_cause)).toBe(true);
				expect(isValidStringOrNull(dt.measures_taken)).toBe(true);
				expect(isValidStringOrNull(dt.area)).toBe(true);
				expect(isValidStringOrNull(dt.losses)).toBe(true);
				expect(isNull(dt.brl4_brl6_connection)).toBe(true);
				expect(isNull(dt.id_area)).toBe(true);
			});
		});

		// ПРОВЕРКА 6: итоговые данные - строгая проверка типов
		totals.forEach((total, index) => {
			const originalTotal = fixtureResponse.total_result_refract[index];
			expect(isString(total.Yield_series)).toBe(true);
			expect(isString(total.out_series)).toBe(true);
			expect(isString(total.scrap)).toBe(true);
			expect(isString(total.in_series)).toBe(true);
			expect(isString(total.work_time)).toBe(true);
			expect(isString(total.speed)).toBe(true);
		});
	});

	// ТЕСТ 2: проверяем обработку ошибок
	it('getModelShiftInformation выбрасывает ошибку при некорректных данных о смене', async () => {
		const badResponse = {
			shift_data: { shift: '2', status: 'true' },
			result_refract: [],
			total_result_refract: [],
		};

		httpServer.post.mockResolvedValue({ badResponse });

		await store.dispatch('getModelToShift/getModelShiftInformation', {
			shiftId: '40',
		});

		expect(store.state.getModelToShift.error).toBe(
			'API: некорректные данные о смене'
		);
		expect(store.state.getModelToShift.isLoading).toBe(false);
	});

	// ТЕСТ 3: проверяем обработку сетевой ошибки
	it('getModelShiftInformation обрабатывает сетевые ошибки', async () => {
		httpServer.post.mockRejectedValue(new Error('Network Error'));

		await store.dispatch('getModelToShift/getModelShiftInformation', {
			shiftId: '40',
		});

		expect(store.state.getModelToShift.error).toBe('Network Error');
		expect(store.state.getModelToShift.isLoading).toBe(false);
	});
});
