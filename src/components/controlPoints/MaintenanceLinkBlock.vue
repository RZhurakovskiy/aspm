<template>
	<v-card outlined class="maintenance-link">
		<div
			class="maintenance-link__title"
			:style="{ backgroundColor: accentBackground }"
		>
			ПК - Техобслуживание
		</div>
		<div class="maintenance-link__body">
			<div class="text-caption grey--text mb-3">
				Участок в структуре техобслуживания: по нему простой с заказ-нарядом создаёт
				заявку на ремонт и вызывает дежурного.
			</div>

			<v-row dense>
				<v-col cols="12" md="4">
					<span class="text-caption font-weight-bold">Производство:</span>
					<v-autocomplete
						v-model="productionId"
						:items="productions"
						item-text="production_title"
						item-value="production_id"
						:loading="loadingProductions"
						outlined
						dense
						hide-details="auto"
						no-data-text="Нет данных"
						data-test="maintenance-production"
						@change="onProductionChange"
					/>
				</v-col>
				<v-col cols="12" md="4">
					<span class="text-caption font-weight-bold">Линия:</span>
					<v-autocomplete
						v-model="lineId"
						:items="lines"
						item-text="line_title"
						item-value="id"
						:loading="loadingLines"
						:disabled="!productionId"
						outlined
						dense
						hide-details="auto"
						no-data-text="Нет данных"
						data-test="maintenance-line"
						@change="onLineChange"
					/>
				</v-col>
				<v-col cols="12" md="4">
					<span class="text-caption font-weight-bold">Участок:</span>
					<v-autocomplete
						v-model="maintenanceAreaId"
						:items="areas"
						item-text="title"
						item-value="id"
						:loading="loadingAreas"
						:disabled="!lineId"
						outlined
						dense
						hide-details="auto"
						no-data-text="Нет данных"
						data-test="maintenance-area"
					/>
				</v-col>
			</v-row>

			<div class="d-flex align-center mt-3">
				<v-btn
					small
					class="white--text"
					:style="{ backgroundColor: accentBackground }"
					:disabled="!canSave"
					:loading="saving"
					data-test="maintenance-save"
					@click="save"
				>
					Сохранить
				</v-btn>
				<span v-if="!isLinked" class="text-caption grey--text ml-3">
					Участок не связан с техобслуживанием
				</span>
			</div>
		</div>
	</v-card>
</template>

<script>
/**
 * Связка контрольной точки с участком структуры техобслуживания (ПК - Техобслуживание):
 * производство -> линия -> участок. Сохраняется id участка ТО в andon_areas.structure_area
 * (POST /andon/add_id_maitanence_to_areasAndon). Раньше эти три поля жили в окне "Настройки"
 * участка (DialogEditingStructure) - перенесены сюда, в первый блок вкладки "Сторонние системы".
 *
 * structure - текущая связка точки из getControlPoinsByLayoutId:
 * { production_id, prod_line_id, id_area } или пусто, если участок не связан.
 */
import { httpServer } from "@/api/httpClient"
import { accentBackground } from "@/constans/colors.js"

export default {
	name: "MaintenanceLinkBlock",
	props: {
		// id контрольной точки (andon_areas.id)
		areaId: {
			type: [Number, String],
			required: true,
		},
		structure: {
			type: Object,
			default: null,
		},
	},
	data() {
		return {
			productions: [],
			lines: [],
			areas: [],
			productionId: null,
			lineId: null,
			maintenanceAreaId: null,
			loadingProductions: false,
			loadingLines: false,
			loadingAreas: false,
			saving: false,
			accentBackground,
		}
	},
	computed: {
		savedAreaId() {
			return this.structure?.id_area ?? null
		},
		isLinked() {
			return this.savedAreaId != null && Number(this.savedAreaId) !== 0
		},
		canSave() {
			return (
				!this.saving &&
				this.maintenanceAreaId != null &&
				Number(this.maintenanceAreaId) !== Number(this.savedAreaId)
			)
		},
	},
	watch: {
		// другая точка или обновилась связка после сохранения - выставляем поля заново
		areaId() {
			this.fillFromStructure()
		},
		structure() {
			this.fillFromStructure()
		},
	},
	created() {
		this.loadProductions()
		this.fillFromStructure()
	},
	methods: {
		async fillFromStructure() {
			this.productionId = this.structure?.production_id ?? null
			this.lineId = this.structure?.prod_line_id ?? null
			this.maintenanceAreaId = this.isLinked ? this.savedAreaId : null
			await Promise.all([this.loadLines(), this.loadAreas()])
		},
		async loadProductions() {
			this.loadingProductions = true
			try {
				const response = await httpServer.post("/maitanence/get_productions_maitanence", {})
				this.productions = Array.isArray(response?.data) ? response.data : []
			} catch (error) {
				this.productions = []
				this.$toast.error("Не удалось получить список производств техобслуживания")
			} finally {
				this.loadingProductions = false
			}
		},
		async loadLines() {
			if (!this.productionId) {
				this.lines = []
				return
			}
			this.loadingLines = true
			try {
				const response = await httpServer.post(
					"/maitanence/get_production_lines_maitanence",
					{ id: this.productionId }
				)
				this.lines = Array.isArray(response?.data) ? response.data : []
			} catch (error) {
				this.lines = []
			} finally {
				this.loadingLines = false
			}
		},
		async loadAreas() {
			if (!this.lineId) {
				this.areas = []
				return
			}
			this.loadingAreas = true
			try {
				const response = await httpServer.post(
					"/maitanence/get_production_areas_maitanence",
					{ id: this.lineId }
				)
				this.areas = Array.isArray(response?.data) ? response.data : []
			} catch (error) {
				this.areas = []
			} finally {
				this.loadingAreas = false
			}
		},
		// сменили производство - линия и участок прежнего производства уже не подходят
		onProductionChange() {
			this.lineId = null
			this.maintenanceAreaId = null
			this.areas = []
			this.loadLines()
		},
		onLineChange() {
			this.maintenanceAreaId = null
			this.loadAreas()
		},
		async save() {
			if (!this.canSave) return
			this.saving = true
			try {
				await httpServer.post("/andon/add_id_maitanence_to_areasAndon", {
					id: this.areaId,
					maitanence_id: this.maintenanceAreaId,
				})
				this.$toast.success("Участок связан с техобслуживанием")
				// родитель перечитывает контрольные точки - structure придёт обновлённой
				this.$emit("saved")
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка сохранения связки с техобслуживанием"
				)
			} finally {
				this.saving = false
			}
		},
	},
}
</script>

<style scoped>
.maintenance-link {
	width: 100%;
	overflow: hidden;
}

.maintenance-link__title {
	padding: 6px 12px;
	color: #fff;
	font-size: 14px;
	font-weight: 700;
}

.maintenance-link__body {
	padding: 12px;
}
</style>
