<template>
	<v-dialog :value="value" max-width="600px" scrollable @input="$emit('input', $event)">
		<v-card>
			<v-toolbar dark color="#2d2d2d" dense>
				<v-toolbar-title class="text-caption">История версий</v-toolbar-title>
			</v-toolbar>

			<v-card-text class="pa-4">
				<div class="text-caption font-weight-bold mb-4">
					Версия клиента: {{ currentFrontVersion }} · Версия сервера: {{ currentBackVersion }}
				</div>

				<v-progress-linear v-if="loading" indeterminate />

				<v-expansion-panels v-else v-model="openPanels" multiple>
					<v-expansion-panel
						v-for="release in releases"
						:key="release.id"
					>
						<v-expansion-panel-header>
							<div>
								<div class="d-flex align-center">
									<span class="text-h6 font-weight-bold mr-2">v{{ release.version }}</span>
									<span class="text-subtitle-1">{{ release.title }}</span>
									<span v-if="release.date" class="text-caption grey--text ml-2">{{ formatDate(release.date) }}</span>
								</div>
								<div
									v-if="release.version_front || release.version_back"
									class="text-caption grey--text"
								>
									Версия клиента: {{ release.version_front }} · Версия сервера: {{ release.version_back }}
								</div>
							</div>
						</v-expansion-panel-header>
						<v-expansion-panel-content>
							<update-informer-item-list :items="release.items" />
						</v-expansion-panel-content>
					</v-expansion-panel>
				</v-expansion-panels>
			</v-card-text>

			<v-card-actions>
				<v-spacer />
				<v-btn text @click="$emit('input', false)">Закрыть</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import packageJson from "@/../package.json"
import { httpServer } from "@/api/httpClient"
import UpdateInformerItemList from "./UpdateInformerItemList.vue"

export default {
	name: "AllReleasesDialog",
	components: {
		UpdateInformerItemList,
	},
	props: {
		value: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			loading: false,
			releases: [],
			openPanels: [],
		}
	},
	computed: {
		currentFrontVersion() {
			return packageJson.version
		},
		currentBackVersion() {
			return localStorage.getItem("versionServer") || "неизвестно"
		},
	},
	watch: {
		value(isOpen) {
			if (isOpen && !this.releases.length) {
				this.fetchReleases()
			}
		},
	},
	methods: {
		async fetchReleases() {
			this.loading = true
			try {
				const { data } = await httpServer.post("/Auth/release_notes", {})
				this.releases = data.releases || []
				this.openPanels = this.releases.length
					? [
							this.releases.reduce(
								(bestIndex, release, index) =>
									release.id > this.releases[bestIndex].id ? index : bestIndex,
								0
							),
					  ]
					: []
			} finally {
				this.loading = false
			}
		},
		formatDate(date) {
			return new Date(date).toLocaleDateString("ru-RU")
		},
	},
}
</script>
