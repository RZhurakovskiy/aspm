<template>
	<div class="text-subtitle-2">
		<v-row>
			<v-col class="text-subtitle-2 text-uppercase">
				<div class="d-flex">
					<v-btn class="text-caption pa-0 mr-5" text @click="$router.go(-1)">
						&lt;&lt; вернуться</v-btn
					>
					<v-sheet
						class="white--text text-left elevation-2 pl-2 mb-5 mt-1"
						color="#2D2D2D"
						rounded="lg"
						width="90%"
					>
						<h4>Отчет по простоям</h4>
					</v-sheet>
				</div>

				<div class="d-flex">
					<span class="text-caption mr-3 mt-3">Выберите период дат:</span>
					<CalendarLine v-model="date_start" class="mr-2"></CalendarLine>
					<CalendarLine v-model="date_end"></CalendarLine>
					<span class="text-caption ml-3 mt-3 filter-text"
						>(по умолчанию - последняя неделя)</span
					>
				</div>

				<v-row dense>
					<v-col v-for="(layout, index) of layouts_list" :key="index" cols="2">
						<v-card
							class="text-uppercase py-4 font-weight-bold"
							color="#D1D1D1"
							@click="layout_id = layout.id"
						>
							{{ layout.title }}
						</v-card>
					</v-col>
				</v-row>

				<div v-if="showBlockAreas">
					<div v-if="layout_id > 0">
						<v-card class="elevation-2 mt-2 pa-2">
							<v-sheet
								rounded="lg"
								class="text-subtitle-2 text-left pl-3 pt-1 pb-1 mb-5"
								color="#718896"
								dark
								>Графики по лэйаутам</v-sheet
							>

							<v-sheet
								rounded="lg"
								color="#D1D1D1"
								class="text-caption font-weight-bold text-left pl-3 pt-1 pb-1 mb-5"
								width="300"
								>График по проблемам</v-sheet
							>
							<v-row>
								<v-col cols="12">
									<MainChartProblems
										:number="layout_id"
										:time_start="date_start"
										:time_end="date_end"
									></MainChartProblems>
								</v-col>
							</v-row>
							<v-divider class="mt-10 mb-5"></v-divider>
							<v-sheet
								rounded="lg"
								color="#D1D1D1"
								class="text-caption font-weight-bold text-left pl-3 pt-1 pb-1 mb-5"
								width="300"
								>График по участкам</v-sheet
							>
							<v-row>
								<v-col cols="12">
									<MainChartAreas
										:number="layout_id"
										:time_start="date_start"
										:time_end="date_end"
									></MainChartAreas>
								</v-col>
							</v-row>
						</v-card>
						<v-row>
							<v-col>
								<AndonQntTimers
									:controlPoints="control_points"
									:number="layout_id"
									:time_start="date_start"
									:time_end="date_end"
									:accentBackgroundColor="accentBackgroundColor"
								></AndonQntTimers>
							</v-col>
						</v-row>

						<div v-for="(point, index) of control_points" :key="index">
							<div class="d-flex justify-space-between mt-10">
								<v-sheet
									rounded="lg"
									color="#D1D1D1"
									class="text-caption font-weight-bold text-left pl-3 pt-1 pb-1 mb-5"
									width="600"
									>{{ point.area_title }}</v-sheet
								>

								<v-btn
									small
									:style="{ backgroundColor: accentBackground }"
									class="white--text"
									@click="openBasket(point.id)"
									>корзина</v-btn
								>
							</div>

							<v-row>
								<v-spacer></v-spacer>
								<v-col cols="8">
									<TimeChart
										:number="point.id"
										:time_start="date_start"
										:time_end="date_end"
										height="400px"
									></TimeChart>
								</v-col>
								<v-spacer></v-spacer>
							</v-row>
							<v-row>
								<v-spacer></v-spacer>
								<v-col v-if="!info_windows[index].value" cols="8">
									<v-btn
										@click="openInfo(index)"
										width="100%"
										large
										color="#2d2d2d"
										class="white--text"
										>Подробнее</v-btn
									>
								</v-col>

								<v-spacer></v-spacer>
							</v-row>
							<v-row>
								<v-spacer></v-spacer>
								<v-col v-if="info_windows[index].value" cols="8">
									<ProblemTable
										:number="point.id"
										:time_start="date_start"
										:time_end="date_end"
										:problems="problems"
										height="400px"
									></ProblemTable>
								</v-col>
								<v-spacer></v-spacer>
							</v-row>
						</div>
					</div>

					<div v-if="showReportBlock">
						<v-row>
							<v-col>
								<Bar :options="chartOptions" :data="dash_board" :height="200" />
							</v-col>
							<v-col>
								<Bar
									:options="chartOptions"
									:data="chartTimeQnt"
									:height="200"
								/>
							</v-col>
						</v-row>
					</div>
				</div>
			</v-col>
		</v-row>

		<v-dialog v-model="dialog_history" width="800px">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					История изменений:
				</v-card-title>
				<v-card-text class="text-subtitle-2 text-left">
					<v-card height="400px">
						<v-simple-table height="400px">
							<thead>
								<tr>
									<th class="text-center">Простой</th>
									<th class="text-center">Дата</th>
									<th class="text-center">Начало</th>
									<th class="text-center">Окончание</th>
									<th class="text-center">Продолжительность</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="(problem, index) of history_data" :key="index">
									<template
										v-if="
											Math.trunc(
												(new Date(problem.time_end) -
													new Date(problem.time_start)) /
													60000
											) > 0
										"
									>
										<td>{{ problem.title }}</td>
										<td>{{ problem.time_start.split('T')[0] }}</td>
										<td>
											{{ new Date(problem.time_start).toLocaleTimeString() }}
										</td>
										<td>
											{{ new Date(problem.time_end).toLocaleTimeString() }}
										</td>
										<td>
											{{
												Math.trunc(
													(new Date(problem.time_end) -
														new Date(problem.time_start)) /
														60000
												)
											}}
											мин.
										</td>
									</template>
								</tr>
							</tbody>
						</v-simple-table>
					</v-card>
				</v-card-text>
				<v-divider></v-divider>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="red" text @click="dialog_history = false"
						>закрыть</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>
		<v-snackbar v-model="snackbar">
			{{ error_message }}

			<v-btn color="pink" text @click="snackbar = false"> Close </v-btn>
		</v-snackbar>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import { Bar } from 'vue-chartjs'

import {
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Legend,
	LinearScale,
	Title,
	Tooltip,
} from 'chart.js'

// импорт компонентов
import CalendarLine from '@/components/CalendarLine.vue'
import MainChartAreas from '@/components/charts/MainChartAreas.vue'
import MainChartProblems from '@/components/charts/MainChartProblems.vue'
import QntChart from '@/components/charts/QntChart.vue'
import TimeChart from '@/components/charts/TimeChart.vue'

import AndonQntTimers from '@/components/tables/AndonQntTimers.vue'
import ProblemTable from '@/components/tables/ProblemTable.vue'
// импорт функции проверки аторизации
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)
export default {
	components: {
		Bar,
		CalendarLine,

		TimeChart,
		QntChart,
		ProblemTable,
		MainChartAreas,
		MainChartProblems,
		AndonQntTimers,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			info_windows: [],
			time_start: 0,
			time_end: 0,
			data: [],
			layouts_list: [],
			dialog_history: false,
			history_data: [],
			layout_id: 0,
			control_points: [],
			showBlockAreas: false,
			showBlockProblems: false,
			problems: [],
			area_id: 0,
			problems_data: [],
			options: {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
			},
			chartTimeData: {
				labels: [],
				datasets: [
					{
						data: [],
					},
				],
			},
			chartTimeQnt: {
				labels: [],
				datasets: [
					{
						data: [],
					},
				],
			},
			chartOptions: {
				responsive: true,
			},
			showReportBlock: false,
			counter: 0,
			response_counter: 0,
			date_start: null, //( new Date(new Date() - 60000 * 60 * 24 * 7)).toLocaleDateString("en-EN"),
			date_end: null,
			interface_number: 0,
			snackbar: false,
			error_message: '',

			interfaceNumber: 4,
		}
	},

	mounted() {
		let start_date = new Date(new Date() - 60000 * 60 * 24 * 7)
		this.date_start = start_date.toISOString().split('T')[0]
		this.date_end = new Date().toISOString().split('T')[0]
		this.getLayoutList()
	},
	watch: {
		layout_id() {
			this.getControlPoints()
			this.showBlockAreas = true
		},
		area_id() {
			this.problemListByArea(this.area_id)
		},
		response_counter() {
			this.chartTimeData = {
				labels: [],
				datasets: [
					{
						data: [],
					},
				],
			}
			this.chartTimeQnt = {
				labels: [],
				datasets: [
					{
						data: [],
					},
				],
			}
			if (this.response_counter === this.counter) {
				this.problems_data.forEach(element => {
					this.chartTimeData.labels.push(element.title)
					this.chartTimeData.datasets[0].label = 'Общее время простоя'
					this.chartTimeData.datasets[0].backgroundColor = '#1A237E'
					this.chartTimeQnt.labels.push(element.title)
					this.chartTimeQnt.datasets[0].label = 'Количество остановок'
					this.chartTimeQnt.datasets[0].backgroundColor = '#1A237E'
					let summ = 0
					element.timers.forEach(timer => {
						let time =
							(new Date(timer.time_end) - new Date(timer.time_start)) / 60000
						summ += time
					})
					this.chartTimeData.datasets[0].data.push(summ)
					this.chartTimeQnt.datasets[0].data.push(element.timers.length)
				})
				this.showReportBlock = true
			}
		},

		date_start() {},
		date_end() {
			this.showReportBlock = false
			let new_date = new Date(this.date_end)
			new_date = new_date.setHours(this.time_end)
			this.problemListByArea(this.area_id)
		},
		time_start() {
			this.showReportBlock = false
			let new_date = new Date(this.date_start)
			new_date = new_date.setHours(this.time_start)
			this.problemListByArea(this.area_id)
		},
		time_end() {
			this.showReportBlock = false
			let new_date = new Date(this.date_end)
			new_date = new_date.setHours(this.time_end)
			this.problemListByArea(this.area_id)
		},
	},

	methods: {
		getLayoutList() {
			httpServer
				.get('/andon/getLayoutList', {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(response => {
					this.layouts_list = response.data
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
					this.control_points = res.data
					this.control_points.forEach(point => {
						this.info_windows.push({
							value: false,
						})
					})
				})
				.catch(error => {
					console.log(error)
				})
		},
		async problemListByArea(id) {
			httpServer
				.post(
					'/andon/getProblemListByArea',
					{
						point_id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.problems = res.data

					this.problems_data = []
					this.response_counter = 0
					this.counter = this.problems.length
					this.problems.forEach(async problem => {
						await this.getAllTimersByPointIdByDate(
							problem.id,
							problem.title,
							this.date
						)
					})
				})
				.catch(error => {
					console.log(error)
				})
		},
		getAllTimersByPointIdByDate(id, title, date) {
			httpServer
				.post(
					'/andon/getAllTimersByPointIdByDate',
					{
						id: id,
						date: {
							date_start: this.date_start,
							date_end: this.date_end,
						},
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.problems_data.push({
						title: title,
						timers: res.data,
					})
				})
				.catch(error => {
					console.log(error)
				})
		},
		openInfo(index) {
			this.info_windows.forEach(element => (element.value = false))

			this.info_windows[index].value = true

			const point = this.control_points[index]

			httpServer
				.post(
					'/andon/getProblemListByArea',
					{
						point_id: point.id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.problems = response.data
				})
				.catch(error => {
					console.error('Ошибка при загрузке проблем:', error)
				})
		},

		openBasket(id) {
			this.dialog_history = true
			httpServer
				.post(
					'/andon/get_timers_problem_graph',
					{
						area_id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.history_data = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
	},
	computed: {
		dash_board() {
			return this.chartTimeData
		},
	},
}
</script>
