<template>
	<div>
		<div class="text-caption mt-2 mx-2">
			<v-row dense class="table-header">
				<v-col>время возникновения</v-col>
				<v-col>общее время простоя</v-col>
				<v-col>статус </v-col>
				<v-col>Действия</v-col>
			</v-row>
			<DataState
				v-if="!downtimesLoaded || !downtimes_data.length"
				:loading="!downtimesLoaded"
				:empty="!downtimes_data.length"
				subject="простоев"
				empty-text="Нет простоев с неопределённым статусом"
			/>
			<v-row dense class="elevation-2" v-for="downtime in downtimes_data" :key="downtime.id">
				<v-col
					>{{ new Date(downtime.time_start).toLocaleTimeString() }}
					{{ new Date(downtime.time_start).toLocaleDateString() }}</v-col
				>
				<v-col
					>{{
						Math.round(
							(new Date(downtime.time_end).getTime() -
								new Date(downtime.time_start).getTime()) /
								60000
						)
					}}
					мин.</v-col
				>
				<v-col>неопределен </v-col>
				<v-col>
					<v-btn
						color="#2D2D2D"
						class="white--text"
						@click="chooseDialog(downtime)"
						small
						>Редактировать</v-btn
					>
				</v-col>
			</v-row>
		</div>

		<div>
			<v-row dense class="table-header text-caption">
				<v-col>время возникновения</v-col>
				<v-col>Время окончания</v-col>
				<v-col>общее время простоя </v-col>
				<v-col>статус</v-col>
				<v-col>Причина 1</v-col>
				<v-col>Причина 2</v-col>
				<v-col>Причина 3</v-col>
			</v-row>
			<v-row class="ma-0 pa-0" dense no-gutters>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
			</v-row>
			<v-row class="ma-0 pa-0" dense no-gutters>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field outlined dense></v-text-field>
				</v-col>
				<v-col class="ma-0 pa-0" no-gutters>
					<v-text-field
						class="ma-0 pa-0"
						outlined
						dense
						hide-details="true"
					></v-text-field>
				</v-col>
				<v-col class="my-0" no-gutters>
					<v-text-field outlined dense hide-details="true"></v-text-field>
				</v-col>
				<v-col class="my-0" no-gutters>
					<v-text-field outlined dense hide-details="true"></v-text-field>
				</v-col>
				<v-col class="my-0" no-gutters>
					<v-text-field outlined dense hide-details="true"></v-text-field>
				</v-col>
				<v-col class="my-0" no-gutters>
					<v-text-field outlined dense hide-details="true"></v-text-field>
				</v-col>
				<v-col class="my-0" no-gutters>
					<v-text-field outlined dense hide-details="true"></v-text-field>
				</v-col>
			</v-row>
		</div>

		<v-dialog v-if="dialog" v-model="dialog" width="90%">
			<v-card>
				<v-card-title class="text-h5 table-header">
					Данные о простое
				</v-card-title>

				<v-card-text class="text-caption">
					<v-row>
						<v-col>Общее время простоя</v-col>
						<v-col>{{ downtime_dialog_data.all_time }}</v-col>
						<v-col>Осталось распределить времени</v-col>
						<v-col>{{ downtime_dialog_data.all_time - finaly_time }}</v-col>
					</v-row>
					<v-row dense class="table-header text-caption">
						<v-col>время возникновения</v-col>
						<v-col>Время окончания</v-col>
						<v-col>общее время простоя </v-col>
						<!-- <v-col>статус</v-col> -->
						<v-col>Причина 1</v-col>
						<v-col>Причина 2</v-col>
						<v-col>Причина 3</v-col>
					</v-row>

					<v-row dense no-gutters>
						<v-col>
							<v-row dense no-gutters>
								<v-col>
									<v-text-field
										class="text-caption"
										v-model="downtime_dialog_data.downtime_data[0].time_start"
										outlined
										dense
									></v-text-field>
								</v-col>
								<v-col>
									<v-text-field
										class="text-caption"
										v-model="downtime_dialog_data.downtime_data[0].date_start"
										outlined
										dense
									>
									</v-text-field>
								</v-col>
							</v-row>
						</v-col>
						<v-col>
							<v-row dense no-gutters>
								<v-col>
									<v-text-field
										v-model="downtime_dialog_data.downtime_data[0].time_end"
										class="text-caption"
										outlined
										dense
									></v-text-field>
								</v-col>
								<v-col>
									<v-text-field
										v-model="downtime_dialog_data.downtime_data[0].date_end"
										class="text-caption"
										outlined
										dense
									>
									</v-text-field>
								</v-col>
							</v-row>
						</v-col>
						<v-col>
							<v-row dense no-gutters>
								<v-col>
									<v-text-field
										class="text-caption"
										v-model="downtime_dialog_data.downtime_data[0].all_time"
										outlined
										dense
									></v-text-field>
								</v-col>
							</v-row>
						</v-col>
						<!-- <v-col>
              <v-row dense no-gutters>
                <v-col>
                  <v-text-field
                    class="text-caption"
                    v-model="downtime_dialog_data.downtime_data[0].all_time"
                    outlined
                    dense
                  ></v-text-field>
                </v-col>
              </v-row>
            </v-col> -->
						<v-col>
							<v-row dense no-gutters>
								<v-col>
									<v-autocomplete
										class="text-caption"
										dense
										outlined
										hide-details="true"
									></v-autocomplete>
								</v-col>
							</v-row>
						</v-col>
						<v-col>
							<v-row dense no-gutters>
								<v-col>
									<v-autocomplete
										class="text-caption"
										dense
										outlined
										hide-details="true"
									></v-autocomplete>
								</v-col>
							</v-row>
						</v-col>
						<v-col>
							<v-row dense no-gutters>
								<v-col>
									<v-autocomplete
										class="text-caption"
										dense
										outlined
										hide-details="true"
									></v-autocomplete>
								</v-col>
							</v-row>
						</v-col>
					</v-row>

					<v-row dense>
						<v-col class="text-right">
							<AddButton
								label="Добавить информацию о простое"
								@click="addNewDowntimeData()"
							/>
						</v-col>
					</v-row>
				</v-card-text>

				<v-divider></v-divider>

				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="primary" text @click="dialog = false"> I accept </v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import AddButton from '@/components/general-ui/AddButton.vue'
import DataState from '@/components/general-ui/DataState.vue'

export default {
	name: 'DownTimesAuto',
	components: {
		AddButton,
		DataState,
	},

	data() {
		return {
			downtimes_data: [],
			downtimesLoaded: false,
			dialog: false,
			downtime_dialog_data: [],
		}
	},
	mounted() {
		this.getDataDowntimes()
	},
	methods: {
		getDataDowntimes() {
			httpServer
				.post(
					'/andon/getDataDowntimes',
					{
						area_id: this.$route.params.id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.downtimes_data = response.data
				})
				.finally(() => {
					this.downtimesLoaded = true
				})
		},
		chooseDialog(downTime) {
			let all_time = Math.round(
				(new Date(downTime.time_end).getTime() -
					new Date(downTime.time_start).getTime()) /
					60000
			)
			let downtime_data = [
				{
					date_start: new Date(downTime.time_start).toLocaleDateString(),
					time_start: new Date(downTime.time_start).toLocaleTimeString(),
					date_end: new Date(downTime.time_end).toLocaleDateString(),
					time_end: new Date(downTime.time_end).toLocaleTimeString(),
					all_time: Math.round(
						(new Date(downTime.time_end).getTime() -
							new Date(downTime.time_start).getTime()) /
							60000
					),
				},
			]

			this.downtime_dialog_data = {
				date_start: new Date(downTime.time_start).getTime(),
				date_end: new Date(downTime.time_end).getTime(),
				all_time: all_time,
				downtime_data: downtime_data,
			}
			this.dialog = true
		},
		addNewDowntimeData(downtime, date_start, date_end) {
			// #############################
			// Передаем данные начала и конца простоя, а так же текущий массив распределения времени
			// Перебираем текущий массив, определяем пустые места и в них добавляем объекты для внесения данных
			this.downtime_dialog_data.downtime_data.push({})
		},
	},
	computed: {
		finaly_time() {
			let counter = 0
			this.downtime_dialog_data.downtime_data.forEach(downtime => {
				counter += Math.round(
					(new Date(
						downtime.date_end.split('.')[2],
						downtime.date_end.split('.')[1],
						downtime.date_end.split('.')[0],
						downtime.time_end.split(':')[0],
						downtime.time_end.split(':')[1],
						downtime.time_end.split(':')[2]
					).getTime() -
						new Date(
							downtime.date_start.split('.')[2],
							downtime.date_start.split('.')[1],
							downtime.date_start.split('.')[0],
							downtime.time_start.split(':')[0],
							downtime.time_start.split(':')[1],
							downtime.time_start.split(':')[2]
						).getTime()) /
						60000
				)
			})
			return counter
		},
	},
}
</script>

<style type="text/css">
.table-header {
	background-color: #2d2d2d;
	color: white;
}
</style>
