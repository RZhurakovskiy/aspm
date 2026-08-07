<template>
	<BaseDialog
		:value="value"
		@input="$emit('input', $event)"
		:width="600"
		compact-header
	>
		<template #header>
			<div>История версий</div>
		</template>

		<template #default>
			<div class="releases-current-version">
				Версия клиента: {{ currentFrontVersion }} · Версия сервера: {{ currentBackVersion }}
			</div>

			<div v-if="loading" class="releases-loading">
				<span class="spinner"></span>
				<span>Загрузка…</span>
			</div>

			<div v-else class="release-list">
				<div v-for="release in releases" :key="release.id" class="release-card">
					<button
						type="button"
						class="release-card__header"
						@click="toggleRelease(release.id)"
					>
						<div class="release-card__header-main">
							<span class="release-card__version">v{{ release.version }}</span>
							<span class="release-card__title">{{ release.title }}</span>
							<span v-if="release.date" class="release-card__date">
								{{ formatDate(release.date) }}
							</span>
						</div>
						<div
							v-if="release.version_front || release.version_back"
							class="release-card__sub"
						>
							Версия клиента: {{ release.version_front }} · Версия сервера: {{ release.version_back }}
						</div>

						<span
							class="release-card__arrow"
							:class="{ 'release-card__arrow--open': isReleaseExpanded(release.id) }"
						>
							▾
						</span>
					</button>

					<div v-if="isReleaseExpanded(release.id)" class="release-card__content">
						<ReleaseNoteItemList :items="release.items" />
					</div>
				</div>
			</div>
		</template>

		<template #footer>
			<div class="releases-footer">
				<button type="button" class="btn btn--cancel" @click="$emit('input', false)">
					Закрыть
				</button>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Диалог полной истории версий приложения - список релизов с версией,
 * заголовком, датой и версиями клиента/сервера, разворачиваемый по клику список
 * пунктов каждого релиза (иконка+текст, см. ReleaseNoteItemList.vue). Полностью на
 * чистом CSS (BaseDialog + свой аккордеон/список/спиннер) - без Vuetify.
 */

import packageJson from "@/../package.json"
import { httpServer } from "@/api/httpClient"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import ReleaseNoteItemList from "./ReleaseNoteItemList.vue"

export default {
	name: "AllReleasesDialog",
	components: {
		BaseDialog,
		ReleaseNoteItemList,
	},
	props: {
		/** v-model-подобная синхронизация видимости диалога с родителем (App.vue). */
		value: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			loading: false,
			releases: [],
			/** Id релизов, чьи пункты сейчас развёрнуты - несколько сразу, как раньше. */
			expandedReleaseIds: [],
		}
	},
	computed: {
		/**
		 * @returns {string}
		 */
		currentFrontVersion() {
			return packageJson.version
		},

		/**
		 * @returns {string}
		 */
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
		/**
		 * Загружает полную историю релизов с бэкенда и по умолчанию разворачивает
		 * самый свежий (по наибольшему id).
		 * @returns {Promise<void>}
		 */
		async fetchReleases() {
			this.loading = true
			try {
				const { data } = await httpServer.post("/Auth/release_notes", {})
				this.releases = data.releases || []
				const latestRelease = this.releases.reduce(
					(best, release) => (!best || release.id > best.id ? release : best),
					null
				)
				this.expandedReleaseIds = latestRelease ? [latestRelease.id] : []
			} finally {
				this.loading = false
			}
		},

		/**
		 * Развёрнут ли список пунктов релиза.
		 * @param {number} releaseId
		 * @returns {boolean}
		 */
		isReleaseExpanded(releaseId) {
			return this.expandedReleaseIds.includes(releaseId)
		},

		/**
		 * Разворачивает/сворачивает список пунктов релиза по клику на его заголовок.
		 * @param {number} releaseId
		 * @returns {void}
		 */
		toggleRelease(releaseId) {
			this.expandedReleaseIds = this.isReleaseExpanded(releaseId)
				? this.expandedReleaseIds.filter(id => id !== releaseId)
				: [...this.expandedReleaseIds, releaseId]
		},

		/**
		 * @param {string} date
		 * @returns {string}
		 */
		formatDate(date) {
			return new Date(date).toLocaleDateString("ru-RU")
		},
	},
}
</script>

<style scoped>
.releases-current-version {
	font-size: 0.75rem;
	font-weight: 600;
	color: #444;
	margin-bottom: 16px;
}

.releases-loading {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 24px 0;
	font-size: 0.875rem;
	color: #444;
}

.spinner {
	width: 18px;
	height: 18px;
	border: 2px solid rgba(113, 136, 150, 0.3);
	border-top-color: #718896;
	border-radius: 50%;
	display: inline-block;
	animation: releases-dialog-spin 0.7s linear infinite;
}

@keyframes releases-dialog-spin {
	to {
		transform: rotate(360deg);
	}
}

.release-list {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.release-card {
	border: 1px solid #eaeaea;
	border-radius: 6px;
	overflow: hidden;
}

.release-card__header {
	position: relative;
	width: 100%;
	text-align: left;
	background: #fafafa;
	border: none;
	cursor: pointer;
	padding: 12px 40px 12px 14px;
}

.release-card__header:hover {
	background: #f2f2f2;
}

.release-card__header-main {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
}

.release-card__version {
	font-size: 1.05rem;
	font-weight: 700;
	color: #222;
}

.release-card__title {
	font-size: 0.9rem;
	color: #333;
}

.release-card__date {
	font-size: 0.75rem;
	color: rgba(0, 0, 0, 0.5);
}

.release-card__sub {
	font-size: 0.75rem;
	color: rgba(0, 0, 0, 0.5);
	margin-top: 2px;
}

.release-card__arrow {
	position: absolute;
	top: 50%;
	right: 14px;
	transform: translateY(-50%);
	transition: transform 0.15s ease;
	color: #777;
}

.release-card__arrow--open {
	transform: translateY(-50%) rotate(180deg);
}

.release-card__content {
	padding: 4px 14px 14px;
	border-top: 1px solid #eee;
}

.releases-footer {
	display: flex;
	justify-content: flex-end;
	padding: 12px 16px;
}

.btn {
	border: none;
	border-radius: 4px;
	padding: 8px 20px;
	font-size: 0.8rem;
	font-weight: 600;
	color: #fff;
	cursor: pointer;
}

.btn--cancel {
	background: #718896;
}

.btn--cancel:hover {
	background: #5f7480;
}
</style>
