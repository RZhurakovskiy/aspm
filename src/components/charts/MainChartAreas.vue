<template>
	<div>
		<v-row dense>
			<v-col>
				<v-card height="400px">
					<Bar
						v-if="show_chart"
						:options="chartOptions"
						:data="chartTimeData"
						:width="100"
					/>
				</v-card>
			</v-col>
			<v-col cols="3">
				<CustomSwitch
					:labelsTest="old_labels"
					:switchStates="switchStates"
					@update:selectedLabels="updateSelectedLabels"
				/>
			</v-col>
		</v-row>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import ChartDataLabels from 'chartjs-plugin-datalabels'
import { Bar } from 'vue-chartjs'

import CustomSwitch from '@/components/switch/CustomSwitch.vue'
import {
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Legend,
	LinearScale,
	Title,
	Tooltip,
} from 'chart.js'
ChartJS.register(
	Title,
	Tooltip,
	Legend,
	BarElement,
	CategoryScale,
	LinearScale,
	ChartDataLabels
)

export default {
	props: ['number', 'time_start', 'time_end'],
	components: {
		Bar,
		CustomSwitch,
	},
	data() {
		return {
			array_qnt: [],
			options: {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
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
						formatter: (value, ctx) => {
							const stackedValues = ctx.chart.data.datasets.map(ds => {
								const dataValue = ds.data[ctx.dataIndex]
								return !isNaN(dataValue) && dataValue != null ? dataValue : 0
							})

							const dsIdxLastVisibleNonZeroValue = stackedValues.reduce(
								(prev, curr, i) =>
									curr !== 0 && !ctx.chart.getDatasetMeta(i).hidden
										? Math.max(prev, i)
										: prev,
								0
							)

							if (
								!!value &&
								ctx.datasetIndex === dsIdxLastVisibleNonZeroValue
							) {
								return stackedValues
									.filter((ds, i) => !ctx.chart.getDatasetMeta(i).hidden)
									.reduce((sum, v) => sum + v, 0)
							} else {
								return ''
							}
						},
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
			old_labels: [],
			switchStates: [],
			selectedLabels: [],
			show_chart: false,
		}
	},
	watch: {
		time_start() {
			this.getTimersByLayout(this.number)
		},
		time_end() {
			this.getTimersByLayout(this.number)
		},

		number() {
			this.getTimersByLayout(this.number)
		},
	},
	mounted() {
		this.getTimersByLayout(this.number)
	},
	methods: {
		updateSelectedLabels(newSelectedLabels) {
			this.selectedLabels = newSelectedLabels
			httpServer
				.post('/andon/getTimersByLayout', {
					layout_id: this.number,
					time_start: this.time_start,
					time_end: this.time_end,
					filter: this.selectedLabels,
				})
				.then(response => {
					this.chartTimeData = response.data
					this.labels = response.data.labels
					this.old_labels = response.data.old_labels
				})
		},
		getTimersByLayout(layout_id) {
			this.show_chart = false
			httpServer
				.post('/andon/getTimersByLayout', {
					layout_id: layout_id,
					time_start: this.time_start,
					time_end: this.time_end,
					filter: this.selectedLabels,
				})
				.then(response => {
					this.chartTimeData = response.data
					this.labels = response.data.labels
					this.old_labels = response.data.old_labels
					this.switchStates = this.old_labels.map(() => true)
					this.show_chart = true
				})
		},
	},
}
</script>
