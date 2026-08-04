<template>
	<div>
		<Bar
			v-if="show_chart"
			:options="chartOptions"
			:data="chartTimeData"
			:height="200"
		/>
	</div>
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
	name: 'QntChart',
	props: ['number'],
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
			chartTimeData: {
				labels: ['Общее время простоя'],
				datasets: [{ data: [] }],
			},
			chartTimeQnt: {
				labels: [],
				datasets: [{ data: [] }],
			},
			chartOptions: {
				responsive: true,
			},
			date_start: new Date(new Date() - 60000 * 60 * 24 * 7),
			date_end: new Date(),
			problems_data: [],
			problems: [],
			show_chart: false,
		}
	},
	mounted() {
		this.problemListByArea(this.number)
	},
	methods: {
		problemListByArea(id) {
			httpServer
				.post(
					'/andon/getProblemListByArea',
					{ point_id: id },
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.problems = res.data
					this.problems_data = []
					this.counter = this.problems.length
					this.problems.forEach((problem, index) => {
						this.getAllTimersByPointIdByDate(problem.id, problem.title, index)
					})
				})
				.catch(error => {
					console.log(error)
				})
		},
		getAllTimersByPointIdByDate(id, title, index) {
			httpServer
				.post(
					'/andon/getAllTimersByPointIdByDate',
					{
						id: id,
						date: { date_start: this.date_start, date_end: this.date_end },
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
					if (index === this.problems.length - 1) {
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
									(new Date(timer.time_end) - new Date(timer.time_start)) /
									60000
								summ += time
							})
							this.chartTimeData.datasets[0].data.push(summ)
							this.chartTimeQnt.datasets[0].data.push(element.timers.length)
						})
						this.show_chart = true
					}
				})
				.catch(error => {
					console.log(error)
				})
		},
	},
}
</script>
