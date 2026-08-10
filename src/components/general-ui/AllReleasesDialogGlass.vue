<template>
	<BaseDialog
		:value="value"
		@input="$emit('input', $event)"
		:width="760"
		:max-width="900"
		minimal-header
		class="releases-glass"
	>
		<template #default>
			<div class="releases-glass__panel">
				<div class="releases-glass__head">
					<h2 class="releases-glass__title">История версий</h2>
					<div class="releases-glass__current">
						Версия клиента: {{ currentFrontVersion }} · Версия сервера: {{ currentBackVersion }}
					</div>
				</div>

				<div v-if="loading" class="releases-glass__loading">
					<span class="releases-glass__spinner"></span>
					<span>Загрузка…</span>
				</div>

				<div v-else class="releases-glass__list">
					<div
						v-for="release in releases"
						:key="release.id"
						class="releases-glass__release"
					>
						<button
							type="button"
							class="releases-glass__release-head"
							@click="toggleRelease(release.id)"
						>
							<span class="releases-glass__version">v{{ release.version }}</span>
							<span class="releases-glass__release-title">{{ release.title }}</span>
							<span v-if="release.date" class="releases-glass__date">
								{{ formatDate(release.date) }}
							</span>
							<span
								class="releases-glass__chevron"
								:class="{ 'releases-glass__chevron--open': isReleaseExpanded(release.id) }"
							>
								⌄
							</span>
						</button>

						<div
							v-if="isReleaseExpanded(release.id)"
							class="releases-glass__release-body"
						>
							<ReleaseNoteItemList :items="release.items" />
						</div>
					</div>
				</div>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * @fileoverview Альтернативная (glass-morphism) версия диалога истории версий -
 * та же логика/данные, что и AllReleasesDialog.vue (тот же эндпоинт, тот же
 * ReleaseNoteItemList для пунктов), но своя, более лаконичная вёрстка: полупрозрачная
 * стеклянная панель с backdrop-blur вместо непрозрачной карточки в духе классических
 * диалогов, без рамок-«карточек» на каждый релиз - только тонкие разделители.
 *
 * Специально заведена ОТДЕЛЬНЫМ компонентом, а не правкой AllReleasesDialog.vue -
 * по просьбе пользователя, чтобы откат к прежнему виду был так же прост, как замена
 * одной строки импорта/тега в App.vue, без необходимости распутывать правки внутри
 * общего файла.
 */

import packageJson from "@/../package.json"
import { httpServer } from "@/api/httpClient"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import ReleaseNoteItemList from "./ReleaseNoteItemList.vue"

export default {
	name: "AllReleasesDialogGlass",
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
/*
 * BaseDialog со scoped-стилями не пробивается обычным селектором снаружи -
 * .modal-content/.modal-body переопределяются через ::v-deep (стандартный приём
 * Vue 2, уже используется в проекте, см. например forklift-barcode__canvas в
 * ChoosenLayout.vue). Сам тёмный полупрозрачный backdrop у BaseDialog не трогаем -
 * именно на его фоне стеклянная панель и «читается» как стекло.
 */
.releases-glass ::v-deep .modal-content {
	background: rgba(255, 255, 255, 0.82);
	backdrop-filter: blur(28px) saturate(180%) brightness(1.15);
	-webkit-backdrop-filter: blur(28px) saturate(180%) brightness(1.15);
	border: 1px solid rgba(255, 255, 255, 0.75);
	border-radius: 20px;
	box-shadow:
		0 24px 70px rgba(0, 0, 0, 0.3),
		inset 0 1px 0 rgba(255, 255, 255, 0.7);
}

.releases-glass ::v-deep .modal-body--minimal {
	padding: 0;
}

.releases-glass ::v-deep .close-button--floating {
	top: 14px;
	right: 14px;
	background: rgba(0, 0, 0, 0.28);
}

.releases-glass ::v-deep .close-button--floating:hover {
	background: rgba(0, 0, 0, 0.45);
}

.releases-glass__panel {
	display: flex;
	flex-direction: column;
	min-height: 0;
	max-height: inherit;
}

.releases-glass__head {
	padding: 28px 34px 16px;
	flex-shrink: 0;
}

.releases-glass__title {
	margin: 0 0 4px;
	font-size: 1.3rem;
	font-weight: 700;
	color: #1c2126;
	letter-spacing: -0.01em;
}

.releases-glass__current {
	font-size: 0.75rem;
	font-weight: 600;
	color: rgba(28, 33, 38, 0.55);
}

.releases-glass__loading {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 8px 34px 32px;
	font-size: 0.875rem;
	color: rgba(28, 33, 38, 0.7);
}

.releases-glass__spinner {
	width: 18px;
	height: 18px;
	border: 2px solid rgba(113, 136, 150, 0.3);
	border-top-color: #718896;
	border-radius: 50%;
	display: inline-block;
	animation: releases-glass-spin 0.7s linear infinite;
}

@keyframes releases-glass-spin {
	to {
		transform: rotate(360deg);
	}
}

.releases-glass__list {
	overflow-y: auto;
	padding: 0 34px 28px;
}

.releases-glass__release {
	border-top: 1px solid rgba(28, 33, 38, 0.09);
}

.releases-glass__release:first-child {
	border-top: none;
}

.releases-glass__release-head {
	position: relative;
	width: 100%;
	display: flex;
	align-items: baseline;
	flex-wrap: wrap;
	column-gap: 10px;
	text-align: left;
	background: none;
	border: none;
	cursor: pointer;
	padding: 14px 30px 14px 0;
}

.releases-glass__version {
	font-size: 0.95rem;
	font-weight: 700;
	color: #1c2126;
}

.releases-glass__release-title {
	font-size: 0.85rem;
	color: rgba(28, 33, 38, 0.75);
}

.releases-glass__date {
	margin-left: auto;
	font-size: 0.72rem;
	color: rgba(28, 33, 38, 0.4);
}

.releases-glass__chevron {
	position: absolute;
	top: 50%;
	right: 0;
	transform: translateY(-60%);
	transition: transform 0.15s ease;
	color: rgba(28, 33, 38, 0.4);
	font-size: 1.1rem;
	line-height: 1;
}

.releases-glass__chevron--open {
	transform: translateY(-60%) rotate(180deg);
}

.releases-glass__release-body {
	padding: 0 0 18px;
}

.releases-glass__release-body ::v-deep .release-note-item__text {
	color: rgba(28, 33, 38, 0.85);
}
</style>
