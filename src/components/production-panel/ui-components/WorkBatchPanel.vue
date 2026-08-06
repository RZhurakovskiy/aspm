<template>
	<section class="work-batch-panel">
		<div class="work-batch-panel__blocks">
			<div class="work-batch-panel__block work-batch-panel__block--shift">
				<div class="work-batch-panel__label">Участок / смена</div>
				<div v-if="loading" class="work-batch-panel__value">Загрузка...</div>
				<template v-else-if="hasShift">
					<div class="work-batch-panel__value work-batch-panel__value--clamp">
						{{ areaTitle }} · смена {{ shiftData.shift }} · {{ formattedDate }}
					</div>
					<div class="work-batch-panel__value-wrap">
						<div
							class="work-batch-panel__sub work-batch-panel__sub--clamp"
							@click="toggleTooltip('master')"
						>
							Мастер: {{ shiftData.title_master }}
						</div>
						<div v-if="isTooltipOpen('master')" class="work-batch-panel__tooltip">
							Мастер: {{ shiftData.title_master }}
						</div>
					</div>
				</template>
				<div v-else class="work-batch-panel__muted">Нет открытой смены</div>
			</div>

			<div class="work-batch-panel__block work-batch-panel__block--model">
				<div class="work-batch-panel__label">Текущая модель</div>
				<div v-if="loading" class="work-batch-panel__value">Загрузка...</div>
				<template v-else>
					<div v-if="inWorkModels.length === 0" class="work-batch-panel__muted">
						Нет в наработке
					</div>
					<div
						v-for="model in inWorkModels"
						:key="modelKey(model)"
						class="work-batch-panel__value-wrap"
					>
						<div
							class="work-batch-panel__value work-batch-panel__value--clamp"
							@click="toggleTooltip(`work-${modelKey(model)}`)"
						>
							{{ modelLabel(model) }}
						</div>
						<div
							v-if="isTooltipOpen(`work-${modelKey(model)}`)"
							class="work-batch-panel__tooltip"
						>
							{{ modelLabel(model) }}
						</div>
					</div>
				</template>
			</div>

			<div class="work-batch-panel__block work-batch-panel__block--model">
				<div class="work-batch-panel__label">Следующая модель</div>
				<div v-if="loading" class="work-batch-panel__value">Загрузка...</div>
				<template v-else>
					<div v-if="inNextModels.length === 0" class="work-batch-panel__muted">
						Не запланирована
					</div>
					<div
						v-for="model in inNextModels"
						:key="modelKey(model)"
						class="work-batch-panel__value-wrap"
					>
						<div
							class="work-batch-panel__value work-batch-panel__value--clamp"
							@click="toggleTooltip(`next-${modelKey(model)}`)"
						>
							{{ modelLabel(model) }}
						</div>
						<div
							v-if="isTooltipOpen(`next-${modelKey(model)}`)"
							class="work-batch-panel__tooltip"
						>
							{{ modelLabel(model) }}
						</div>
					</div>
				</template>
			</div>

			<div class="work-batch-panel__block work-batch-panel__block--action">
				<button
					v-if="inWorkModels.length === 0"
					type="button"
					class="pp-button pp-button--start"
					:disabled="loading || inNextModels.length === 0"
					@click="$emit('start')"
				>
					НАЧАТЬ НАРАБОТКУ
				</button>
				<button
					v-else
					type="button"
					class="pp-button pp-button--complete"
					:disabled="loading"
					@click="$emit('complete')"
				>
					ЗАВЕРШИТЬ НАРАБОТКУ
				</button>
			</div>
		</div>

		<div class="work-batch-panel__actions">
			<button
				type="button"
				class="pp-button pp-button--secondary"
				@click="$emit('show-completed-models')"
			>
				ЗАВЕРШЁННЫЕ МОДЕЛИ
			</button>
		</div>
	</section>
</template>

<script>
/**
 * @fileoverview UI-компонент секции «Наработка» экрана `ProductionPanel`. «Глупый» компонент —
 * только пропсы и `$emit`, вся работа с Vuex — в `ProductionPanel.vue`.
 *
 * С пункта 26 плана сюда же перенесён баннер участка/смены/мастера, который раньше был
 * отдельной сплошной чёрной плашкой на всю ширину в `ProductionPanelHeader.vue` — по просьбе
 * пользователя объединён с информацией о наработке в один компактный ряд блоков (экран
 * открывается в том числе на небольших планшетах, вертикальное место дорого).
 *
 * Пункт 27 плана: блоки получили фиксированную ширину (`flex: 0 0 <px>`), чтобы не «сужаться»
 * при переходе из состояния загрузки («Загрузка...») к реальным данным. Длинные значения
 * (название модели, ФИО мастера) сначала переносятся на вторую строку (обычный перенос текста),
 * а если не помещаются и в две строки — обрезаются многоточием (`-webkit-line-clamp: 2`); по
 * клику на обрезанный текст показывается всплывающая подсказка с полным значением — на
 * планшетах наведения (`:hover`) ненадёжны, поэтому именно клик, а не hover.
 */
export default {
	/**
	 * @vue-component WorkBatchPanel
	 * @description Компактный ряд: участок/смена/мастер + текущая/следующая модель наработки +
	 *   кнопки старта/завершения наработки и открытия диалога завершённых моделей
	 */
	name: "WorkBatchPanel",

	props: {
		/** @type {string} Название участка */
		areaTitle: {
			type: String,
			default: "",
		},
		/** @type {Object} Данные текущей смены (getShiftData) */
		shiftData: {
			type: Object,
			default: () => ({}),
		},
		/**
		 * @type {Array<Object>} Модели, находящиеся в наработке (getInWorkModelData)
		 */
		inWorkModels: {
			type: Array,
			default: () => [],
		},
		/**
		 * @type {Array<Object>} Запланированные следующие модели (getInNextModelData)
		 */
		inNextModels: {
			type: Array,
			default: () => [],
		},
		/**
		 * @type {boolean} Идёт ли загрузка/сохранение статуса наработки
		 */
		loading: {
			type: Boolean,
			default: false,
		},
	},

	data() {
		return {
			/**
			 * @type {string|null} Ключ элемента, для которого сейчас открыт тултип с полным
			 *   текстом (см. `toggleTooltip`) — открыт максимум один одновременно.
			 */
			openTooltipKey: null,
		}
	},

	computed: {
		hasShift() {
			return this.shiftData && Object.keys(this.shiftData).length > 0
		},

		formattedDate() {
			if (!this.shiftData?.date) return ""
			return new Date(this.shiftData.date).toLocaleDateString()
		},
	},

	methods: {
		/**
		 * Уникальный ключ модели для `:key` в `v-for`
		 * @param {Object} model
		 * @returns {number|string}
		 */
		modelKey(model) {
			return model?.data_model?.id ?? model?.model_work_id ?? model?.id
		},

		/**
		 * Подпись модели: «Название, арт. Артикул»
		 * @param {Object} model
		 * @returns {string}
		 */
		modelLabel(model) {
			const name = model?.data_model?.model ?? "—"
			const article = model?.data_model?.article
			return article ? `${name}, арт. ${article}` : name
		},

		/**
		 * Открыть/закрыть тултип с полным текстом обрезанного значения по клику.
		 * @param {string} key
		 */
		toggleTooltip(key) {
			this.openTooltipKey = this.openTooltipKey === key ? null : key
		},

		/**
		 * @param {string} key
		 * @returns {boolean}
		 */
		isTooltipOpen(key) {
			return this.openTooltipKey === key
		},
	},
}
</script>

<style scoped>
.work-batch-panel {
	display: flex;
	align-items: stretch;
	justify-content: flex-start;
	flex-wrap: wrap;
	gap: 24px;
	padding: 10px 14px;
	border: 1px solid #e0e0e0;
	border-radius: 6px;
	margin-bottom: 12px;
	background: #ffffff;
}

.work-batch-panel__blocks {
	display: flex;
	flex-wrap: wrap;
	gap: 0;
	flex: 0 1 auto;
	min-width: 0;
}

/*
 * Блоки НЕ растягиваются на всё свободное место (было — `flex-grow: 1` — пункт 28, но на
 * планшетах при таком подходе строка непропорционально раздувалась, а кнопка обрезалась по
 * ширине — пункт 29). Вместо этого каждому блоку подобрана достаточная фиксированная ширина
 * под типичный контент (`flex-basis`), чтобы он не переносился на вторую строку и на Full
 * HD-экране — а `min-width` не даёт блоку сжаться уже своего базового размера: при нехватке
 * места блок целиком уходит на новую строку (`flex-wrap` на родителе), а не сжимается сам по
 * себе — поэтому переход из «Загрузка...» в реальные данные по-прежнему не меняет ширину блоков.
 */
.work-batch-panel__block {
	flex: 0 1 220px;
	min-width: 220px;
	box-sizing: border-box;
	padding: 0 16px;
	border-left: 1px solid #e8e8e8;
	font-size: 12px;
	text-align: left;
}

.work-batch-panel__block:first-child {
	border-left: none;
	padding-left: 0;
}

.work-batch-panel__block--shift {
	flex-basis: 320px;
	min-width: 320px;
}

.work-batch-panel__block--model {
	flex-basis: 260px;
	min-width: 260px;
}

/*
 * «ЗАВЕРШИТЬ/НАЧАТЬ НАРАБОТКУ» — по просьбе пользователя не компактная кнопка, а карточка,
 * похожая на остальные блоки ряда (кнопка внутри — на всю ширину и высоту блока), но без
 * бесконечного `flex-grow` — высота и ширина умеренные, чтобы не «раздувать» строку на узких
 * экранах (пункт 29).
 */
.work-batch-panel__block--action {
	flex-basis: 220px;
	min-width: 220px;
	display: flex;
	align-items: stretch;
}

.work-batch-panel__block--action .pp-button {
	width: 100%;
	height: auto;
	min-height: 40px;
	font-size: 13px;
	padding: 8px 12px;
	white-space: normal;
	line-height: 1.2;
}

.work-batch-panel__label {
	font-weight: 700;
	color: #718896;
	text-transform: uppercase;
	font-size: 10px;
	margin-bottom: 2px;
}

.work-batch-panel__value {
	font-weight: 700;
	color: #2d2d2d;
}

.work-batch-panel__sub {
	color: #718896;
}

.work-batch-panel__muted {
	color: #718896;
}

.work-batch-panel__value-wrap {
	position: relative;
}

/*
 * Длинные названия моделей/ФИО мастера сперва переносятся на вторую строку, а если и это не
 * помогает — обрезаются многоточием. Полный текст — по клику, во всплывающей подсказке ниже.
 */
.work-batch-panel__value--clamp,
.work-batch-panel__sub--clamp {
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	cursor: pointer;
}

.work-batch-panel__tooltip {
	position: absolute;
	top: 100%;
	left: 0;
	z-index: 5;
	margin-top: 4px;
	max-width: 260px;
	background: #2d2d2d;
	color: #ffffff;
	padding: 8px 10px;
	border-radius: 4px;
	font-size: 12px;
	font-weight: 700;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}

.work-batch-panel__actions {
	display: flex;
	align-items: stretch;
	gap: 8px;
	flex-wrap: wrap;
	margin-left: auto;
}

/* Высота подгоняется под карточку «Начать/завершить наработку» через align-items: stretch
   на родителе `.work-batch-panel` — обе кнопки в одном ряду должны быть одной высоты. */
.work-batch-panel__actions .pp-button {
	height: auto;
	min-height: 40px;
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
	white-space: nowrap;
}

.pp-button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

.pp-button--start {
	background: #718896;
}

.pp-button--complete {
	background: #2d2d2d;
}

.pp-button--secondary {
	background: #ffffff;
	color: #2d2d2d;
	border: 1px solid #b0b0b0;
}

/*
 * На небольших планшетах горизонтальный ряд из фиксированных блоков (пункт 27-29) не помещается
 * и переносится вразнобой — отдельные блоки переносятся каждый на свою строку, карточка действия
 * обрезается по ширине, а «ЗАВЕРШЁННЫЕ МОДЕЛИ» (с `margin-left: auto`) «отрывается» и уезжает к
 * правому краю в одиночестве.
 *
 * Первая версия этой правки (пункт 32) сворачивала всё в один вертикальный столбец — но
 * большинство целевых планшетов 7-дюймовые: у них в landscape вполне достаточно ширины, а вот
 * высота экрана в дефиците, и пять полноширинных строк подряд «съедали» слишком много места
 * (пункт 34). Поэтому вместо одной колонки — сетка 2×2 (участок/смена + текущая модель, затем
 * следующая модель + кнопка старта/завершения), и только кнопка «ЗАВЕРШЁННЫЕ МОДЕЛИ» отдельной
 * строкой на всю ширину — итого 3 строки вместо 5, при этом обе колонки используются.
 */
@media (max-width: 1024px) {
	.work-batch-panel {
		flex-direction: column;
		align-items: stretch;
		gap: 10px;
	}

	.work-batch-panel__blocks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px 16px;
		width: 100%;
	}

	.work-batch-panel__block {
		flex-basis: auto;
		min-width: 0;
		width: auto;
		border-left: none;
		padding: 0;
	}

	.work-batch-panel__block--shift,
	.work-batch-panel__block--model {
		flex-basis: auto;
		min-width: 0;
	}

	.work-batch-panel__block--action {
		flex-basis: auto;
		min-width: 0;
	}

	.work-batch-panel__actions {
		margin-left: 0;
		width: 100%;
	}

	.work-batch-panel__actions .pp-button {
		width: 100%;
	}
}
</style>
