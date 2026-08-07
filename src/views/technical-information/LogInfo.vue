<template>
	<div class="log-info">
		<PageHeader title="Таблица логов" class="mt-2 mb-2" />

		<v-row align="center">
			<v-col cols="2">
				<CalendarLine ref="calendarIn" v-model="dateIn" label="Дата начала" />
			</v-col>
			<v-col cols="2">
				<CalendarLine
					ref="calendarOut"
					v-model="dateOut"
					label="Дата окончания"
				/>
			</v-col>
			<v-col cols="2">
				<v-autocomplete
					:items="userActions"
					item-value="action"
					item-text="action"
					v-model="userAction"
					solo
					dense
					clearable
					label="Пользовательское действие"
				></v-autocomplete>
			</v-col>
			<v-col cols="2">
				<v-autocomplete
					:items="productions"
					item-value="id"
					item-text="title"
					v-model="productionsValue"
					solo
					dense
					clearable
					label="Производство"
				></v-autocomplete>
			</v-col>
			<v-col cols="2">
				<v-autocomplete
					:items="areas"
					item-value="id"
					item-text="title"
					v-model="areaValue"
					solo
					dense
					clearable
					label="Участок"
				></v-autocomplete>
			</v-col>
			<v-col cols="1" class="text-right mb-5">
				<v-btn @click="resetFilters" color="#2d2d2d" dark small depressed>
					Сбросить фильтры
				</v-btn>
			</v-col>
		</v-row>

		<v-progress-linear
			v-if="loading"
			indeterminate
			color="#2d2d2d"
		></v-progress-linear>

		<v-simple-table v-if="!loading" class="log-table elevation-1">
			<thead>
				<tr>
					<th v-for="header in headers" :key="header.text">
						{{ header.text }}
					</th>
				</tr>
			</thead>
			<tbody class="text-left">
				<tr v-if="logs.length === 0">
					<td :colspan="headers.length" class="text-center">
						Нет данных для отображения
					</td>
				</tr>
				<tr v-for="(item, index) in logs" :key="item.date + index">
					<td>{{ formatDateTime(item.date) }}</td>
					<td>{{ formatDateTime(item.data_end) }}</td>
					<td>{{ item.type }}</td>
					<td>{{ item.comment }}</td>
					<td>{{ item.downTime }}</td>
					<td>{{ item.area_title }}</td>
					<td>{{ item.layout_title }}</td>
				</tr>
			</tbody>
		</v-simple-table>

		<div v-if="!loading && logs.length > 0" class="text-center pt-4">
			<v-pagination
				v-model="currentPage"
				:length="totalPages"
				:total-visible="7"
				color="#2d2d2d"
			></v-pagination>
		</div>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import CalendarLine from '@/components/CalendarLine.vue'
import PageHeader from '@/components/general-ui/PageHeader.vue'

export default {
	name: 'LogInfo',
	components: {
		CalendarLine,
		PageHeader,
	},
	data() {
		return {
			logs: [],
			headers: [
				{ text: 'Дата начала' },
				{ text: 'Дата окончания' },
				{ text: 'Действие' },
				{ text: 'Статус' },
				{ text: 'Простой' },
				{ text: 'Участок' },
				{ text: 'Производство' },
			],
			currentPage: 1,
			itemsPerPage: 50,
			totalPages: 1,

			dateIn: null,
			dateOut: null,
			userAction: null,
			productionsValue: null,
			areaValue: null,
			areas: [],
			productions: [],

			userActions: [
				{ action: 'Простой' },
				{ action: 'нажатие Брака' },
				{ action: 'нажатие НП' },
			],

			loading: false,
		}
	},
	watch: {
		currentPage(newPage) {
			this.fetchLogs(newPage)
		},
		dateIn() {
			this.fetchLogs()
		},
		dateOut() {
			this.fetchLogs()
		},
		productionsValue() {
			this.areaValue = null
			this.fetchLogs()
		},
		areaValue() {
			this.fetchLogs()
		},
		userAction() {
			this.fetchLogs()
		},
	},
	mounted() {
		this.fetchLogs()
	},
	methods: {
		async fetchLogs(page = 1) {
			this.loading = true
			try {
				const response = await httpServer.post(
					'/andon_monitoring/logs_scrap_nrft',
					{
						date: this.dateIn,
						data_end: this.dateOut,
						layout_id: this.productionsValue,
						area_id: this.areaValue,
						type: this.userAction,
						page: page,
						limit: this.itemsPerPage,
					}
				)

				this.logs = response.data.data.map(item => {
					if (item.type == 'Простой') {
						const start = new Date(item.date)
						const end = item.data_end ? new Date(item.data_end) : new Date()
						const diffMs = end - start
						const minutes = Math.floor(diffMs / 60000)
						const seconds = Math.floor((diffMs % 60000) / 1000)

						return {
							...item,
							downTime: `${minutes} мин ${seconds} сек`,
						}
					} else {
						return {
							...item,
							downTime: null,
						}
					}
				})

				this.totalPages = response.data.pagination?.totalPages || 1
				this.areas = response.data.filters.area_ids
				this.productions = response.data.filters.layout_ids
			} catch (error) {
				console.error('Ошибка загрузки логов:', error)
				this.logs = []
			} finally {
				this.loading = false
			}
		},

		resetFilters() {
			this.dateIn = null
			this.dateOut = null
			this.userAction = null
			this.productionsValue = null
			this.areaValue = null
			this.currentPage = 1

			if (this.$refs.calendarIn && this.$refs.calendarIn.resetDate) {
				this.$refs.calendarIn.resetDate()
			}
			if (this.$refs.calendarOut && this.$refs.calendarOut.resetDate) {
				this.$refs.calendarOut.resetDate()
			}

			this.fetchLogs()
		},

		formatDateTime(dateStr) {
			if (!dateStr) return ''
			const date = new Date(dateStr)
			return date.toLocaleString()
		},
	},
}
</script>

<style scoped>
.log-info {
	background-color: #f9f9f9;
	padding: 16px;
	border-radius: 8px;
}

.log-table tbody tr:nth-child(even) {
	background-color: #f9f9f9;
}

.log-table tbody tr:nth-child(odd) {
	background-color: #ffffff;
}

.log-table tbody td {
	vertical-align: middle;
}
</style>
