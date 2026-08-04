import { z } from 'zod'

// =============================
// PAYLOAD
// =============================

/**
 * Схема payload для запроса данных модели по смене.
 */
export const GetModelToShiftSchema = z.object({
	id_shift: z
		.string()
		.min(1, 'id_shift обязателен и должен быть непустой строкой'),
})

// =============================
// SHIFT DATA (объект)
// =============================

/**
 * Схема данных смены — в ответе это ОБЪЕКТ, не массив.
 */
export const ShiftDataSchema = z.object({
	area_id: z.string(),
	area_title: z.string(),
	date: z.string(),
	flag_18_way: z.boolean(),
	flag_one_way: z.boolean(),
	flag_two_way: z.boolean(),
	id_area: z.string(),
	id_layouts: z.string(),
	layouts_title: z.string(),
	master: z.string(),
	quantity_personnel: z.number(),
	shift: z.string(),
	status: z.boolean(),
	time_shift: z.string(),
	year: z.string(),
	another2: z.string(),
	data_default_yiled_ku_np: z.array(z.any()),
})

// =============================
// DEFECTS ITEM (внутри модели)
// =============================

/**
 * Схема одного дефекта — вложена в модель через array_defects.
 */
export const DefectItemSchema = z.object({
	id: z.string(),
	id_model_work: z.string(),
	defect: z.string(),
	quant: z.string(),
	type_defect: z.enum(['nrft', 'scrap']),
	id_worker: z.union([z.string(), z.null()]).nullable(),
	id_defect: z.string(),
	description: z.union([z.string(), z.null()]).nullable(),
	reason: z.union([z.string(), z.null()]).nullable(),
	measures: z.union([z.string(), z.null()]).nullable(),
})

// =============================
// AREA WORK BATCH (внутри модели)
// =============================

export const AreaWorkBatchSchema = z.object({
	id: z.number(),
	area_title: z.string(),
	block: z.number(),

	layout_id: z.number(),
	status: z.string(),
	warning_image: z.string(),
	structure_area: z.string(),
	auto: z.union([z.string(), z.null(), z.number()]).nullable(),
	last_activity_time: z.string(),
	flag_18_way: z.boolean(),
	alert_sip: z.number(),
	flag_one_way: z.boolean(),
	flag_two_way: z.boolean(),
	status_work_batch: z.boolean(),
	status_work_batch_title: z.string(),
})

// =============================
// MODEL ITEM (result_refract)
// =============================

/**
 * Схема одной модели из result_refract
 */
export const ResultRefractItemSchema = z.object({
	area_work_batch: z.array(AreaWorkBatchSchema),
	Series_Development: z.string(),
	Series_Development_color: z.string(),
	id: z.string(),
	model: z.string(),
	model_article_point: z.string(),
	id_shift: z.string(),
	article: z.string(),
	yield_budget: z.string(),
	ku_budget: z.string(),
	speed_budget: z.string(),
	np_budget: z.string(),
	work_time: z.number(),
	jc_version: z.number(),
	jc_model: z.number(),
	another: z.number(),
	another_setting: z.number(),
	another_setup: z.number(),
	delvelopment_dt: z.number(),
	plan_dt: z.number(),
	ppr: z.number(),
	scw: z.number(),
	setup: z.number(),
	maitanence_dt: z.number(),
	tooling_repair: z.number(),
	area_in_out: z.array(z.any()),
	array_defects: z.array(DefectItemSchema),
	down_timers: z.array(z.any()),
	final_time: z.number(),
	in_series: z.string(),
	out_series: z.string(),
	another_status: z.string(),
	scrap: z.string(),
	jc_percent: z.number(),
	NetPack: z.string(),
	Yield_series: z.string(),
	speed: z.string(),
	ku: z.string(),
	np: z.string(),
	budget_scrap: z.string(),
	related_model_article: z.union([z.string(), z.null()]).nullable(),
	related_model_id: z.union([z.string(), z.null()]).nullable(),
	related_model_id_point: z.union([z.string(), z.null()]).nullable(),
	related_model_title: z.union([z.string(), z.null()]).nullable(),
	status_related_development_and_procesed: z.boolean(),
	time_model_version_setup_maint: z.number(),
	flag_avalible_edit: z.boolean(),
	flag_avalible_del: z.boolean(),
	flag_avalible_tech_list: z.boolean(),
	status_in_work: z.boolean(),
})

// ===============================
// TOTAL RESULT REFRACT (агрегированные данные)
// =============================

/**
 * Схема агрегированных итоговых данных — total_result_refract.
 */
export const TotalResultRefractItemSchema = z.object({
	yield_budget: z.string(),
	ku_budget: z.string(),
	speed_budget: z.string(),
	np_budget: z.string(),
	work_time: z.string(),
	jc_model: z.string(),
	jc_version: z.string(),
	another: z.string(),
	another2: z.string(),
	another_setting: z.string(),
	another_setup: z.string(),
	delvelopment_dt: z.string(),
	maitanence_dt: z.string(),
	tooling_repair: z.string(),
	plan_dt: z.string(),
	scw: z.string(),
	ppr: z.string(),
	setup: z.string(),
	time_model_version_setup_maint: z.string(),
	final_time: z.string(),
	in_series: z.string(),
	out_series: z.string(),
	another_status: z.string(),
	scrap: z.string(),
	jc_percent: z.string(),
	Yield_series: z.string(),
	ku: z.string(),
	speed: z.string(),
	np: z.string(),
	oee_series: z.string(),
	budget_scrap: z.string(),
})

// =============================
// ПОЛНЫЙ ОТВЕТ API
// ==============================

export const GetModelToShiftResponseSchema = z.object({
	message: z.string(),
	shift_data: ShiftDataSchema,
	result_refract: z.array(ResultRefractItemSchema),
	total_result_refract: z.array(TotalResultRefractItemSchema),
})
