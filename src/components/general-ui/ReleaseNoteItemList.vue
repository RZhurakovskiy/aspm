<template>
	<ul class="release-note-list">
		<li v-for="(item, index) in items" :key="index" class="release-note-item">
			<i
				class="mdi release-note-item__icon"
				:class="[iconMeta(item.type).icon, iconMeta(item.type).colorClass]"
			></i>
			<div class="release-note-item__body">
				<span class="release-note-item__text">{{ item.text }}</span>
				<ReleaseNoteItemList
					v-if="item.children && item.children.length"
					:items="item.children"
				/>
			</div>
		</li>
	</ul>
</template>

<script>
/**
 * @fileoverview Список пунктов одного релиза (фича/улучшение/фикс/…) - плоский или
 * вложенный (item.children), с цветной иконкой по типу пункта. Чистый CSS + иконочный
 * шрифт mdi (подключён глобально в main.js, не зависит от Vuetify) - без v-list/v-icon.
 * Рекурсивный компонент - сам себя резолвит по `name` (стандартный приём Vue 2 SFC).
 */

const ITEM_ICON = {
	feature: { icon: "mdi-star", colorClass: "release-note-item__icon--green" },
	improvement: { icon: "mdi-lightning-bolt", colorClass: "release-note-item__icon--blue" },
	fix: { icon: "mdi-bug", colorClass: "release-note-item__icon--red" },
	deprecated: { icon: "mdi-clock-alert-outline", colorClass: "release-note-item__icon--orange" },
	removed: { icon: "mdi-trash-can-outline", colorClass: "release-note-item__icon--brown" },
	security: { icon: "mdi-shield-alert-outline", colorClass: "release-note-item__icon--purple" },
}

const DEFAULT_ICON = { icon: "mdi-circle-small", colorClass: "release-note-item__icon--grey" }

export default {
	name: "ReleaseNoteItemList",
	props: {
		items: {
			type: Array,
			default: () => [],
		},
	},
	methods: {
		/**
		 * Подбирает иконку и цвет по типу пункта релиза.
		 * @param {string} type
		 * @returns {{ icon: string, colorClass: string }}
		 */
		iconMeta(type) {
			return ITEM_ICON[type] || DEFAULT_ICON
		},
	},
}
</script>

<style scoped>
.release-note-list {
	list-style: none;
	margin: 0;
	padding: 0;
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.release-note-item {
	display: flex;
	align-items: flex-start;
	gap: 10px;
}

.release-note-item__icon {
	flex-shrink: 0;
	margin-top: 3px;
	font-size: 16px;
}

.release-note-item__icon--green {
	color: #4caf50;
}

.release-note-item__icon--blue {
	color: #2196f3;
}

.release-note-item__icon--red {
	color: #f44336;
}

.release-note-item__icon--orange {
	color: #ff9800;
}

.release-note-item__icon--brown {
	color: #795548;
}

.release-note-item__icon--purple {
	color: #9c27b0;
}

.release-note-item__icon--grey {
	color: #9e9e9e;
}

.release-note-item__body {
	flex: 1;
	min-width: 0;
}

.release-note-item__text {
	font-size: 0.85rem;
	line-height: 1.4;
	color: #333;
	white-space: normal;
	word-break: break-word;
}

.release-note-item__body .release-note-list {
	margin-top: 6px;
	padding-left: 4px;
}
</style>
