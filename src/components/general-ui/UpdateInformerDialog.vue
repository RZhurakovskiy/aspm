<template>
	<v-dialog :value="show" max-width="900px" persistent scrollable>
		<v-card>
			<v-toolbar dark color="#2d2d2d" dense>
				<v-toolbar-title class="text-caption">Обновления</v-toolbar-title>
			</v-toolbar>

			<v-card-text class="pa-4">
				<v-expansion-panels v-model="openPanels" multiple>
					<v-expansion-panel
						v-for="release in missedReleases"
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
				<v-btn color="primary" text @click="acknowledge">Понятно</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { mapGetters, mapActions } from "vuex"
import UpdateInformerItemList from "./UpdateInformerItemList.vue"

export default {
	name: "UpdateInformerDialog",
	components: {
		UpdateInformerItemList,
	},
	data() {
		return {
			openPanels: [],
		}
	},
	computed: {
		...mapGetters("updateInformer", ["getShow", "getMissedReleases"]),
		show() {
			return this.getShow
		},
		missedReleases() {
			return this.getMissedReleases
		},
	},
	watch: {
		missedReleases: {
			immediate: true,
			handler(list) {
				if (!list?.length) {
					this.openPanels = []
					return
				}
				const latestIndex = list.reduce(
					(bestIndex, release, index) =>
						release.id > list[bestIndex].id ? index : bestIndex,
					0
				)
				this.openPanels = [latestIndex]
			},
		},
	},
	methods: {
		...mapActions("updateInformer", ["acknowledge"]),
		formatDate(date) {
			return new Date(date).toLocaleDateString("ru-RU")
		},
	},
}
</script>

<style scoped>
.update-informer-release-title {
	white-space: normal;
	word-break: break-word;
	line-height: 1.4;
}
</style>
