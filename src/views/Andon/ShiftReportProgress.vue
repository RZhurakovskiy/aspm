<template>
	<div>
		<div class="header-item mb-2">
			<div class="stations-title">Информация по наработкам, по станциям</div>
		</div>
		<div class="filters-item">
			<v-row>
				<v-col>
					<div class="text-left font-weight-bold text-caption">
						<span>Выберите лэйаут:</span>
					</div>
					<v-autocomplete
						:items="layouts"
						item-value="id"
						item-text="title"
						v-model="selectLayout"
						solo
						dense
						:loading="layoutsLoading"
						clearable
					></v-autocomplete>
				</v-col>
				<v-col>
					<div class="text-left font-weight-bold text-caption">
						<span>Выберите станцию:</span>
					</div>
					<v-autocomplete
						:items="stantions"
						item-value="id"
						item-text="title"
						v-model="selectStantion"
						solo
						dense
						:loading="layoutsLoading"
						clearable
					></v-autocomplete>
				</v-col>
				<v-col>
					<div class="text-left font-weight-bold text-caption">
						<span>Выберите год:</span>
					</div>
					<v-select
						:items="availableYears"
						v-model="selectYear"
						solo
						dense
					></v-select>
				</v-col>
			</v-row>
		</div>

		<v-card v-if="selectLayout && selectedLayout" class="mb-2">
			<v-card-title
				style="background-color: #2d2d2d; color: #fff"
				class="text-caption"
			>
				{{ selectedLayout.title }} ({{ selectYear }} год)
			</v-card-title>
			<v-card-text>
				<v-skeleton-loader
					v-if="shiftDataLoading"
					type="article"
				></v-skeleton-loader>
				<div v-else-if="shiftDataError" class="error--text">
					Ошибка загрузки данных: {{ shiftDataError }}
				</div>
				<div v-else-if="weekShitData && weekShitData.length"></div>
				<div v-else class="text-center py-4 grey--text">
					Нет данных для выбранного периода
				</div>
			</v-card-text>
		</v-card>

		<div v-if="!selectLayout" class="text-center py-6 grey--text">
			Выберите станцию для отображения информации
		</div>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
export default {
	name: "ShiftReportProgress",
	data() {
		return {
			layouts: [],
			stantions: [],
			layoutsLoading: false,
			selectYear: "2025",
			selectLayout: null,
			weekShitData: [],
			shiftDataLoading: false,
			shiftDataError: null,
			availableYears: ["2024", "2025", "2026"],
		}
	},
	computed: {
		selectedLayout() {
			return this.layouts.find(l => l.id === this.selectLayout) || null
		},
	},
	mounted() {
		this.fetchLayoutList()
	},
	watch: {
		selectLayout(newVal) {
			if (newVal) {
				this.fetchShiftDataToWeek()
			}
		},

		selectYear() {
			if (this.selectLayout) {
				this.fetchShiftDataToWeek()
			}
		},
	},
	methods: {
		async fetchShiftDataToWeek() {
			this.shiftDataLoading = true
			this.shiftDataError = null

			try {
				const response = await httpServer.post(
					"/master_workplace/getShift2Area_week",
					{
						area_id: this.selectLayout,
						year: this.selectYear,
					}
				)
				this.weekShitData = response.data || []
			} catch (error) {
				this.shiftDataError = error.response?.data?.message || error.message
				console.error("Ошибка загрузки данных смен:", error)
				this.weekShitData = []
			} finally {
				this.shiftDataLoading = false
			}
		},
		async fetchLayoutList() {
			this.layoutsLoading = true
			try {
				const response = await httpServer.get("/andon/getLayoutList")
				this.layouts = response.data || []
			} catch (error) {
				console.error("Ошибка загрузки списка станций:", error)
				this.layouts = []
			} finally {
				this.layoutsLoading = false
			}
		},
	},
}
</script>

<style scoped>
.header-item {
	display: flex;
	gap: 20px;
}
.stations-title {
	margin-top: 5px;
	background-color: #2d2d2d;
	color: #fff;
	width: 90%;
	height: 30px;
	padding-left: 20px;
	padding-top: 3px;
	padding-bottom: 3px;
	font-size: 16px;
	border-radius: 10px;
	display: flex;
	align-items: center;
	justify-content: left;
}
.filter-item {
	width: 300px;
	display: flex;
	align-items: center;
	justify-content: right;
}
</style>
