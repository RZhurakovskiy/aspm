<template>
	<div class="text-caption">
		<v-row>
			<v-col> дата с {{ formatDate(date_start) }} </v-col>
			<v-col>
				<CalendarLine v-model="date_start" />
			</v-col>
			<v-col> дата по {{ formatDate(date_end) }} </v-col>
			<v-col>
				<CalendarLine v-model="date_end" />
			</v-col>
			<v-col>
				<v-autocomplete
					label="линия"
					outlined
					dense
					v-model="layout_id"
					:items="lines"
					item-text="title"
					item-value="id"
				></v-autocomplete>
			</v-col>
			<v-col>
				<v-autocomplete
					label="участок"
					outlined
					dense
					v-model="area_id"
					:items="areas"
					item-text="area_title"
					item-value="id"
				></v-autocomplete>
			</v-col>
		</v-row>
		<v-row dense no-gutters>
			<v-col class="elevation-1">Линия</v-col>
			<v-col class="elevation-1">Участок</v-col>
			<v-col class="elevation-1">Время начала</v-col>
			<v-col class="elevation-1">Время окончания</v-col>
			<v-col class="elevation-1">Вход, шт.</v-col>
			<v-col class="elevation-1">Наименование дефекта</v-col>
		</v-row>
		<v-row v-for="batch in defects" :key="batch.id" dense no-gutters>
			<v-col class="elevation-1">{{ batch.line_title }}</v-col>
			<v-col class="elevation-1">{{ batch.area_title }}</v-col>
			<v-col class="elevation-1"
				>{{ new Date(batch.time_start).toLocaleDateString() }}
				{{ new Date(batch.time_start).toLocaleTimeString() }}</v-col
			>
			<v-col class="elevation-1"
				>{{ new Date(batch.time_end).toLocaleDateString() }}
				{{ new Date(batch.time_end).toLocaleTimeString() }}</v-col
			>
			<v-col class="elevation-1">{{ batch.defect_qty }}</v-col>
			<v-col class="elevation-1">
				<div v-for="defect in batch.defect" :key="defect.title">
					{{ defect.defect_title }} - {{ defect.qty }};
				</div></v-col
			>
		</v-row>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import CalendarLine from '@/components/CalendarLine.vue'

export default {
	data() {
		return {
			defects: [],
			// Строки YYYY-MM-DD, как их отдаёт календарь (CalendarLine): иначе в запрос уходила бы
			// ISO-метка с текущим временем и выборка за сегодня начиналась бы с момента открытия страницы
			date_start: this.todayString(),
			date_end: this.todayString(),
			lines: [],
			areas: [],
			layout_id: 0,
			area_id: 0,
		}
	},
	mounted() {
		this.getDataList()
		this.getLayoutList()
	},
	watch: {
		date_start() {
			this.getDataList()
		},
		date_end() {
			this.getDataList()
		},
		layout_id() {
			this.getControlPoints()
			this.getDataList()
		},
		area_id() {
			this.getDataList()
		},
	},
	methods: {
		todayString() {
			const now = new Date()
			const month = String(now.getMonth() + 1).padStart(2, '0')
			const day = String(now.getDate()).padStart(2, '0')
			return `${now.getFullYear()}-${month}-${day}`
		},
		formatDate(value) {
			if (!value) return ''
			const [year, month, day] = String(value).slice(0, 10).split('-')
			return year && month && day ? `${day}.${month}.${year}` : String(value)
		},
		getDataList() {
			httpServer
				.post('/ControlList/DataForDefectsTable', {
					date_start: this.date_start,
					date_end: this.date_end,
					layout_id: this.layout_id,
					area_id: this.area_id,
				})
				.then(response => {
					this.defects = response.data
				})
		},
		getLayoutList() {
			httpServer
				.get('/andon/getLayoutList', {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(response => {
					this.lines = response.data
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		getControlPoints() {
			httpServer
				.post(
					'/andon/getControlPoinsByLayoutId',
					{
						id: this.layout_id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.areas = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
	},
	components: {
		CalendarLine,
	},
}
</script>
