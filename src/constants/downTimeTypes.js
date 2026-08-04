import { BASE_LOCATION } from "@/config/appEnv"

const location = BASE_LOCATION
const isLocation = location === "Bor"

let downTimers
let downTimersMap

if (isLocation) {
	downTimers = [
		{ title: "Настройка", value: "Настройка" },
		{ title: "Аварийный простой", value: "Аварийный простой" },
		{ title: "Прочее", value: "Прочее" },
		{ title: "Плановый простой", value: "Плановый простой" },
		{ title: "Ппр", value: "Ппр" },
		{ title: "Развитие", value: "Развитие" },
		{ title: "Переход модель", value: "Переход модель" },
		{ title: "Переход версия", value: "Переход версия" },
		{ title: "Ремонт оснастки", value: "Ремонт оснастки" },
		{ title: "Stop call wait (4M)", value: "Stop call wait (4M)" },
	]

	downTimersMap = {
		Настройка: {
			apiTitle: "setup",
			titleSuffix: ", мин.",
		},
		"Аварийный простой": {
			apiTitle: "maitanence_dt",
			titleSuffix: ", мин.",
		},
		Прочее: {
			apiTitle: "another",
			titleSuffix: ", мин.",
		},
		"Плановый простой": {
			apiTitle: "plan_dt",
			titleSuffix: ", мин.",
		},
		Ппр: {
			apiTitle: "ppr",
			titleSuffix: ", мин.",
		},
		Развитие: {
			apiTitle: "delvelopment_dt",
			titleSuffix: ", мин.",
		},
		"Переход модель": {
			apiTitle: "jc_model",
			titleSuffix: "",
		},
		"Переход версия": {
			apiTitle: "jc_version",
			titleSuffix: "",
		},
		"Ремонт оснастки": {
			apiTitle: "tooling_repair",
			titleSuffix: ", мин.",
		},
		"Stop call wait (4M)": {
			apiTitle: "scw",
			titleSuffix: ", мин.",
		},
	}
} else {
	downTimers = [
		{ title: "(Плановый) Регламентные Перерывы", value: "(Плановый) Регламентные Перерывы" },
		{ title: "(Плановый) ППР", value: "(Плановый) ППР" },
		{ title: "(Плановый) Плановые проверки качества", value: "(Плановый) Плановые проверки качества" },
		{ title: "(Плановый) Развитие", value: "(Плановый) Развитие" },
		{ title: "(Внеплановый) Смена модели/оснастки, мин.", value: "Смена модели/оснастки, мин." },
		{ title: "(Внеплановый) Технический простой мин.", value: "Технический простой мин." },
		{ title: "(Внеплановый) Простой по качеству мин.", value: "Простой по качеству мин." },
		{ title: "(Внеплановый) Простой по логистике мин.", value: "Простой по логистике мин." },
		{ title: "(Внеплановый) Простои по производственным причинам", value: "(Внеплановый) Простои по производственным причинам" },
		{ title: "(Внеплановый) Прочее", value: "Прочее" },
	]

	downTimersMap = {
		"(Плановый) Регламентные Перерывы": {
			apiTitle: "reglament_break",
			titleSuffix: "",
		},
		"(Плановый) ППР": {
			apiTitle: "ppr",
			titleSuffix: "",
		},
		"(Плановый) Плановые проверки качества": {
			apiTitle: "quality_check_dt",
			titleSuffix: "",
		},
		"(Плановый) Развитие": {
			apiTitle: "development_plan_dt",
			titleSuffix: "",
		},
		"Смена модели/оснастки, мин.": {
			apiTitle: "jc_model",
			titleSuffix: "",
		},
		"Технический простой мин.": {
			apiTitle: "maitanence_dt",
			titleSuffix: "",
		},
		"Простой по качеству мин.": {
			apiTitle: "tooling_repair",
			titleSuffix: "",
		},
		"Простой по логистике мин.": {
			apiTitle: "delvelopment_dt",
			titleSuffix: "",
		},
		"(Внеплановый) Простои по производственным причинам": {
			apiTitle: "production_dt",
			titleSuffix: "",
		},
		Прочее: {
			apiTitle: "another",
			titleSuffix: ".",
		},
	}
}

export const DOWNTIME_TO_API_MAP = downTimersMap
export const DOWNTIME_TYPES = downTimers
