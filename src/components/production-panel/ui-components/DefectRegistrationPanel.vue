<template>
	<CollapsibleSection :title="title" :header-color="headerGradient">
		<div class="defect-registration-panel__toolbar">
			<button
				type="button"
				class="pp-button"
				:style="{ backgroundColor: accentColor }"
				@click="$emit('mass-defect')"
			>
				МАССОВЫЙ ДЕФЕКТ
			</button>
			<div class="defect-registration-panel__count">
				Кол-во зафиксированного:
				<span v-if="loading" class="defect-registration-panel__spinner" aria-hidden="true"></span>
				<span v-else>{{ totalCount }} шт.</span>
			</div>
		</div>

		<LoadingIndicator :active="loading" label="Загрузка дефектов" />

		<template v-if="!loading">
			<EmptyState v-if="visibleDefects.length === 0" message="Нет данных" />

			<div class="defect-registration-panel__grid">
				<button
					v-for="item in visibleDefects"
					:key="item.id"
					type="button"
					class="defect-registration-panel__card"
					:style="cardStyle"
					@click="$emit('register-defect', item)"
				>
					<span>{{ item.title }}</span>
					<span class="defect-registration-panel__card-count">{{ countFor(item) }}</span>
				</button>

				<button
					type="button"
					class="defect-registration-panel__card defect-registration-panel__card--toggle"
					:style="toggleStyle"
					@click="showSecondLevel = !showSecondLevel"
				>
					{{ showSecondLevel ? "НАЗАД" : "ПРОЧЕЕ" }}
				</button>
			</div>
		</template>
	</CollapsibleSection>
</template>

<script>
/**
 * @fileoverview UI-компонент секции регистрации дефектов экрана `ProductionPanel` — общий и
 * для «Брак» (`defect-type="scrap"`), и для «Доработка» (`defect-type="nrft"`), см. пункт 11
 * плана. «Глупый» компонент — только пропсы и `$emit`, вся работа с Vuex — в
 * `ProductionPanel.vue`.
 *
 * Цвета приведены к палитре референса `reference/Рабочее место оператора *.png` (пункт 20
 * плана) — светлый градиент в шапке секции (розовый для Брака, лавандовый для Доработки),
 * такой же светлый тон карточек дефектов. Кнопки «ПРОЧЕЕ» / «НАЗАД» — служебные
 * (переключение уровня, не фиксация дефекта): чуть более насыщенный пастельный
 * тон той же секции и тонкая обводка, чтобы не сливаться с карточками и не
 * выбиваться тёмным нейтральным пятном. Насыщенный акцент секции остаётся у
 * кнопки «МАССОВЫЙ ДЕФЕКТ».
 *
 * Счётчик на карточке (`countFor`) сознательно НЕ повторяет старую логику
 * `Defects-cards.vue`, где при `!statusNrftOrScrap` показывался `item.nrft`, а при
 * `statusNrftOrScrap` — `item.scrap` (см. память проекта `ui-downtimes-defects-screens`) —
 * это выглядело как перепутанные поля. Здесь просто `item[defectType]`.
 */
import CollapsibleSection from "./CollapsibleSection.vue"
import LoadingIndicator from "./LoadingIndicator.vue"
import EmptyState from "@/components/general-ui/EmptyState.vue"

const HEADER_GRADIENTS = {
	scrap: "linear-gradient(to right, #f0c6c6, #ffffff)",
	nrft: "linear-gradient(to right, #c6cdf0, #ffffff)",
}

const ACCENT_COLORS = {
	scrap: "#eba3a3",
	nrft: "#a3adde",
}

const CARD_COLORS = {
	scrap: { backgroundColor: "#f2d6d6", color: "#2d2d2d" },
	nrft: { backgroundColor: "#d6dbf2", color: "#2d2d2d" },
}

/** «ПРОЧЕЕ» / «НАЗАД»: мягче карточек по насыщенности, без тёмного нейтрального */
const TOGGLE_COLORS = {
	scrap: { backgroundColor: "#e8c5c5", color: "#2d2d2d", borderColor: "#d4a3a3" },
	nrft: { backgroundColor: "#c5cbe8", color: "#2d2d2d", borderColor: "#a3aad4" },
}

const TITLES = {
	scrap: "БРАК",
	nrft: "ДОРАБОТКА",
}

export default {
	/**
	 * @vue-component DefectRegistrationPanel
	 * @description Сетка карточек дефектов первого/второго уровня + массовый дефект + счётчик
	 *   зафиксированного. «Отменить последнее» сюда сознательно не входит — это одна общая
	 *   кнопка на обе панели (Брак/Доработка), вынесена один раз в `ProductionPanel.vue`
	 *   (см. пункт 5 плана — backend не различает scrap/nrft при отмене).
	 */
	name: "DefectRegistrationPanel",
	components: { CollapsibleSection, LoadingIndicator, EmptyState },

	props: {
		/** @type {'scrap'|'nrft'} Тип панели — определяет заголовок, цвет и поле счётчика */
		defectType: {
			type: String,
			required: true,
			validator: value => ["scrap", "nrft"].includes(value),
		},
		/** @type {Array<Object>} Дефекты первого уровня (getDefectsCatalogActive) */
		catalogActive: {
			type: Array,
			default: () => [],
		},
		/** @type {Array<Object>} Дефекты второго уровня, «ПРОЧЕЕ» (getDefectsCatalogNotActive) */
		catalogNotActive: {
			type: Array,
			default: () => [],
		},
		/** @type {Object<number, {scrap: number, nrft: number}>} Счётчики по id дефекта
		 *   (построено из getWorkBatchStatus/getDefectsArray) */
		countsById: {
			type: Object,
			default: () => ({}),
		},
		/** @type {number} Суммарный счётчик зафиксированного по этому типу */
		totalCount: {
			type: Number,
			default: 0,
		},
		/** @type {boolean} Идёт ли загрузка данных наработки/дефектов */
		loading: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
			/** @type {boolean} Показывать ли второй уровень («ПРОЧЕЕ») вместо первого */
			showSecondLevel: false,
		}
	},

	computed: {
		title() {
			return TITLES[this.defectType]
		},

		headerGradient() {
			return HEADER_GRADIENTS[this.defectType]
		},

		accentColor() {
			return ACCENT_COLORS[this.defectType]
		},

		cardStyle() {
			return CARD_COLORS[this.defectType]
		},

		toggleStyle() {
			const colors = TOGGLE_COLORS[this.defectType]
			return {
				backgroundColor: colors.backgroundColor,
				color: colors.color,
				borderColor: colors.borderColor,
			}
		},

		visibleDefects() {
			return this.showSecondLevel ? this.catalogNotActive : this.catalogActive
		},
	},

	methods: {
		/**
		 * @param {Object} item - Элемент каталога дефектов
		 * @returns {number} Счётчик по текущему типу (scrap/nrft) для этого дефекта
		 */
		countFor(item) {
			return this.countsById[item.id]?.[this.defectType] ?? 0
		},
	},
}
</script>

<style scoped>
.defect-registration-panel__toolbar {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
	margin-bottom: 12px;
}

.defect-registration-panel__count {
	margin-left: auto;
	font-size: 13px;
	font-weight: 700;
}

.defect-registration-panel__spinner {
	display: inline-block;
	width: 12px;
	height: 12px;
	margin-left: 4px;
	border: 2px solid #d9d9d9;
	border-top-color: #718896;
	border-radius: 50%;
	vertical-align: -2px;
	animation: defect-registration-panel-spin 0.7s linear infinite;
}

@keyframes defect-registration-panel-spin {
	to {
		transform: rotate(360deg);
	}
}

.defect-registration-panel__grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
	gap: 8px;
}

.defect-registration-panel__card {
	min-height: 80px;
	padding: 8px;
	border: none;
	border-radius: 5px;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 6px;
	text-align: center;
	font-weight: 700;
	font-size: 12px;
	cursor: pointer;
	transition: filter 0.15s ease;
}

.defect-registration-panel__card:hover {
	filter: brightness(0.96);
}

.defect-registration-panel__card--toggle {
	border: 1.5px solid;
	box-sizing: border-box;
}

.defect-registration-panel__card-count {
	font-size: 16px;
	font-weight: 700;
}

.pp-button {
	height: 36px;
	padding: 0 14px;
	border: none;
	border-radius: 4px;
	font-weight: 700;
	font-size: 12px;
	color: #ffffff;
	cursor: pointer;
}

.pp-button--secondary {
	background: #718896;
}
</style>
