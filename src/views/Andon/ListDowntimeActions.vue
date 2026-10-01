<template>
	<div class="text-subtitle-2">
		<div class="pa-3 mt-6">
			<PageHeader title="Отчет перечня действий по простоям" />
			<v-row dense class="d-flex">
				<v-col v-for="(layout, index) of layouts_list" :key="index" cols="2">
					<v-card
						class="text-uppercase font-weight-bold py-4 fill-height d-flex align-center justify-center text-center"
						color="#D1D1D1"
						@click="routeLayout(layout.id)"
					>
						{{ layout.title }}
					</v-card>
				</v-col>
			</v-row>
			<v-card class="elevation-2 mt-2 pt-4 pb-4">
				<v-row dense>
					<v-spacer></v-spacer>
					<v-col cols="5" xl="4" lg="5" class="d-flex">
						<label class="mt-2 mr-2">Выберите период дат с:</label>
						<CalendarLine v-model="date_start"></CalendarLine>
					</v-col>

					<v-col cols="5" xl="4" lg="5" class="d-flex">
						<label class="mt-2 mr-2">По:</label>
						<CalendarLine v-model="date_end"></CalendarLine>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
				<v-row dense>
					<v-col class="text-center">(по умолчанию - последняя неделя)</v-col>
				</v-row>
			</v-card>

			<v-row dense class="ma-2 pt-3 pb-3">
				<v-divider></v-divider>
			</v-row>

			<v-row v-if="layout_id == 0">
				<v-col>
					<h4 class="red--text">Выберите участок</h4>
				</v-col>
			</v-row>

			<div class="ma-2" v-if="layout_id != 0">
				<v-row>
					<v-col cols="2">
						<v-autocomplete
							label="Контрольная точка"
							outlinded
							solo
							dense
							:items="control_points"
							item-text="area_title"
							item-value="id"
							v-model="point_id"
						></v-autocomplete>
					</v-col>
					<v-col cols="2">
						<v-autocomplete
							label="Список проблем"
							outlinded
							solo
							dense
							:items="problem_list"
							item-text="title"
							item-value="id"
							v-model="problem_id"
						></v-autocomplete>
					</v-col>
					<v-col cols="1">
						<v-btn
							class="mt-2 white--text"
							small
							@click="resetFilter()"
							:style="{ backgroundColor: accentBackground }"
							>сбросить</v-btn
						>
					</v-col>
				</v-row>
				<v-data-table
					:headers="headers"
					:items="history_array"
					hide-default-footer
					class="elevation-1"
					:items-per-page="history_array.length"
				>
					<template v-slot:no-data>
						<EmptyState message="Данные отсутствуют" />
					</template>
				</v-data-table>
				<v-row>
					<v-spacer></v-spacer>
					<v-col cols="4">
						<v-pagination
							v-if="history_array.length > 0"
							color="#00BCD9"
							v-model="page"
							:length="qnt_pages"
							@input="changePage"
							class="mt-5 mb-10"
						></v-pagination>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
			</div>
		</div>
	</div>
</template>

<script>
import CalendarLine from '@/components/CalendarLine.vue'
import PageHeader from '@/components/general-ui/PageHeader.vue'
import EmptyState from '@/components/general-ui/EmptyState.vue'

import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

import { httpServer } from '@/api/httpClient'
// импорт функции проверки аторизации

export default {
	components: {
		CalendarLine,
		PageHeader,
		EmptyState,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			page: 1,
			qnt_pages: null,
			qnt_in_page: 30,
			layouts_list: [],
			control_points: [],
			date_start: '',
			date_end: '',
			layout_id: '',
			point_id: '',
			problem_id: '',

			headers: [
				{
					text: 'Название простоя',
					value: 'title',
				},
				{
					text: 'Диапазон времени простоя',
					value: 'range',
				},
				{
					text: 'Количество времени простоя, минут',
					value: 'time_problem',
				},
				{
					text: 'История действий',
					value: 'history',
				},
			],
			history_array: [],
			problem_list: [],
			interfaceNumber: 3,
		}
	},
	mounted() {
		this.getLayoutList()
	},
	watch: {
		layout_id() {
			this.problemListByArea()
			this.allHistoryGetAreas()
			this.problem_id = ''
		},
		date_start() {
			this.allHistoryGetArea()
		},
		date_end() {
			this.allHistoryGetArea()
		},
		point_id() {
			this.allHistoryGetAreas()
		},
		problem_id() {
			this.allHistoryGetArea()
		},
	},
	methods: {
		routeLayout(layout_id) {
			this.layout_id = layout_id
			this.point_id = ''
		},
		problemListByArea() {
			httpServer
				.post(
					'/andon/getControlPoinsList',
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
					this.control_points = res.data[0].areas[0]
				})
				.catch(error => {
					console.log(error)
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
					this.layouts_list = response.data
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		allHistoryGetArea() {
			httpServer
				.post(
					'/andon/all_history_get_area',
					{
						page: this.page,
						page_qnt: this.qnt_in_page,
						layouts: this.layout_id,
						area: this.point_id,
						time_start: this.date_start,
						time_end: this.date_end,
						problem: this.problem_id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.history_array = response.data.ress
					this.qnt_pages = response.data.pages
					if (this.history_array.length === 0) {
						this.qnt_pages = 0
					}
					this.history_array.forEach(el => {
						el.range =
							new Date(el.time_start).toLocaleDateString() +
							', ' +
							new Date(el.time_start).toLocaleTimeString() +
							' - ' +
							new Date(el.time_end).toLocaleDateString() +
							', ' +
							new Date(el.time_end).toLocaleTimeString()
						el.time_problem = el.time_problem + ' мин.'
					})
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		allHistoryGetAreas() {
			httpServer
				.post(
					'/andon/all_history_get_area',
					{
						page: this.page,
						page_qnt: this.qnt_in_page,
						layouts: this.layout_id,
						area: this.point_id,
						time_start: this.date_start,
						time_end: this.date_end,
						problem: '',
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.history_array = response.data.ress
					this.qnt_pages = response.data.pages
					this.history_array.forEach(el => {
						el.range =
							new Date(el.time_start).toLocaleDateString() +
							', ' +
							new Date(el.time_start).toLocaleTimeString() +
							' - ' +
							new Date(el.time_end).toLocaleDateString() +
							', ' +
							new Date(el.time_end).toLocaleTimeString()
						el.time_problem = el.time_problem + ' мин.'
					})
					this.problem_list = response.data.problem_arra
					// this.problem_list = response.data.problem_arra;

					// this.problem_list = this.problem_list.map(obj => {
					//    const key = Object.keys(obj)[0];
					//    return {
					//       id: Number(key),
					//       title: obj[key]
					//    };
					// })
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		changePage() {
			this.allHistoryGetArea()
		},
		resetFilter() {
			this.point_id = ''
			this.problem_id = ''
			this.page = 1
		},
	},
}
</script>
