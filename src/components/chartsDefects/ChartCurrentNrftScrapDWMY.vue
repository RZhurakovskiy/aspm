<template>
	<v-card height="300px">
		<Bar
			v-if="show_chart"
			:options="chartOptions"
			:data="chartTimeData"
			:width="100"
		/>
	</v-card>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import {
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Legend,
	LinearScale,
	Title,
	Tooltip,
} from 'chart.js'
import { Bar } from 'vue-chartjs'
// import { layouts } from "chart.js";

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

export default {
	props: ['number', 'areaID', 'defectID'],
	components: {
		Bar,
	},
	data() {
		return {
			options: {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
			},
			chartTimeData: {},
			chartOptions: {
				responsive: true,
				maintainAspectRatio: false,
				scales: {
					x: {
						stacked: true,
					},
					y: {
						stacked: true,
					},
				},
			},
			options: {
				maintainAspectRatio: true,
				aspectRatio: 2,
			},
			chartOptions: {
				responsive: true,
				maintainAspectRatio: false,

				scales: {
					x: {
						stacked: true,
					},
					y: {
						stacked: true,
					},
				},
				plugins: {
					datalabels: {
						anchor: 'end',
						align: 'top',

						font: {
							weight: 'bold',
							size: 11,
						},
					},
				},
			},
			date_start: new Date(new Date() - 60000 * 60 * 24 * 7),
			date_end: new Date(),
			problems_data: [],
			problems: [],
			show_chart: false,
		}
	},
	watch: {
		number() {
			this.getCurrentNrftScrapDWMY(this.number)
		},
		areaID() {
			this.getCurrentNrftScrapDWMY(this.number)
		},
		defectID() {
			this.getCurrentNrftScrapDWMY(this.number)
		},
	},
	mounted() {
		this.getCurrentNrftScrapDWMY(this.number)
	},
	methods: {
		getCurrentNrftScrapDWMY(type_value) {
			this.show_chart = false
			httpServer
				.post('/ControlList/Graphics_current_nrft_scrap_DWMY', {
					DWMY: type_value,
					area: this.areaID,
					defect: this.defectID,
				})
				.then(response => {
					this.chartTimeData = response.data
					this.show_chart = true
				})
		},
	},
}
</script>
