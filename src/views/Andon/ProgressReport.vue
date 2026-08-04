<template>
	<div class="text-subtitle-2">
		<div class="d-flex align-center mt-2 mb-2">
			<v-btn text class="text-caption" @click="$router.go(-1)">
				&lt;&lt; Вернуться</v-btn
			>
			<v-sheet
				width="90%"
				class="text-left white--text elevation-2 pl-2"
				color="#2d2d2d"
				rounded="lg"
			>
				<h4>Отчет по наработкам</h4>
			</v-sheet>
		</div>
		<v-card class="pa-2 rounded-lg">
			<ReportsFilter
				:layouts_list.sync="layouts_list"
				:selectedLayout.sync="selectedLayout"
				:date_start.sync="date_start"
				:date_end.sync="date_end"
			/>

			<v-row dense class="ma-2 pt-3 pb-3">
				<v-divider></v-divider>
			</v-row>

			<div v-if="showBlockAreas">
				<div v-if="layout_id > 0">
					<v-row>
						<v-col cols="4">
							<v-sheet color="#718896" class="text-subtitle-2" dark
								>Дефектность по моделям - {{ save_layout_title }}</v-sheet
							>
						</v-col>
					</v-row>

					<v-row class="pa-2" dense>
						<v-col>
							<v-data-table
								:headers="headers"
								:items="defect_table_data"
								item-value="name"
								class="elevation-1 text-caption"
								:footer-props="{ itemsPerPageText: 'Количество записей' }"
								:loading="isLoading"
								loading-text="загрузка данных..."
							>
								<template v-slot:footer="{ pageStart, pageStop, itemsLength }">
									<span class="page-text">
										{{ pageStart }}-{{ pageStop }} из {{ itemsLength }}
									</span>
								</template>

								<template v-slot:no-data> Данные отсутствуют </template>
								<template v-slot:progress>
									<div
										class="d-flex justify-center align-center"
										style="height: 200px"
									>
										<v-progress-circular
											indeterminate
											color="primary"
											class="ma-3"
										></v-progress-circular>
									</div>
								</template>

								<template v-slot:[`item.model_article`]="{ item }">
									{{ item.model }} {{ item.article }}
								</template>
								<template v-slot:[`item.qnt_glass`]="{ item }">
									{{ item.qnt_glass }}
								</template>
								<template v-slot:[`item.nrft`]="{ item }">
									{{
										Math.trunc((item.qnt_defects / item.qnt_glass) * 10000) /
										100
									}}%
								</template>
								<template v-slot:[`item.top_defects`]="{ item }">
									<div class="d-flex flex-wrap ga-10">
										<v-chip
											v-for="(defect, index) in formattedDefects.find(
												d =>
													d.model === item.model && d.article === item.article
											)?.topDefects"
											:key="index"
											class="white--text ma-1"
											color="blue"
											label
										>
											{{ defect.title }} - {{ defect.qnt }} /
											{{
												Math.trunc((defect.qnt / item.qnt_glass) * 10000) / 100
											}}%
										</v-chip>
									</div>
								</template>

								<template v-slot:[`item.chart`]="{ item }">
									<v-img
										src="../../../public/icon-project/chart-box-outline.png"
										width="25"
										@click="openChartUI(item.model, item.article)"
										class="cursor-pointer"
									></v-img>
								</template>
							</v-data-table>
						</v-col>
					</v-row>

					<v-row>
						<v-col cols="4">
							<v-sheet color="#718896" class="text-subtitle-2" dark
								>Дефектность по участкам - {{ save_layout_title }}</v-sheet
							>
						</v-col>
					</v-row>
					<v-row v-for="(layout, index) in report_by_area" :key="index">
						<v-col>
							<v-row>
								<v-col>
									<v-card
										v-for="(control_point, index) in layout.control_point"
										class="mb-5"
										:key="index"
									>
										<v-card-title
											:style="{ backgroundColor: cardBackground }"
											class="text-subtitle-2 text-left white--text"
										>
											<v-row>
												<v-col>
													{{ control_point.area_title }}
												</v-col>
												<v-spacer></v-spacer>
												<v-col cols="1">
													<v-img
														v-if="control_point.checklist.length > 0"
														src="../../../public/icon-project/graphics-icon.png"
														width="35px"
														@click="
															openChartByAreaUI(
																control_point.checklist[0].area_id
															)
														"
													></v-img>
												</v-col>
											</v-row>
										</v-card-title>
										<v-card-text>
											<v-data-table
												:headers="headers_table"
												:items="control_point.checklist"
												item-value="id"
												@click:row="showDefectsByAreaAndChecklist"
												:footer-props="{
													itemsPerPageText: 'Количество записей',
												}"
												:loading="isLoading1"
												loading-text="загрузка данных..."
											>
												<template
													v-slot:footer="{ pageStart, pageStop, itemsLength }"
												>
													{{ pageStart }}-{{ pageStop }} из {{ itemsLength }}
												</template>

												<template v-slot:progress>
													<div
														class="d-flex justify-center align-center"
														style="height: 200px"
													>
														<v-progress-circular
															indeterminate
															color="primary"
															class="ma-3"
														></v-progress-circular>
													</div>
												</template>

												<template v-slot:no-data> Данные отсутствуют </template>

												<template v-slot:[`item.time_start`]="{ item }">
													{{ new Date(item.time_start).toLocaleDateString() }}
												</template>

												<template v-slot:[`item.model`]="{ item }">
													{{ item.model_title }} {{ item.article }}
												</template>

												<template v-slot:[`item.nrft`]="{ item }">
													{{ ((item.nrft / item.quantity) * 100).toFixed(2) }}
													%
												</template>

												<template v-slot:[`item.scrap`]="{ item }">
													{{ ((item.scrap / item.quantity) * 100).toFixed(2) }}
													%
												</template>
											</v-data-table>
										</v-card-text>
									</v-card>
								</v-col>
							</v-row>
						</v-col>
					</v-row>

					<v-row>
						<v-col cols="4">
							<v-sheet color="#718896" class="text-caption" dark
								>Графики отчетов по наработкам</v-sheet
							>
						</v-col>
					</v-row>
				</div>
				<v-row dense class="mt-10">
					<v-col cols="6">
						<v-sheet
							color="#D1D1D1"
							rounded="lg"
							class="mb-2 text-left pl-2 text--primary font-weight-bold"
							width="250"
							dark
							>NSL</v-sheet
						>
						<GraphicsNsl
							:number="layout_id"
							:time_start="date_start"
							:time_end="date_end"
						></GraphicsNsl>
					</v-col>
					<v-col cols="6">
						<v-sheet
							color="#D1D1D1"
							rounded="lg"
							class="mb-2 text-left pl-2 text--primary font-weight-bold"
							width="250"
							dark
							>SCRAP</v-sheet
						>
						<GraphicsCurrentScrap
							:number="layout_id"
							:time_start="date_start"
							:time_end="date_end"
						></GraphicsCurrentScrap>
					</v-col>
					<v-col cols="6">
						<v-sheet
							color="#D1D1D1"
							rounded="lg"
							class="mb-2 text-left pl-2 text--primary font-weight-bold"
							width="250"
							dark
							>NRFT</v-sheet
						>
						<GraphicsCurrentNrft
							:number="layout_id"
							:time_start="date_start"
							:time_end="date_end"
						></GraphicsCurrentNrft>
					</v-col>
					<v-col cols="6">
						<v-sheet
							color="#D1D1D1"
							rounded="lg"
							class="mb-2 text-left pl-2 text--primary font-weight-bold"
							width="250"
							dar
							>SCRAP + NRFT</v-sheet
						>
						<GraphicsCurrentNrftScrap
							:number="layout_id"
							:time_start="date_start"
							:time_end="date_end"
						></GraphicsCurrentNrftScrap>
					</v-col>
				</v-row>

				<v-card class="pa-5 mt-10">
					<v-row dense>
						<v-col>
							<v-row dense>
								<v-col cols="2">
									<v-autocomplete
										outlined
										dense
										filled
										:items="control_points"
										item-text="area_title"
										item-value="id"
										v-model="layouts_id"
										label="Участок"
									></v-autocomplete>
								</v-col>
								<v-col cols="2">
									<v-autocomplete
										outlined
										dense
										filled
										:items="defects_list"
										item-text="title"
										item-value="id"
										v-model="defect_id"
										label="Список дефектов"
									>
										<template v-slot:no-data>
											<v-list-item>
												<v-list-item-content>
													<v-list-item-title v-if="layouts_id === 0"
														>Данные отсутствуют.<br /><br /><strong
															>Выберите департамент.</strong
														></v-list-item-title
													>
													<v-list-item-title v-if="layouts_id !== 0"
														>Данные по департаменту <br /><br />
														отсутствуют.</v-list-item-title
													>
												</v-list-item-content>
											</v-list-item>
										</template>
									</v-autocomplete>
								</v-col>
								<v-col cols="1" v-for="types of types_data" :key="types.title">
									<v-card
										@click="selectTypes(types.value)"
										class="white--text d-flex align-center justify-center cursor-pointer"
										height="40"
										:style="{
											backgroundColor:
												selectedType === types.value
													? buttonBackground
													: cardBackground,
										}"
										>{{ types.title }}</v-card
									>
								</v-col>
							</v-row>
						</v-col>
					</v-row>

					<v-row v-if="layouts_id === 0">
						<v-spacer></v-spacer>
						<v-col cols="8">
							<v-card height="300px">
								<h4
									class="d-flex align-center justify-center red--text"
									style="height: 100%"
								>
									Выберите участок
								</h4>
							</v-card>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row v-if="defect_id === 0 && layouts_id > 0">
						<v-spacer></v-spacer>
						<v-col cols="8">
							<v-card height="300px">
								<h4
									class="d-flex align-center justify-center red--text"
									style="height: 100%"
								>
									Выберите дефект из списка дефектов
								</h4>
							</v-card>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense v-if="defect_id > 0 && layouts_id > 0">
						<v-spacer></v-spacer>

						<v-col cols="8">
							<v-sheet
								color="indigo darken-4 pl-2"
								class="mb-2"
								width="200"
								dark
								>Тренд по дефектам</v-sheet
							>
							<ChartCurrentNrftScrapDWMY
								:number="type_value"
								:areaID="layouts_id"
								:defectID="defect_id"
							></ChartCurrentNrftScrapDWMY>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
				</v-card>

				<CardGraphicsTableScrap
					:area_id1.sync="area_id1"
					:control_points.sync="control_points"
					:date_start1.sync="date_start1"
					:date_end1.sync="date_end1"
					:layout_id="layout_id"
				/>
			</div>
		</v-card>

		<v-dialog v-model="chart_ui" width="800">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: cardBackground }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					График дефектов <br />
					{{ model_ui }} {{ article_ui }}
				</v-card-title>

				<v-card-text>
					<Bar :data="chart_data" :options="chartOptions" />
				</v-card-text>

				<v-divider></v-divider>

				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="primary" text @click="chart_ui = false"> OK </v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-dialog v-model="show_dialog_defects" width="800">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: cardBackground }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					Дефекты по наработке
				</v-card-title>

				<v-card-text>
					<v-row>
						<v-col> NRFT </v-col>
					</v-row>
					<v-row>
						<v-col>
							<v-simple-table v-if="defects_by_checklist.length > 0">
								<tbody>
									<template v-for="(item, index) in defects_by_checklist">
										<tr v-if="item.nrft != '0'" :key="index">
											<td>{{ item.title }}</td>
											<td>{{ item.nrft }} шт.</td>
										</tr>
									</template>
								</tbody>
							</v-simple-table>
							<div v-else>
								<span class="font-weight-bold">Дефекты отсутствуют</span>
							</div>
						</v-col>
					</v-row>
					<v-row>
						<v-col> SCRAP </v-col>
					</v-row>
					<v-row>
						<v-col>
							<v-simple-table v-if="defects_by_checklist.length > 0">
								<tbody>
									<template v-for="(item, index) in defects_by_checklist">
										<tr v-if="item.scrap != '0'" :key="index">
											<td>{{ item.title }}</td>
											<td>{{ item.scrap }} шт.</td>
										</tr>
									</template>
								</tbody>
							</v-simple-table>
							<div v-else>
								<span class="font-weight-bold">Дефекты отсутствуют</span>
							</div>
						</v-col>
					</v-row>
				</v-card-text>

				<v-divider></v-divider>

				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="primary" text @click="show_dialog_defects = false">
						OK
					</v-btn>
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
import { httpServer } from "@/api/httpClient"

import {
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Legend,
	LinearScale,
	Title,
	Tooltip,
} from "chart.js"
import { Bar } from "vue-chartjs"

import QntChart from "@/components/charts/QntChart.vue"
import TimeChart from "@/components/charts/TimeChart.vue"
import ProblemTable from "@/components/tables/ProblemTable.vue"

import ChartCurrentNrftScrapDWMY from "@/components/chartsDefects/ChartCurrentNrftScrapDWMY.vue"
import GraphicsCurrentNrft from "@/components/chartsDefects/GraphicsCurrentNrft.vue"
import GraphicsCurrentNrftScrap from "@/components/chartsDefects/GraphicsCurrentNrftScrap.vue"
import GraphicsCurrentScrap from "@/components/chartsDefects/GraphicsCurrentScrap.vue"
import GraphicsNsl from "@/components/chartsDefects/GraphicsNsl.vue"

import CardGraphicsTableScrap from "@/components/reportsHeader/CardGraphicsTableScrap.vue"
import ReportsFilter from "@/components/reportsHeader/ReportsFilter.vue"
import { buttonBackground, cardBackground } from "@/constans/colors.js"
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

export default {
	data() {
		return {
			isLoading: true,
			isLoading1: true,
			save_layout_title: "",
			chart_ui: false,
			defect_table_data: [],
			defects_by_checklist: [],
			chart_ui: false,
			model_ui: "",
			article_ui: "",
			chart_data: {},
			chartOptions: {
				responsive: true,
				maintainAspectRatio: false,
				radius: 5,
				scales: {
					x: {
						stacked: true,
					},
					y: {
						stacked: true,
					},
				},
			},
			show_dialog_defects: false,
			types_data: [
				{
					title: "День",
					value: 0,
				},
				{
					title: "Неделя",
					value: 1,
				},
				{
					title: "Месяц",
					value: 2,
				},
			],
			buttonBackground,
			cardBackground,
			info_windows: [],
			time_start: 0,
			time_end: 0,
			data: [],
			layouts_list: [],
			layout_id: 0,
			layouts_id: 0,
			defect_id: 0,
			type_value: 0,
			selectedType: null,
			control_points: [],
			showBlockAreas: false,
			showBlockProblems: false,
			problems: [],
			area_id: null,
			area_id1: null,
			problems_data: [],

			report_by_area: [],
			options: {
				year: "numeric",
				month: "long",
				day: "numeric",
				hour: "numeric",
				minute: "numeric",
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
				plugins: {
					datalabels: {
						color: "white",
						anchor: "center",
						align: "center",
					},
				},
			},
			defects_list: [],
			showReportBlock: false,
			counter: 0,
			response_counter: 0,
			date_start: null, //( new Date(new Date() - 60000 * 60 * 24 * 7)).toLocaleDateString("en-EN"),
			date_end: null,
			date_start1: null,
			date_end1: null,
			interface_number: 0,
			snackbar: false,
			error_message: "",

			headers: [
				{
					text: "Модель",
					value: "model_article",
				},
				{
					text: "Вход",
					value: "qnt_glass",
				},
				{
					text: "NRFT",
					value: "nrft",
				},
				{
					text: "Дефект в топе",
					value: "top_defects",
				},
				{
					text: "Графики",
					value: "chart",
				},
			],
			headers_table: [
				{
					text: "Дата",
					value: "time_start",
				},
				{
					text: "Модель",
					value: "model",
				},
				{
					text: "Количество",
					value: "quantity",
				},
				{
					text: "NRFT",
					value: "nrft",
				},
				{
					text: "Брак",
					value: "scrap",
				},
			],

			selectedLayout: null,
			interfaceNumber: 3,
		}
	},
	components: {
		Bar,

		TimeChart,
		QntChart,
		ProblemTable,
		GraphicsCurrentNrft,
		GraphicsNsl,
		GraphicsCurrentScrap,
		GraphicsCurrentNrftScrap,
		ChartCurrentNrftScrapDWMY,

		ReportsFilter,
		CardGraphicsTableScrap,
	},

	watch: {
		layout_id() {
			this.showBlockAreas = false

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
		},
	},

	watch: {
		layout_id() {
			this.getControlPoints()
			this.defect_table_data = []
			this.report_by_area = []
			this.getTopDefectByArticle()
			this.getReportByArea()
			this.showBlockAreas = true
		},
		layouts_id() {
			this.defectsList()
		},
		area_id() {
			this.problemListByArea(this.area_id)
		},
		response_counter() {
			const intialChartDataSet = {
				labels: [],
				datasets: [
					{
						data: [],
						backgroundColor: "#1A237E",
					},
				],
			}

			this.chartTimeData = JSON.parse(JSON.stringify(intialChartDataSet))
			this.chartTimeQnt = JSON.parse(JSON.stringify(intialChartDataSet))

			if (this.response_counter !== this.counter) {
				return
			}

			this.problems_data.forEach(element => {
				// Destructure timers array
				const { title, timers } = element

				this.chartTimeData.labels.push(title)
				this.chartTimeQnt.labels.push(title)

				const totalTime = timers.reduce((sum, timer) => {
					const timeStart = new Date(timer.time_start)
					const timeEnd = new Date(timer.time_end)
					const duration = (timeEnd - timeStart) / 60000 // Convert to minutes
					return sum + duration
				}, 0)

				this.chartTimeData.datasets[0].data.push(totalTime)
				this.chartTimeQnt.datasets[0].data.push(timers.length)
			})

			this.chartTimeData.datasets[0].label = "Общее время простоя"
			this.chartTimeQnt.datasets[0].label = "Количество остановок"

			this.showReportBlock = true
		},

		date_start() {
			this.report_by_area = []
			this.getReportByArea()
			this.getTopDefectByArticle()
		},
		date_end() {
			this.showReportBlock = false
			let new_date = new Date(this.date_end)
			new_date = new_date.setHours(this.time_end)
			this.problemListByArea(this.area_id)
			this.getTopDefectByArticle()

			this.report_by_area = []
			this.getReportByArea()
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
		selectedLayout(valObject) {
			this.layout_id = valObject.id
			this.save_layout_title = valObject.title
		},
	},
	mounted() {
		let start_date = new Date(new Date() - 60000 * 60 * 24 * 7)
		let end_date = new Date(new Date() + 60000 * 60 * 24 * 7)
		this.date_start = start_date.toISOString().split("T")[0]
		this.date_end = end_date.toISOString().split("T")[0]
		this.checkAuth()
		this.getLayoutList()
	},
	methods: {
		routeLayout(layout_id, layout_title) {
			this.layout_id = layout_id
			this.save_layout_title = layout_title
		},
		getTopDefectByArticle() {
			this.isLoading = true
			httpServer
				.post("/ControlList/getTopDefectByArticle", {
					depart_id: this.layout_id,
					time_start: this.date_start,
					time_end: this.date_end,
				})
				.then(response => {
					this.defect_table_data = response.data
					this.isLoading = false
				})
		},

		getReportByArea() {
			this.isLoading1 = true
			httpServer
				.post("/ControlList/reportChecklistsByArea", {
					depart_id: this.layout_id,
					time_start: this.date_start,
					time_end: this.date_end,
				})
				.then(response => {
					this.report_by_area = response.data
					this.isLoading1 = false
				})
		},
		openChartUI(model, article) {
			this.model_ui = model
			this.article_ui = article
			httpServer
				.post("/ControlList/getChartDefectsByArticle", {
					article: article,
					areas: 1,
				})
				.then(response => {
					this.chart_data = response.data
					this.chart_ui = true
				})
		},
		openChartByAreaUI(area_id) {
			httpServer
				.post("/ControlList/openChartByAreaUI", {
					area_id: area_id,
					time_start: this.date_start,
					time_end: this.date_end,
				})
				.then(response => {
					this.chart_data = response.data
					this.chart_ui = true
				})
		},
		showDefectsByAreaAndChecklist(checklist_id) {
			httpServer
				.post("/ControlList/getDefectsByCheckList", {
					checklist_id: checklist_id.id,
				})
				.then(response => {
					this.defects_by_checklist = response.data
					this.show_dialog_defects = true
				})
		},
		// -----------------------------------------------------
		selectTypes(type_value) {
			this.type_value = type_value
			this.selectedType = type_value
		},
		defectsList() {
			httpServer
				.post("/ControlList/list_defects", {
					prod_area_id: this.layouts_id,
				})
				.then(response => {
					this.defects_list = response.data.defects
				})
				.catch(error => {
					console.log(error)
				})
		},
		getLayoutList() {
			httpServer
				.get("/andon/getLayoutList", {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(response => {
					this.layouts_list = response.data
				})
				.catch(function () {
					console.log("FAILURE!!")
				})
		},
		getControlPoints() {
			httpServer
				.post(
					"/andon/getControlPoinsByLayoutId",
					{
						id: this.layout_id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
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
					"/andon/getProblemListByArea",
					{
						point_id: id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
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
					"/andon/getAllTimersByPointIdByDate",
					{
						id: id,
						date: {
							date_start: this.date_start,
							date_end: this.date_end,
						},
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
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
		},
		//функция проверки токена.
		checkAuth() {
			httpServer
				.post("/Auth/CheckAuth", {
					interface: 3,
				})
				.then(response => {
					this.role = response.data.role
				})
				.catch(error => {
					if (error.response.status === 401) {
						this.$router.push("/")
					} else if (error.response.status === 403) {
						this.$router.push("/LayoutsList")
					}
					console.log(error)
				})
		},
	},
	computed: {
		dash_board() {
			return this.chartTimeData
		},
		formattedDefects() {
			return this.defect_table_data.map(item => {
				const topDefects = item.defects.slice(0, 3) // Берем до трех первых дефектов
				return {
					...item,
					topDefects,
				}
			})
		},
	},
}
</script>

<style scoped>
.cursor-pointer {
	cursor: pointer;
}
</style>
