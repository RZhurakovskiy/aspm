<template>
	<!-- Компонент карточек с информацией по простоям -->
	<div class="text-subtitle-2">
		<div class="mt-5 mb-5">
			<v-card class="elevation-2 mt-2 pa-2">
				<v-sheet
					rounded="lg"
					class="text-subtitle-2 text-left pl-3 pt-1 pb-1 mb-5"
					color="#718896"
					dark
					>Информация по простоям</v-sheet
				>

				<!-- Фитрация информации по простоям -->
				<div class="d-flex justify-space-between align-center">
					<div class="text-left d-flex">
						<span class="font-weight-bold mt-2 mr-2">Выбор участка:</span>
						<v-autocomplete
							outlined
							dense
							filled
							:items="controlPoints"
							item-text="area_title"
							item-value="id"
							v-model="area_id"
							label="Участок"
						></v-autocomplete>
						<v-btn
							class="ml-4 mt-1 white--text"
							:style="{ backgroundColor: buttonCanselBackground }"
							@click="reserFilter"
							>сбросить</v-btn
						>
					</div>
					<div>
						<v-btn class="ml-4 mt-1" text @click="openDialog">
							<span class="mr-4" style="color: #8a8a8a">Добавить простой</span>
							<v-img
								src="../../../public/icon-project/add-downtime-icon.svg"
								width="35"
							></v-img>
						</v-btn>
					</div>
				</div>

				<v-card height="185px" v-if="downtime_list.length === 0">
					<h5
						class="d-flex align-center justify-center red--text"
						style="height: 100%"
					>
						Выберите простой из списка
					</h5>
				</v-card>
				<!-- --------------------------------------------------------- -->
				<!-- Карточки простоев -->
				<v-row v-else>
					<v-col cols="6" v-for="downtime in downtime_list" :key="downtime.id">
						<v-card class="pa-5">
							<v-card-title
								class="d-flex justify-space-between mb-5"
								:style="{ backgroundColor: accentBackgroundColor }"
							>
								<span class="text-subtitle-2 font-weight-bold white--text"
									>Простой: {{ downtime.title }}</span
								>
								<div>
									<v-btn text small>
										<v-img
											src="../../../public/icon-project/delete-custom-white.png"
											class="cursor-pointer"
											@click="deleteDowntime(downtime.id)"
										></v-img>
									</v-btn>
								</div>
							</v-card-title>
							<v-card-text>
								<div class="d-flex flex-wrap justify-space-between">
									<div class="d-flex flex-column align-center mr-4">
										<v-sheet
											class="text-subtitle-2 font-weight-bold pt-2 pb-2 mb-5"
											rounded="lg"
											width="150"
											:style="{ backgroundColor: accentBackgroundColor1 }"
										>
											Количество
										</v-sheet>
										<span class="mt-1 text-subtitle-1 font-weight-bold">
											{{ downtime.num }} шт.
										</span>
									</div>

									<div class="d-flex flex-column align-center mr-4">
										<v-sheet
											class="text-subtitle-2 font-weight-bold pt-2 pb-2 mb-5"
											rounded="lg"
											width="150"
											:style="{ backgroundColor: accentBackgroundColor1 }"
										>
											Общее время
										</v-sheet>
										<div class="mt-1 text-subtitle-1 font-weight-bold">
											{{ downtime.all_time }} мин.
										</div>
									</div>

									<div class="d-flex flex-column align-center">
										<v-sheet
											class="text-subtitle-2 font-weight-bold pt-2 pb-2 mb-5"
											rounded="lg"
											width="150"
											:style="{ backgroundColor: accentBackgroundColor1 }"
										>
											Среднее время
										</v-sheet>
										<div
											class="mt-1"
											v-if="downtime.all_time != 0 || downtime.qnt != 0"
										>
											<div class="mt-1 text-subtitle-1 font-weight-bold">
												{{ Math.trunc(downtime.sr_time * 100) / 100 }} мин.
											</div>
										</div>
									</div>
								</div>
							</v-card-text>
						</v-card>
					</v-col>
				</v-row>
				<!-- --------------------------------------------------------- -->
			</v-card>

			<!-- Диалоговое окно выбора простоев -->
			<v-dialog v-model="actionDialog" max-width="500">
				<v-card>
					<v-card-title
						:style="{ backgroundColor: accentBackgroundColor }"
						class="text-subtitle-2 text-left white--text mb-10"
					>
						Выберите простой:
					</v-card-title>

					<v-card-text>
						<v-autocomplete
							:items="problems_area"
							item-text="title"
							item-value="title"
							v-model="title_actions"
							label="Простои"
							outlinded
							solo
							dense
						></v-autocomplete>
					</v-card-text>
					<v-card-actions>
						<v-spacer></v-spacer>
						<v-btn color="red" text @click="actionDialog = false">Отмена</v-btn>
						<v-btn color="blue" text @click="saveDowntime()">Сохранить</v-btn>
					</v-card-actions>
				</v-card>
			</v-dialog>
		</div>

		<!-- Компонент сообщения ооб успешном действии или ошибке -->
		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:successSnackbar="successSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>

<script>
// Импорт httpServer
import { httpServer } from '@/api/httpClient'

// Импорт переменных отвечающих за цвет кнопок и фона. Используется в button и в v-card-title в диалоговых окнах
import MessageSnackbar from '@/components/message/MessageSnackbar.vue'
import {
	accentBackground,
	accentBackgroundColor1,
	buttonCanselBackground,
	redCardBackground,
} from '@/constans/colors.js'

export default {
	// Прием пропсов из родительского компонента
	props: [
		'number',
		'time_start',
		'time_end',
		'controlPoints',
		'accentBackgroundColor',
	],

	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor1,
			redCardBackground,
			messageSnackbar: '',
			successSnackbar: false,
			errorSnackbar: false,
			actionDialog: false,
			options_list: [],
			problems_area: [],
			title_actions: '',
			downtime_list: [],
			areas_list: [],
			area_id: null,
			options: {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: 'numeric',
			},
			andon_qnt_timers: {
				qnt_model: 0,
				qnt_version: 0,
				time_model: 0,
				time_version: 0,
			},
			all_timers_history: {
				num: 0,
				all_time: 0,
				sr_time: 0,
			},

			date_start: new Date(new Date() - 60000 * 60 * 24 * 7),
			date_end: new Date(),
		}
	},
	watch: {
		time_start() {
			this.getAndonQntTimers(this.number)
			// this.getAllTimersHistory()
			this.getPanelTimers()
		},
		time_end() {
			this.getAndonQntTimers(this.number)
			// this.getAllTimersHistory()
			this.getPanelTimers()
		},
		number() {
			this.getPanelTimers()
			this.problemListByArea()
			this.area_id = null
		},
		area_id() {
			// this.getOperationDoubleArea()
			this.getPanelTimers()
		},
	},
	mounted() {
		this.problemListByArea(this.number)
		this.getPanelTimers()
		this.getControlPoints()
	},
	methods: {
		reserFilter() {
			this.area_id = null
		},
		getControlPoints() {
			httpServer
				.post(
					'/andon/getAreaLayouts',
					{
						layout_id: this.number,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.areas_list = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		getOperationDoubleArea() {
			httpServer
				.post(
					'/andon/operation_double_area ',
					{
						area_id: this.area_id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.problems_area = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		getPanelTimers() {
			httpServer
				.post(
					'/andon/get_panel_timers',
					{
						area_id_filter: this.area_id,
						layouts_id: this.number,
						time_start: this.time_start,
						time_end: this.time_end,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.downtime_list = response.data.out_res
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		saveDowntime() {
			httpServer
				.post(
					'/andon/add_panel_timers',
					{
						layouts_id: this.number,
						title: this.title_actions,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.messageSnackbar = 'Успешно сохранено'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
					this.getPanelTimers()
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка сохранения'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})

			this.actionDialog = false
			this.title_actions = ''
		},
		deleteDowntime(id) {
			httpServer
				.post(
					'/andon/del_panel_timers',
					{
						id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.messageSnackbar = 'Успешно удалено'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
					this.getPanelTimers()
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка удаления'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		problemListByArea() {
			httpServer
				.post(
					'/andon/operation_double_layouts',
					{
						layout_id: this.number,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.problems_area = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		openDialog() {
			this.actionDialog = true
		},
		getAndonQntTimers() {
			httpServer
				.post('/andon/getAndonQnt_timers', {
					area_id: '',
					time_start: this.time_start,
					time_end: this.time_end,
				})
				.then(({ data }) => {
					const { qnt_model, qnt_version, time_model, time_version } = data

					this.andon_qnt_timers.qnt_model = qnt_model
					this.andon_qnt_timers.qnt_version = qnt_version
					this.andon_qnt_timers.time_model = time_model
					this.andon_qnt_timers.time_version = time_version
				})
		},
	},
	components: {
		MessageSnackbar,
	},
}
</script>

<style scoped>
.cursor-pointer {
	cursor: pointer;
}
</style>
