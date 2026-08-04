import saveNewModelModule from '@/store/modules/shift-interface/crudModelinfo';

const { actions } = saveNewModelModule;

// Мок HTTP-клиента
jest.mock('@/main', () => ({
	httpServer: {
		post: jest.fn(),
	},
}));

// === Тестовые данные ===
const mockShiftId = '44';

const mockModelEntry = {
	modelTitle: 'E FDL NIS X-TRAIL 01- GN',
	articleValue: '6999991',
	seriesDevelopmentValue: 'Серия',
	relatedModelId: null,
};

const mockFinancialData = {
	yield_budget: '98',
	ku_budget: '32',
	speed_budget: '92',
	netPack: 28.85,
	work_time: '23',
};

const mockDefects = [
	{
		defect: '284',
		quant: '2',
		type_defect: 'nrft',
		description: 'Описание',
		reason: 'Причина',
		measures: 'Меры',
	},
];

const mockDowntime = [
	{
		area: 'Текинт Печать',
		type_downtime: 'Настройка',
		time_downtime: '12',
		losses: '2',
		description: 'Описание 1',
		root_cause: 'Корневая причина 1',
		measures_taken: 'Принятые меры 1',
	},
];

const mockAreaInOut = [
	{
		area: 'Текинт Печать',
		in: '100',
		out: '90',
	},
];

const mockSelectedAreaID = [];

const mockFullPayload = {
	shiftId: mockShiftId,
	dataApiNewModel: {
		modelEntry: mockModelEntry,
		financialData: mockFinancialData,
		defects: mockDefects,
		downtime: mockDowntime,
		area_in_out: mockAreaInOut,
	},
	selectedAreaID: mockSelectedAreaID,
};

const mockExpectedPayload = {
	id_shift: mockShiftId,
	model: mockModelEntry.modelTitle,
	article: mockModelEntry.articleValue,
	Series_Development: mockModelEntry.seriesDevelopmentValue,
	related_model_id: mockModelEntry.relatedModelId,
	yield_bud: 98,
	ku_bud: 32,
	speed_bud: 92,
	NetPack: 28.85,
	time: mockFinancialData.work_time,
	defects: mockDefects,
	down_timers: mockDowntime,
	area_in_out: mockAreaInOut,
	area_list_work: mockSelectedAreaID,
};

const mockNetworkError = new Error('Network Error');

// === Импорт мока ===
const { httpServer: mockHttpServer } = require('@/main');

// === Описание тестов ===
describe('saveNewModel Vuex Module', () => {
	let consoleErrorSpy;

	beforeEach(() => {
		jest.clearAllMocks();
		consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		consoleErrorSpy.mockRestore();
	});

	// === Тест: успешная отправка ===
	it('должен вызвать httpServer.post с правильными параметрами и преобразованными числами', async () => {
		const commit = jest.fn();
		mockHttpServer.post.mockResolvedValue({ data: 'success' });

		const result = await actions.addModelTwoShift({ commit }, mockFullPayload);

		expect(result).toBe(true);
		expect(mockHttpServer.post).toHaveBeenCalledWith(
			'/master_workplace/addModel2Shift',
			mockExpectedPayload
		);
		expect(commit).not.toHaveBeenCalled();
		expect(consoleErrorSpy).not.toHaveBeenCalled();
	});

	// === Тест: сетевая ошибка ===
	it('должен обработать сетевую ошибку и вернуть false', async () => {
		const commit = jest.fn();
		mockHttpServer.post.mockRejectedValue(mockNetworkError);

		const result = await actions.addModelTwoShift({ commit }, mockFullPayload);

		expect(result).toBe(false);
		expect(mockHttpServer.post).toHaveBeenCalledWith(
			'/master_workplace/addModel2Shift',
			expect.objectContaining({ id_shift: mockShiftId })
		);
		expect(consoleErrorSpy).toHaveBeenCalledWith(
			'Ошибка при добавлении модели в смену:',
			'Network Error'
		);
	});

	it('должен отклонить вызов при отсутствии shiftId', async () => {
		const commit = jest.fn();
		const invalidPayload = {
			...mockFullPayload,
			shiftId: null,
		};

		const result = await actions.addModelTwoShift({ commit }, invalidPayload);

		expect(result).toBe(false);
		expect(mockHttpServer.post).not.toHaveBeenCalled();
		expect(consoleErrorSpy).toHaveBeenCalled();
	});
});
