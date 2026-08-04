<template>
	<BaseDialog
		:value="localOpen"
		@input="v => (localOpen = v)"
		width="98%"
		maxWidth="1920px"
	>
		<template #header>
			<div>Распределение времени</div>
		</template>
		<template #default>
			<v-btn
				color="#2d2d2d"
				dark
				small
				class="mb-3"
				:disabled="loading"
				@click="addRow"
			>
				<v-icon small left>mdi-plus</v-icon>
				Добавить простой
			</v-btn>
			<v-progress-linear
				v-if="loading"
				indeterminate
				color="primary"
				class="mb-2"
			></v-progress-linear>
			<div
				v-for="(row, index) in rows"
				:key="row._key"
				class="mb-3"
			>
				<v-card outlined>
					<v-card-text>
						<div class="d-flex justify-space-between align-center mb-2">
							<span class="font-weight-bold">Простой {{ index + 1 }}</span>
							<div>
								<v-btn
									text
									small
									color="primary"
									:disabled="savingId === row._key"
									@click="saveRow(index)"
								>
									<v-icon small left>mdi-content-save</v-icon>
									Сохранить
								</v-btn>
								<v-btn
									text
									small
									color="error"
									:disabled="deletingId === row._key"
									@click="removeRow(index)"
								>
									<v-icon small left>mdi-delete</v-icon>
									Удалить
								</v-btn>
							</div>
						</div>
						<div class="horizontal-scroll-container">
							<v-row dense class="flex-nowrap" style="min-width: min-content">
								<v-col cols="auto" class="flex-col-min" style="min-width: 160px">
									<div class="text-left text-caption">Участок</div>
									<v-autocomplete
										:items="areasData"
										item-text="area_title"
										item-value="area_title"
										v-model="row.area"
										outlined
										dense
										hide-details
										clearable
									></v-autocomplete>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 200px">
									<div class="text-left text-caption">Вид простоя</div>
									<v-autocomplete
										:items="downtimeTypes"
										item-text="title"
										item-value="value"
										v-model="row.type_downtime"
										outlined
										dense
										hide-details
										clearable
									></v-autocomplete>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 130px">
									<div class="text-left text-caption">Время простоя, мин</div>
									<v-text-field
										v-model="row.time_downtime"
										type="number"
										outlined
										dense
										hide-details
									></v-text-field>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 120px">
									<div class="text-left text-caption">Потери в шт.</div>
									<v-text-field
										v-model="row.losses"
										type="number"
										outlined
										dense
										hide-details
									></v-text-field>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 200px">
									<div class="text-left text-caption">Модели</div>
									<v-text-field
										v-model="row.models"
										outlined
										dense
										hide-details
										placeholder="Названия через запятую"
									></v-text-field>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 180px">
									<div class="text-left text-caption">Описание</div>
									<v-text-field
										v-model="row.description"
										outlined
										dense
										hide-details
									></v-text-field>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 180px">
									<div class="text-left text-caption">Корневая причина</div>
									<v-text-field
										v-model="row.root_cause"
										outlined
										dense
										hide-details
									></v-text-field>
								</v-col>
								<v-col cols="auto" class="flex-col-min" style="min-width: 180px">
									<div class="text-left text-caption">Действия</div>
									<v-text-field
										v-model="row.measures_taken"
										outlined
										dense
										hide-details
									></v-text-field>
								</v-col>
							</v-row>
						</div>
					</v-card-text>
				</v-card>
			</div>
			<div
				v-if="rows.length === 0 && !loading"
				class="text--secondary text-center py-4"
			>
				Нет записей. Нажмите «Добавить простой».
			</div>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"
import { httpServer } from "@/api/httpClient"
import { mapState } from "vuex"

let keySeq = 0
function nextKey() {
	keySeq += 1
	return `k-${keySeq}`
}

function emptyRow() {
	return {
		_key: nextKey(),
		id: null,
		area: null,
		type_downtime: null,
		time_downtime: "",
		losses: "",
		models: "",
		description: "",
		root_cause: "",
		measures_taken: "",
	}
}

function mapApiRow(r) {
	return {
		_key: nextKey(),
		id: r.id,
		area: r.area || null,
		type_downtime: r.type_downtime || null,
		time_downtime: r.time_downtime != null ? String(r.time_downtime) : "",
		losses: r.losses != null ? String(r.losses) : "",
		models: r.models != null ? String(r.models) : "",
		description: r.description != null ? String(r.description) : "",
		root_cause: r.root_cause != null ? String(r.root_cause) : "",
		measures_taken: r.measures_taken != null ? String(r.measures_taken) : "",
	}
}

export default {
	name: "DialogTimeDistribution",
	components: { BaseDialog },
	props: {
		value: { type: Boolean, default: false },
		shiftId: { type: [String, Number], default: null },
		layoutId: { type: [String, Number], default: null },
		areaId: { type: [String, Number], default: null },
	},
	data() {
		return {
			rows: [],
			loading: false,
			savingId: null,
			deletingId: null,
		}
	},
	computed: {
		localOpen: {
			get() {
				return this.value
			},
			set(v) {
				this.$emit("input", v)
			},
		},
		downtimeTypes() {
			return DOWNTIME_TYPES
		},
		...mapState("getAreaListModelWork", ["areasData"]),
	},
	watch: {
		value(visible) {
			if (visible) {
				this.onOpen()
			}
		},
	},
	methods: {
		authHeaders() {
			return { Authorization: "Bearer " + (localStorage.jwt || "") }
		},
		async onOpen() {
			this.rows = []
			if (!this.shiftId) return
			this.loading = true
			try {
				if (this.layoutId != null && this.areaId != null) {
					await this.$store.dispatch(
						"getAreaListModelWork/fetchAreaListModelWork",
						{ layoutId: this.layoutId, areaId: this.areaId }
					)
				}
				const { data } = await httpServer.post(
					"/master_workplace/get_shift_time_distribution",
					{ id_shift: this.shiftId },
					{ headers: this.authHeaders() }
				)
				const list = Array.isArray(data.rows) ? data.rows : []
				this.rows = list.map(mapApiRow)
			} catch (e) {
				console.error("get_shift_time_distribution", e)
				this.$toast.error(
					(e.response && e.response.data && e.response.data.message) ||
						"Не удалось загрузить распределение времени"
				)
			} finally {
				this.loading = false
			}
		},
		addRow() {
			this.rows.push(emptyRow())
		},
		async saveRow(index) {
			const row = this.rows[index]
			if (!row) return
			if (!this.shiftId) {
				this.$toast.error("Нет id смены")
				return
			}
			this.savingId = row._key
			try {
				const payload = {
					id_shift: this.shiftId,
					id: row.id,
					area: row.area,
					type_downtime: row.type_downtime,
					time_downtime: row.time_downtime,
					losses: row.losses,
					models: row.models,
					description: row.description,
					root_cause: row.root_cause,
					measures_taken: row.measures_taken,
				}
				const { data } = await httpServer.post(
					"/master_workplace/upsert_shift_time_distribution",
					payload,
					{ headers: this.authHeaders() }
				)
				const saved = data.row
				if (saved && saved.id != null) {
					this.$set(this.rows, index, {
						...mapApiRow(saved),
						_key: row._key,
					})
				}
				this.$toast.success("Сохранено")
				await this.$store.dispatch("shiftTimeDistribution/fetch", this.shiftId)
				this.$emit("saved")
			} catch (e) {
				console.error("upsert_shift_time_distribution", e)
				this.$toast.error(
					(e.response && e.response.data && e.response.data.message) ||
						"Ошибка сохранения"
				)
			} finally {
				this.savingId = null
			}
		},
		async removeRow(index) {
			const row = this.rows[index]
			if (!row) return
			if (row.id == null) {
				this.rows.splice(index, 1)
				return
			}
			if (!this.shiftId) return
			this.deletingId = row._key
			try {
				await httpServer.post(
					"/master_workplace/delete_shift_time_distribution",
					{ id_shift: this.shiftId, id: row.id },
					{ headers: this.authHeaders() }
				)
				this.rows.splice(index, 1)
				this.$toast.success("Удалено")
				await this.$store.dispatch("shiftTimeDistribution/fetch", this.shiftId)
				this.$emit("saved")
			} catch (e) {
				console.error("delete_shift_time_distribution", e)
				this.$toast.error(
					(e.response && e.response.data && e.response.data.message) ||
						"Ошибка удаления"
				)
			} finally {
				this.deletingId = null
			}
		},
	},
}
</script>

<style scoped>
.horizontal-scroll-container {
	overflow-x: auto;
	width: 100%;
}
.flex-col-min {
	flex: 0 0 auto;
}
</style>
