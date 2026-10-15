<template>
	<v-card outlined class="shift-summary-copy" elevation="1">
		<v-card-title class="py-2 subtitle-2 grey darken-3 white--text">
			Отчёт за смену
			<v-spacer />
			<span class="caption font-weight-regular" style="opacity: 0.85">
				{{ headerSubtitle }}
			</span>
		</v-card-title>
		<v-card-text class="py-2 px-3">
			<v-simple-table dense class="shift-summary-copy__table transparent">
				<tbody>
					<tr v-for="row in rows" :key="row.key">
						<td class="text-left grey--text text--darken-1 py-1" style="width: 52%">
							{{ row.label }}
						</td>
						<td class="text-left py-1 font-weight-medium">
							<span
								v-if="row.key === 'good'"
								class="primary--text text--darken-1"
							>
								{{ row.value }}
							</span>
							<span v-else>{{ row.value }}</span>
						</td>
					</tr>
				</tbody>
			</v-simple-table>
			<div v-if="segmentLegend" class="caption grey--text text--darken-1 mt-1">
				{{ segmentLegend }}
			</div>
		</v-card-text>
	</v-card>
</template>

<script>
import { BASE_LOCATION } from "@/config/appEnv"
import { getTerms } from "@/constants/terminology"

/** Сводка по строке мастер-отчёта (логика расчётов на backend; оформление в духе почтового ShiftReport для JSS/Copy). */
export default {
	name: "MasterReportShiftSummaryCopy",
	props: {
		shift: {
			type: Object,
			required: true,
		},
	},
	computed: {
		isBor() {
			return BASE_LOCATION === "Bor"
		},
		headerSubtitle() {
			const d = this.formatRuDate(this.shift?.date)
			const n = this.shift?.shift ?? "—"
			const m = this.shift?.master ? String(this.shift.master) : "—"
			const parts = []
			if (d) {
				parts.push(d)
			}
			parts.push(`Смена № ${n}`)
			parts.push(m)
			return parts.join(" · ")
		},
		segmentLegend() {
			const n = String(this.shift?.scrap || "")
				.split("/")
				.map(p => p.trim())
				.filter(Boolean).length
			if (!this.isBor) {
				return n >= 2
					? "Формат долей: Серия / Новый проект (как в строке отчёта)."
					: ""
			}
			if (n >= 4) {
				return "Формат долей: Серия / Развитие / Вжигание / SBS (как в строке отчёта)."
			}
			if (n === 3) {
				return "Формат долей: Серия / Развитие / Вжигание (как в строке отчёта)."
			}
			return ""
		},
		rows() {
			const s = this.shift || {}
			return [
				{
					key: "avail",
					label: "Доступное время, мин.",
					value: this.display(s.time_shift),
				},
				{
					key: "work",
					label: "Рабочее время, мин.",
					value: this.display(s.time),
				},
				{
					key: "plan",
					label: "Плановые простои, мин.",
					value: this.display(s.time_downtime_plan),
				},
				{
					key: "unplan",
					label: "Неплановые простои, мин.",
					value: this.display(s.time_downtime),
				},
				{
					key: "scrapPct",
					label: "Брак, %",
					value: this.display(s.yeld),
				},
				{
					key: "good",
					label: "Годное, шт.",
					value: this.display(s.gp),
				},
				{
					key: "scrap",
					label: "Брак, шт.",
					value: this.display(s.scrap),
				},
				{
					key: "repair",
					label: `${getTerms().nomCap}, шт.`,
					value: this.display(s.nrft),
				},
				{
					key: "speed",
					label: "Фактическая норма выработки, шт/ч",
					value: this.display(s.speed),
				},
				{
					key: "cycle",
					label: "Время цикла, сек.",
					value: this.display(s.iter_time),
				},
				{
					key: "oee",
					label: "OEE, %",
					value: this.display(s.oee),
				},
			]
		},
	},
	methods: {
		formatRuDate(raw) {
			if (raw == null || raw === "") {
				return ""
			}
			try {
				const d = raw instanceof Date ? raw : new Date(raw)
				if (Number.isNaN(d.getTime())) {
					return ""
				}
				return d.toLocaleDateString("ru-RU", {
					day: "2-digit",
					month: "2-digit",
					year: "numeric",
				})
			} catch (_) {
				return ""
			}
		},
		display(v) {
			if (v === null || v === undefined || v === "") {
				return "—"
			}
			const str = String(v)
			if (this.isBor) {
				return str
			}
			return str.trim().split("/").slice(0, 2).join("/")
		},
	},
}
</script>

<style scoped>
.shift-summary-copy__table >>> tbody tr:hover {
	background: transparent !important;
}
</style>
