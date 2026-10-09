<template>
	<div>
		<PageHeader title="Дополнительный софт" />

		<div v-if="loading" class="py-6 text-center">
			<v-progress-circular indeterminate color="#718896" />
		</div>

		<div v-else-if="software.length === 0" class="py-6 text-center grey--text">
			Нет доступного софта
		</div>

		<div v-else class="software-grid">
			<v-card
				v-for="program in software"
				:key="program.code"
				class="software-card"
				outlined
			>
				<div class="software-card__icon">
					<v-icon size="28" color="white">mdi-package-variant-closed</v-icon>
				</div>

				<div class="software-card__title">{{ program.title }}</div>
				<div v-if="program.description" class="software-card__description">
					{{ program.description }}
				</div>

				<div class="software-card__downloads">
					<v-btn
						v-for="file in latestFiles(program)"
						:key="file.id"
						:href="file.available ? downloadHref(file) : undefined"
						:disabled="!file.available"
						:title="file.available ? file.file_name : 'Файл ещё не загружен на сервер'"
						download
						class="white--text"
						:style="file.available ? { backgroundColor: accentBackground } : null"
					>
						<v-icon left>{{ platformIcon(file.platform) }}</v-icon>
						{{ platformLabel(file.platform) }}
					</v-btn>
				</div>
			</v-card>
		</div>
	</div>
</template>

<script>
/**
 * Дополнительный софт для устройств (драйверы, утилиты): одна карточка - одна программа,
 * в ней кнопки скачивания по платформам (Windows, Linux, macOS - какие файлы есть).
 * Только просмотр и скачивание. Скачивание - обычной ссылкой (браузер сам показывает
 * прогресс), см. getSoftwareDownloadHref. Порядок программ и файлов задаёт бэк.
 */
import PageHeader from "@/components/general-ui/PageHeader.vue"
import { accentBackground } from "@/constans/colors.js"
import {
	fetchSoftware,
	getSoftwareDownloadHref,
} from "@/api/software/softwareService"

const PLATFORMS = [
	{ value: "windows", label: "Windows", icon: "mdi-microsoft-windows" },
	{ value: "linux", label: "Linux", icon: "mdi-linux" },
	{ value: "macos", label: "macOS", icon: "mdi-apple" },
]

export default {
	name: "SoftwareList",
	components: { PageHeader },
	data() {
		return {
			accentBackground,
			/** @type {import('@/api/software/softwareService').Software[]} */
			software: [],
			loading: false,
		}
	},
	mounted() {
		this.loadSoftware()
	},
	methods: {
		async loadSoftware() {
			this.loading = true
			try {
				this.software = await fetchSoftware()
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка получения списка софта"
				)
			} finally {
				this.loading = false
			}
		},
		/**
		 * По одному файлу на платформу - последняя версия. Бэк отдаёт файлы платформы по
		 * возрастанию версии, поэтому достаточно оставить последний встреченный; порядок
		 * платформ (Windows -> Linux -> macOS) сохраняется.
		 * @param {import('@/api/software/softwareService').Software} program
		 * @returns {import('@/api/software/softwareService').SoftwareFile[]}
		 */
		latestFiles(program) {
			const byPlatform = new Map()
			program.files.forEach(file => byPlatform.set(file.platform, file))
			return [...byPlatform.values()]
		},
		downloadHref(file) {
			return getSoftwareDownloadHref(file)
		},
		platformIcon(platform) {
			return PLATFORMS.find(option => option.value === platform)?.icon || "mdi-download"
		},
		platformLabel(platform) {
			return PLATFORMS.find(option => option.value === platform)?.label || platform
		},
	},
}
</script>

<style scoped>
.software-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
	gap: 16px;
}

.software-card {
	display: flex;
	flex-direction: column;
	padding: 20px;
	border-radius: 8px !important;
	text-align: left;
	transition: box-shadow 0.15s ease;
}

.software-card:hover {
	box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.software-card__icon {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 48px;
	height: 48px;
	margin-bottom: 14px;
	border-radius: 12px;
	background-color: #2d2d2d;
}

.software-card__title {
	font-size: 1.0625rem;
	font-weight: 600;
	color: #2d2d2d;
}

.software-card__description {
	margin-top: 4px;
	font-size: 0.875rem;
	color: #6b6b6b;
}

.software-card__downloads {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	margin-top: auto;
	padding-top: 18px;
}
</style>
