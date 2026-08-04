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

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

export default {
	props: ['number', 'time_start', 'time_end'],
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
			// date_start: new Date(new Date() - 60000 * 60 * 24 * 7),
			// date_end: new Date(),
			problems_data: [],
			problems: [],
			show_chart: false,
		}
	},
	watch: {
		time_start() {
			this.getProblemTimersByLayout(this.number)
		},
		time_end() {
			this.getProblemTimersByLayout(this.number)
		},
		number() {
			this.getProblemTimersByLayout(this.number)
		},
	},
	mounted() {
		this.getProblemTimersByLayout(this.number)
	},
	methods: {
		getProblemTimersByLayout(layout_id) {
			this.show_chart = false
			httpServer
				.post('/ControlList/Graphics_current_nrft_scrap', {
					area: layout_id,
					time_start: this.time_start,
					time_end: this.time_end,
				})
				.then(response => {
					this.chartTimeData = response.data
					this.show_chart = true
				})
		},
	},
}
</script>
