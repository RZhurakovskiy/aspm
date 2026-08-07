<template>
	<div class="text-subtitle-2">
		<PageHeader title="Технические данные" class="mt-2 mb-4" />

		<v-row>
			<v-col cols="12" md="6" lg="4">
				<v-card elevation="2">
					<v-card-title class="white--text">Информация о проекте</v-card-title>
					<v-divider></v-divider>
					<v-list dense>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Название:</v-list-item-content
							>
							<v-list-item-content>{{ projectName }}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Версия:</v-list-item-content
							>
							<v-list-item-content>{{ projectVersion }}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Описание:</v-list-item-content
							>
							<v-list-item-content>{{
								projectDescription
							}}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Время работы:</v-list-item-content
							>
							<v-list-item-content>{{ formattedUptime }}</v-list-item-content>
						</v-list-item>
					</v-list>
				</v-card>
			</v-col>

			<v-col cols="12" md="6" lg="4">
				<v-card elevation="2">
					<v-card-title class="white--text">База данных</v-card-title>
					<v-divider></v-divider>
					<v-list dense>
						<v-list-item>
							<v-list-item-icon>
								<v-icon color="success">mdi-check-circle</v-icon>
							</v-list-item-icon>
							<v-list-item-content>{{ databaseStatus }}</v-list-item-content>
						</v-list-item>
					</v-list>
				</v-card>
			</v-col>

			<v-col cols="12" md="6" lg="4">
				<v-card elevation="2">
					<v-card-title class="white--text">Системная информация</v-card-title>
					<v-divider></v-divider>
					<v-list dense>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Платформа:</v-list-item-content
							>
							<v-list-item-content>{{ systemPlatform }}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Архитектура:</v-list-item-content
							>
							<v-list-item-content>{{
								systemArchitecture
							}}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Процессоры:</v-list-item-content
							>
							<v-list-item-content>{{ cpuCount }}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Память:</v-list-item-content
							>
							<v-list-item-content>
								<v-progress-linear
									:value="memoryUsage"
									color="#7C919E"
									height="15"
									rounded
								>
									{{ freeMemory }} / {{ totalMemory }} MB
								</v-progress-linear>
							</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Hostname:</v-list-item-content
							>
							<v-list-item-content>{{ hostname }}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Системный uptime:</v-list-item-content
							>
							<v-list-item-content>{{
								formattedSystemUptime
							}}</v-list-item-content>
						</v-list-item>
					</v-list>
				</v-card>
			</v-col>

			<v-col cols="12" md="6" lg="4">
				<v-card elevation="2">
					<v-card-title class="white--text">Окружение</v-card-title>
					<v-divider></v-divider>
					<v-list dense>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Node.js:</v-list-item-content
							>
							<v-list-item-content>{{ nodeVersion }}</v-list-item-content>
						</v-list-item>
						<v-list-item>
							<v-list-item-content class="font-weight-bold"
								>Режим:</v-list-item-content
							>
							<v-list-item-content>
								<v-chip :color="envColor" class="white--text" small>{{
									environmentMode
								}}</v-chip>
							</v-list-item-content>
						</v-list-item>
					</v-list>
				</v-card>
			</v-col>
		</v-row>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import PageHeader from '@/components/general-ui/PageHeader.vue'

export default {
	components: {
		PageHeader,
	},
	data() {
		return {
			projectInfo: {},
			databaseInfo: '',
			systemInfo: {},
			environmentInfo: {},
		}
	},
	mounted() {
		this.getInfoProject()
	},
	methods: {
		async getInfoProject() {
			try {
				const response = await httpServer.get('/setting/current_info')

				this.projectInfo = response.data.project || {}
				this.databaseInfo = response.data.database || ''
				this.systemInfo = response.data.system || {}
				this.environmentInfo = response.data.environment || {}
			} catch (error) {
				console.error('Ошибка получения информации:', error)
				this.projectInfo = {}
				this.databaseInfo = ''
				this.systemInfo = {}
				this.environmentInfo = {}
			}
		},
	},
	computed: {
		projectName() {
			return this.projectInfo.name || 'Нет данных'
		},
		projectVersion() {
			return this.projectInfo.version || 'Нет данных'
		},
		projectDescription() {
			return this.projectInfo.description || 'Нет данных'
		},
		formattedUptime() {
			const uptimeStr = this.projectInfo.uptime || '0 minutes'
			const match = uptimeStr.match(/([\d\.]+)\s*(minutes|hours)/i)
			if (!match) return '0 ч 0 мин'
			let [_, value, unit] = match
			value = parseFloat(value)

			if (unit.toLowerCase() === 'minutes') {
				const hours = Math.floor(value / 60)
				const minutes = Math.round(value % 60)
				return `${hours} ч ${minutes} мин`
			} else if (unit.toLowerCase() === 'hours') {
				const hours = Math.floor(value)
				const minutes = Math.round((value - hours) * 60)
				return `${hours} ч ${minutes} мин`
			}

			return '0 ч 0 мин'
		},

		databaseStatus() {
			return this.databaseInfo || 'Нет данных'
		},

		systemPlatform() {
			return this.systemInfo.platform || 'Нет данных'
		},
		systemArchitecture() {
			return this.systemInfo.architecture || 'Нет данных'
		},
		cpuCount() {
			return this.systemInfo.cpus?.length
				? `${this.systemInfo.cpus.length} ядер`
				: 'Нет данных'
		},
		memoryUsage() {
			const total = parseFloat(this.systemInfo.totalMemory || 0)
			const free = parseFloat(this.systemInfo.freeMemory || 0)
			return total > 0 ? ((total - free) / total) * 100 : 0
		},
		freeMemory() {
			return parseFloat(this.systemInfo.freeMemory || 0).toFixed(2)
		},
		totalMemory() {
			return parseFloat(this.systemInfo.totalMemory || 0).toFixed(2)
		},
		hostname() {
			return this.systemInfo.hostname || 'Нет данных'
		},
		formattedSystemUptime() {
			const uptimeStr = this.systemInfo.uptime || '0 hours'
			const match = uptimeStr.match(/([\d\.]+)\s*(hours|minutes)/i)
			if (!match) return '0 ч 0 мин'
			let [_, value, unit] = match
			value = parseFloat(value)

			if (unit.toLowerCase() === 'minutes') {
				const hours = Math.floor(value / 60)
				const minutes = Math.round(value % 60)
				return `${hours} ч ${minutes} мин`
			} else if (unit.toLowerCase() === 'hours') {
				const hours = Math.floor(value)
				const minutes = Math.round((value - hours) * 60)
				return `${hours} ч ${minutes} мин`
			}

			return '0 ч 0 мин'
		},

		nodeVersion() {
			return this.environmentInfo.nodeVersion || 'Нет данных'
		},
		environmentMode() {
			return this.environmentInfo.env || 'Нет данных'
		},
		envColor() {
			return this.environmentMode === 'development' ? '#7C919E' : ''
		},
	},
}
</script>

<style scoped>
.v-card {
	background-color: #2d2d2d !important;
	border: 1px solid #718896;
}
.v-application .v-progress-linear__content {
	color: white !important;
}
</style>
