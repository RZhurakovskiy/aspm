// schemas/operatorWorkplace/getModelWorkToFixWorkBatchStatus.schema.js
import { z } from 'zod'

// =============================
// СХЕМЫ ДЛЯ getModelWorkToFixWorkBatchStatus
// =============================

export const GetModelWorkPayloadSchema = z.object({
	area_id: z
		.string()
		.min(1, 'area_id обязателен и должен быть непустой строкой'),
})

export const DataModelSchema = z.object({
	id: z.string(),
	model: z.string(),
	article: z.string(),
	series_development: z.string().optional(),
	series_development_color: z.string().optional(),
	related_model_id_point: z
		.union([z.string(), z.number(), z.null()])
		.optional(),
})

export const WorkBatchItemSchema = z.object({
	id: z.string(),
	model_work_id: z.string(),
	shift_id: z.string(),
	area_id: z.string(),
	status: z.enum(['closed', 'В_работе', 'Запланированно', 'paused']),
	data_in: z.union([z.number(), z.null()]).optional(),
	data_out: z.union([z.number(), z.null()]).optional(),
	data_model: DataModelSchema,
})

export const DefectItemSchema = z.object({
	id: z.string(),
	title: z.string(),
	area_id: z.string(),
	status: z.string(),
	lvl: z.number(),
	id_lvl_1: z.string().nullable(),
	status_first_visible: z.boolean(),
	scrap: z.number(),
	nrft: z.number(),
})

export const ModelDataSchema = z.object({
	id: z.string(),
	id_shift: z.string(),
	model: z.string(),
	article: z.string(),
	series_development: z.string().optional(),
	series_development_color: z.string().optional(),
	related_model_id: z.union([z.string(), z.number(), z.null()]).optional(),
	related_model_id_point: z
		.union([z.string(), z.number(), z.null()])
		.optional(),
	model_article_point: z.string(),
	related_model_article: z.union([z.string(), z.null()]).optional(),
	related_model_title: z.union([z.string(), z.null()]).optional(),
	work_time: z.coerce.number(),
	jc_model: z.number(),
	jc_version: z.number(),
	setup: z.number(),
	maitanence_dt: z.number(),
	tooling_repair: z.number(),
	plan_dt: z.number(),
	ppr: z.number(),
	delvelopment_dt: z.number(),
	scw: z.number(),
	another: z.number(),
	another_setup: z.number(),
	another_setting: z.number(),
	time_model_version_setup_maint: z.number(),
	final_time: z.string().nullable(),
	in_series: z.string(),
	out_series: z.string(),
	scrap: z.string(),
	another_status: z.string(),
	jc_percent: z.number(),
	yield_budget: z.union([z.string(), z.number(), z.null()]).optional(),
	ku_budget: z.union([z.string(), z.number(), z.null()]).optional(),
	speed_budget: z.union([z.string(), z.number(), z.null()]).optional(),
	np_budget: z.string(),
	yield_series: z.string(),
	ku: z.string(),
	speed: z.string(),
	np: z.string(),
	budget_scrap: z.string(),
	status_related_development_and_procesed: z.boolean(),
	flag_avalible_edit: z.boolean(),
	flag_avalible_del: z.boolean(),
	flag_avalible_tech_list: z.boolean(),
	datetime_first_add: z.string(),
	datetime_last_edit: z.string(),
	datetime_cache_start: z.string(),
	shift_table_data_calc: z.union([z.any(), z.null()]).optional(),
	hash: z.union([z.string(), z.null()]).optional(),
	status_2way_hiden_dt: z.boolean(),
	status_in_work: z.boolean(),
	flag_two_way: z.boolean(),
	flag_one_way: z.boolean(),
	flag_18_way: z.boolean(),
})

export const DefectsSchema = z.object({
	defects_nrft_count: z.number(),
	defects_scrap_count: z.number(),
	defects_first: z.array(DefectItemSchema).optional().default([]),
	defects_another: z.array(DefectItemSchema).optional().default([]),
})

export const DownTimeSchema = z.object({
	down_time: z.array(z.any()),
})

export const ShiftDataItemSchema = z.object({
	id: z.string(),
	date: z.string(),
	shift: z.string(),
	title_master: z.string(),
	title_area: z.string(),
	time_shift: z.string(),
	quantity_personnel: z.coerce.number(),
	flag_one_way: z.boolean(),
	flag_two_way: z.boolean(),
	flag_18_way: z.boolean(),
})

export const GetModelWorkResponseSchema = z.object({
	shift_data: z.union([z.array(ShiftDataItemSchema), z.null()]),
	all_model_list: z.array(WorkBatchItemSchema),
	inNextModel: z.array(WorkBatchItemSchema),
	inWorkModel: z.array(WorkBatchItemSchema),
	statusinWork: z.boolean(),
	statusinNext: z.boolean(),
	in_out_model: z.array(WorkBatchItemSchema),
	defects: DefectsSchema,
	down_time: DownTimeSchema,
	model_data: z.array(ModelDataSchema).optional().default([]),
})
