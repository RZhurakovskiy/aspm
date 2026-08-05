<template>
	<section class="collapsible-section">
		<button
			type="button"
			class="collapsible-section__header"
			:style="headerStyle"
			@click="isOpen = !isOpen"
		>
			<span class="collapsible-section__title">{{ title }}</span>
			<span class="collapsible-section__chevron" :class="{ 'is-open': isOpen }">
				&#9660;
			</span>
		</button>

		<div v-show="isOpen" class="collapsible-section__body">
			<slot />
		</div>
	</section>
</template>

<script>
/**
 * @fileoverview Переиспользуемый сворачиваемый блок (аккордеон) для секций экрана
 * `ProductionPanel` (Простои / Брак / Доработка) — чистый CSS, без `v-expansion-panels`.
 */
export default {
	/**
	 * @vue-component CollapsibleSection
	 * @description Заголовок с шевроном + слот содержимого, сворачивается по клику на заголовок
	 */
	name: "CollapsibleSection",

	props: {
		/**
		 * @type {string} Заголовок секции
		 */
		title: {
			type: String,
			required: true,
		},
		/**
		 * @type {boolean} Открыта ли секция по умолчанию при монтировании
		 */
		defaultOpen: {
			type: Boolean,
			default: true,
		},
		/**
		 * @type {string} Фон заголовка — любое валидное значение CSS `background`, включая
		 *   градиенты (`linear-gradient(...)`), как на макете
		 */
		headerColor: {
			type: String,
			default: "#2d2d2d",
		},
		/**
		 * @type {string} Цвет текста заголовка — тёмный по умолчанию, т.к. фон по макету
		 *   светлый (пастельный градиент)
		 */
		headerTextColor: {
			type: String,
			default: "#2d2d2d",
		},
	},

	data() {
		return {
			/**
			 * @type {boolean} Текущее состояние — открыта/свёрнута секция
			 */
			isOpen: this.defaultOpen,
		}
	},

	computed: {
		headerStyle() {
			return { background: this.headerColor, color: this.headerTextColor }
		},
	},
}
</script>

<style scoped>
.collapsible-section {
	border: 1px solid #e0e0e0;
	border-radius: 6px;
	overflow: hidden;
	margin-bottom: 12px;
}

.collapsible-section__header {
	width: 100%;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 10px 14px;
	background: #2d2d2d;
	color: #ffffff;
	border: none;
	font-weight: 700;
	font-size: 14px;
	cursor: pointer;
}

.collapsible-section__chevron {
	transition: transform 0.15s ease;
	font-size: 11px;
}

.collapsible-section__chevron.is-open {
	transform: rotate(180deg);
}

.collapsible-section__body {
	padding: 12px 14px;
}
</style>
