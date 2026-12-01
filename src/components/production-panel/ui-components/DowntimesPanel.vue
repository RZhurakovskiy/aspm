<template>
	<CollapsibleSection title="ПРОСТОИ" :header-color="headerGradient">
		<LoadingIndicator :active="loading" label="Загрузка простоев" />

		<template v-if="!loading">
			<p v-if="downtimes.length === 0" class="downtimes-panel__empty">
				Список простоев пуст
			</p>

			<div v-else class="downtimes-panel__grid">
				<button
					v-for="(problem, index) in downtimes"
					:key="problem.id ?? index"
					type="button"
					class="downtimes-panel__card"
					:class="{ 'mg-btn andon-control': $andonMgc }"
					:style="cardStyle(problem)"
					:disabled="problem.auto_dt_not_click"
					@click="$emit('card-click', { index, problem })"
				>
					<div class="downtimes-panel__card-title">{{ problem.title }}</div>
					<div v-if="hasActiveTimer(problem)" class="downtimes-panel__card-timer">
						{{ formatElapsedTime(problem) }}
					</div>
					<span v-if="problem.auto_dt_not_click" class="downtimes-panel__card-chip">
						Автоматический простой
					</span>
				</button>
			</div>
		</template>
	</CollapsibleSection>
</template>

<script>
/**
 * @fileoverview UI-компонент секции «Простои» экрана `ProductionPanel`. «Глупый» компонент —
 * только пропсы и `$emit`, обработка клика (открытие диалога простоя) — в `ProductionPanel.vue`
 * (пункт 10 плана). Цветовая логика карточек — перенос из старого
 * `src/views/Andon/OperatorWorkPlace.vue` (`updateColors`/`updateColor`), но цвета приведены к
 * палитре референса `reference/Рабочее место оператора *.png` (пункт 20 плана): светло-серая
 * неактивная карточка, красноватый акцент активной (тот же, что у карточек дефектов) — вместо
 * старых тёмных фон+красный текст. См. `cardStyle` ниже — почему именно один акцент, а не
 * плановый/внеплановый по цвету.
 */
import CollapsibleSection from "./CollapsibleSection.vue"
import LoadingIndicator from "./LoadingIndicator.vue"

/** Градиент шапки секции — светлый оливковый → белый, как на макете */
const HEADER_GRADIENT = "linear-gradient(to right, #efe9c0, #ffffff)"

export default {
	/**
	 * @vue-component DowntimesPanel
	 * @description Сетка карточек простоев участка
	 */
	name: "DowntimesPanel",
	components: { CollapsibleSection, LoadingIndicator },

	props: {
		/**
		 * @type {Array<Object>} Список простоев участка (getDowntimesList)
		 */
		downtimes: {
			type: Array,
			default: () => [],
		},
		/**
		 * @type {Date|number|string} Текущее время — для расчёта длительности активного простоя
		 */
		currentTime: {
			type: [Date, Number, String],
			default: () => new Date(),
		},
		/**
		 * @type {boolean} Идёт ли загрузка списка простоев (не показываем «Список пуст» до
		 *   прихода реальных данных — найдено при регрессии, пункт 22)
		 */
		loading: {
			type: Boolean,
			default: false,
		},
	},

	computed: {
		headerGradient() {
			return HEADER_GRADIENT
		},
	},

	methods: {
		/**
		 * Цвет фона/текста карточки по статусу точки простоя — светло-серая неактивная,
		 * активная — тем же красноватым акцентом, что и карточки дефектов (`#983221`-family
		 * из `DefectRegistrationPanel.vue`).
		 *
		 * На макете цвет активного простоя на самом деле зависит от его вида (плановый —
		 * оливковый, внеплановый — красный, см. `reference/Рабочее место оператора
		 * плановый/внеплановый простой.png`), но эта пара пока не приходит с бэка как флаг —
		 * до появления данных используем один красноватый акцент для любого активного простоя
		 * (по просьбе пользователя, а не «оливковый по умолчанию», как было раньше).
		 * @param {Object} problem
		 * @returns {{backgroundColor: string, color: string}}
		 */
		cardStyle(problem) {
			const isOff = problem.point_active === "выключен"
			return {
				backgroundColor: isOff ? "#ececec" : "#eba3a3",
				color: "#2d2d2d",
			}
		},

		/**
		 * @param {Object} problem
		 * @returns {Date|null} Момент начала активного таймера простоя
		 */
		getTimerStartDate(problem) {
			const timeStart = problem?.timer_last?.time_start
			if (!timeStart) return null
			const startDate = new Date(timeStart)
			return Number.isNaN(startDate.getTime()) ? null : startDate
		},

		/**
		 * @param {Object} problem
		 * @returns {boolean} Идёт ли сейчас таймер по этому простою
		 */
		hasActiveTimer(problem) {
			return (
				problem?.point_active === "включен" &&
				this.getTimerStartDate(problem) !== null
			)
		},

		/**
		 * @param {Object} problem
		 * @returns {number} Сколько секунд идёт активный простой
		 */
		getElapsedSeconds(problem) {
			const startDate = this.getTimerStartDate(problem)
			const now = problem?.demo_now
				? new Date(Date.parse(problem.demo_now) + (problem.demo_recorded_at == null ? 0
					: Math.max(0, Date.now() - problem.demo_recorded_at)))
				: new Date(this.currentTime)
			if (!startDate || Number.isNaN(now.getTime())) return 0
			return Math.max(0, Math.floor((now.getTime() - startDate.getTime()) / 1000))
		},

		/**
		 * @param {Object} problem
		 * @returns {string} Длительность простоя в формате `MM:SS` / `HH:MM:SS`
		 */
		formatElapsedTime(problem) {
			const elapsedSeconds = this.getElapsedSeconds(problem)
			const hours = Math.floor(elapsedSeconds / 3600)
			const minutes = Math.floor((elapsedSeconds % 3600) / 60)
			const seconds = elapsedSeconds % 60
			const mm = String(minutes).padStart(2, "0")
			const ss = String(seconds).padStart(2, "0")
			return hours > 0 ? `${String(hours).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`
		},
	},
}
</script>

<style scoped>
.downtimes-panel__empty {
	font-size: 13px;
	color: #718896;
	font-weight: 700;
	margin: 0;
}

.downtimes-panel__grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	gap: 8px;
}

.downtimes-panel__card {
	min-height: 90px;
	padding: 10px;
	border: none;
	border-radius: 5px;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 6px;
	text-align: center;
	font-weight: 700;
	font-size: 13px;
	cursor: pointer;
}

.downtimes-panel__card:disabled {
	cursor: not-allowed;
	opacity: 0.85;
}

.downtimes-panel__card-timer {
	font-size: 26px;
	font-weight: 700;
}

.downtimes-panel__card-chip {
	font-size: 11px;
	font-weight: 600;
	background: #718896;
	color: #ffffff;
	padding: 2px 8px;
	border-radius: 10px;
}
</style>
