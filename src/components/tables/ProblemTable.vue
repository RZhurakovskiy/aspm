<template>
	<div>
		<v-card height="400px">
			<v-simple-table height="400px">
				<thead>
					<tr>
						<th class="text-center">Простой</th>
						<th class="text-center">Дата</th>
						<th class="text-center">Начало</th>
						<th class="text-center">Окончание</th>
						<th class="text-center">Продолжительность</th>
						<th class="text-center">Действия</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(problem, index) of problems_data" :key="index">
						<template
							v-if="
								Math.trunc(
									(new Date(problem.time_end) - new Date(problem.time_start)) /
										60000
								) > 0
							"
						>
							<td>{{ problem.title }}</td>
							<td>{{ problem.time_start.split('T')[0] }}</td>
							<td>{{ new Date(problem.time_start).toLocaleTimeString() }}</td>
							<td>{{ new Date(problem.time_end).toLocaleTimeString() }}</td>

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
							<td>
								<v-img
									src="../../../public/icon-project/pencil-custom-blue.png"
									width="20"
									@click="
										openEdit(
											problem.id_edit,
											problem.andon_problems_id,
											problem.time_start,
											problem.time_end
										)
									"
									class="cursor-pointer"
								></v-img>
							</td>
						</template>
					</tr>
				</tbody>
			</v-simple-table>
		</v-card>
		<v-dialog v-model="dialog_edit" width="800px">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: cardBackground }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					Редактирование:
				</v-card-title>
				<v-card-text class="text-subtitle-2 text-left">
					<v-row dense no-gutters>
						<v-col cols="1"></v-col>
						<v-col cols="2" class="mt-3 ml-1">
							<span>Простой:</span>
						</v-col>
						<v-col cols="4">
							<v-autocomplete
								solo
								dense
								:items="problems"
								item-text="title"
								item-value="id"
								v-model="downtimeId"
							></v-autocomplete>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row justify="space-between" no-gutters>
						<!-- Часы -->
						<v-spacer></v-spacer>
						<v-col cols="2" class="mt-8">
							<span>Дата начала:</span>
						</v-col>
						<v-col class="mr-2" cols="1">
							<span class="ml-6">Ч.</span>
							<v-text-field
								class="mt-1"
								v-model="date_start.hours"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Минуты -->
						<v-col class="mr-2" cols="1">
							<span class="ml-6">М.</span>
							<v-text-field
								class="mt-1"
								v-model="date_start.minutes"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Секунды -->
						<v-col class="mr-2" cols="1">
							<span class="ml-6">С.</span>
							<v-text-field
								class="mt-1"
								v-model="date_start.seconds"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>
						<v-col cols="1"> </v-col>
						<!-- Число -->
						<v-col class="mr-2" cols="1">
							<span class="ml-6">Д.</span>
							<v-text-field
								class="mt-1"
								v-model="date_start.day"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Месяц -->
						<v-col class="mr-2" cols="1">
							<span class="ml-6">М.</span>
							<v-text-field
								class="mt-1"
								v-model="date_start.month"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Год -->
						<v-col class="mr-2" cols="1">
							<span class="ml-6">Г.</span>
							<v-text-field
								class="mt-1"
								v-model="date_start.year"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row justify="space-between" no-gutters>
						<!-- Часы -->
						<v-spacer></v-spacer>
						<v-col cols="2" class="mt-3">
							<span>Дата окончания:</span>
						</v-col>
						<v-col class="mr-2" cols="1">
							<v-text-field
								v-model="date_end.hours"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Минуты -->
						<v-col class="mr-2" cols="1">
							<v-text-field
								v-model="date_end.minutes"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Секунды -->
						<v-col class="mr-2" cols="1">
							<v-text-field
								v-model="date_end.seconds"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>
						<v-col cols="1"> </v-col>
						<!-- Число -->
						<v-col class="mr-2" cols="1">
							<v-text-field
								v-model="date_end.day"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Месяц -->
						<v-col class="mr-2" cols="1">
							<v-text-field
								v-model="date_end.month"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>

						<!-- Год -->
						<v-col class="mr-2" cols="1">
							<v-text-field
								v-model="date_end.year"
								type="number"
								solo
								outlinded
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
				</v-card-text>
				<v-divider></v-divider>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="red" text @click="dialog_edit = false">Отмена</v-btn>
					<v-btn color="blue" text @click="saveEdit()">Сохранить</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import CalendarLine from '@/components/CalendarLine.vue'
import { buttonBackground, cardBackground } from '@/constans/colors.js'
export default {
	props: ['number', 'time_start', 'time_end', 'problems'],
	data() {
		return {
			buttonBackground,
			cardBackground,
			date_start: null,
			date_end: null,

			problems_data: [],
			dialog_edit: false,
			downtimeId: null,
			old_edit_data: {
				save_problem_id: null,
				save_date_start: null,
				save_date_end: null,
			},
			edit_data: {
				date_start: null,
				date_end: null,
			},
			date_start: {
				hours: null,
				minutes: null,
				seconds: null,
				day: null,
				month: null,
				year: null,
			},
			date_end: {
				hours: null,
				minutes: null,
				seconds: null,
				day: null,
				month: null,
				year: null,
			},
		}
	},
	components: {
		CalendarLine,
	},
	watch: {
		time_start() {
			this.getTimersByArea(this.number)
		},
		time_end() {
			this.getTimersByArea(this.number)
		},
	},
	mounted() {
		this.getTimersByArea(this.number)
	},
	methods: {
		getTimersByArea(id) {
			httpServer
				.post(
					'/andon/getTimersByArea',
					{
						area_id: id,
						time_start: this.time_start,
						time_end: this.time_end,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.problems_data = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		openEdit(id_edit, andon_problems_id, date_start, date_end) {
			this.dialog_edit = true
			this.old_edit_data.save_problem_id = id_edit
			this.old_edit_data.save_date_start = date_start
			this.old_edit_data.save_date_end = date_end
			this.problems_data.forEach((problem, index) => {
				if (problem.id_edit == id_edit) {
					let time_start = this.problems_data[index].time_start
					let date_start = new Date(time_start)

					let time_end = this.problems_data[index].time_end
					let date_end = new Date(time_end)

					this.date_start.year = date_start.getFullYear()
					this.date_start.month = date_start.getMonth() + 1
					this.date_start.day = date_start.getDate()
					this.date_start.hours = date_start.getHours()
					this.date_start.minutes = date_start.getMinutes()
					this.date_start.seconds = date_start.getSeconds()

					this.date_end.year = date_end.getFullYear()
					this.date_end.month = date_end.getMonth() + 1
					this.date_end.day = date_end.getDate()
					this.date_end.hours = date_end.getHours()
					this.date_end.minutes = date_end.getMinutes()
					this.date_end.seconds = date_end.getSeconds()
				}
			})
		},

		saveEdit() {
			let time_end =
				this.date_end.year +
				'.' +
				this.date_end.month +
				'.' +
				this.date_end.day +
				' ' +
				this.date_end.hours +
				':' +
				this.date_end.minutes +
				':' +
				this.date_end.seconds
			let time_start =
				this.date_start.year +
				'.' +
				this.date_start.month +
				'.' +
				this.date_start.day +
				' ' +
				this.date_start.hours +
				':' +
				this.date_start.minutes +
				':' +
				this.date_start.seconds
			httpServer
				.post(
					'/andon/edit_timers_problem_graph',
					{
						time_end: time_end,
						time_start: time_start,
						id: this.old_edit_data.save_problem_id,
						id_downtime: this.downtimeId,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.getTimersByArea(this.number)
					this.dialog_edit = false
				})
				.catch(error => {
					console.log(error)
				})
				.finally(() => {
					this.downtimeId = null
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
