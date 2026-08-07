<template>
	<div v-if="visible" class="loading-indicator">
		<div class="loading-indicator__track">
			<div class="loading-indicator__bar" :style="{ width: fakeProgress + '%' }"></div>
		</div>
		<span class="loading-indicator__label">{{ label }} {{ Math.round(fakeProgress) }}%</span>
	</div>
</template>

<script>
/**
 * @fileoverview Лаконичный псевдо-прогресс-бар для состояний загрузки экрана `ProductionPanel`
 * (пункт 24 плана — замена статичного «…»/«Загрузка...» на анимированный индикатор с
 * процентами). Прогресс — **чистая имитация на фронте**, бэкенд не отдаёт реальный процент:
 * бар быстро добегает почти до 100%, дальше «подвисает» и ждёт, пока `active` не станет
 * `false` (реальные данные пришли), после чего быстро добегает до 100% и прячется.
 */
export default {
	/**
	 * @vue-component LoadingIndicator
	 * @description Анимированный бар загрузки с процентами (имитация, без реального прогресса)
	 */
	name: "LoadingIndicator",

	props: {
		/** @type {boolean} Идёт ли сейчас загрузка */
		active: {
			type: Boolean,
			default: false,
		},
		/** @type {string} Подпись перед процентами */
		label: {
			type: String,
			default: "Загрузка...",
		},
	},

	data() {
		return {
			/** @type {number} Текущее (имитационное) значение прогресса, 0..100 */
			fakeProgress: 0,
			/** @type {boolean} Показывать ли индикатор (остаётся видимым чуть дольше, чем
			 *   `active`, чтобы успеть доиграть анимацию до 100%) */
			visible: false,
			/** @type {number|null} ID интервала имитации прогресса */
			intervalId: null,
			/** @type {number|null} ID таймера скрытия после завершения */
			hideTimeoutId: null,
		}
	},

	watch: {
		active: {
			immediate: true,
			handler(isActive) {
				if (isActive) {
					this.startFakeProgress()
				} else {
					this.finishFakeProgress()
				}
			},
		},
	},

	beforeDestroy() {
		clearInterval(this.intervalId)
		clearTimeout(this.hideTimeoutId)
	},

	methods: {
		startFakeProgress() {
			clearTimeout(this.hideTimeoutId)
			this.visible = true
			this.fakeProgress = 0
			clearInterval(this.intervalId)
			this.intervalId = setInterval(() => {
				// Замедляющийся прирост — быстро в начале, почти останавливается у 90%,
				// дальше ждём реального завершения (active === false)
				const remaining = 90 - this.fakeProgress
				if (remaining <= 0) return
				this.fakeProgress += Math.max(0.5, remaining * 0.1)
			}, 120)
		},

		finishFakeProgress() {
			if (!this.visible) return
			clearInterval(this.intervalId)
			this.fakeProgress = 100
			this.hideTimeoutId = setTimeout(() => {
				this.visible = false
			}, 300)
		},
	},
}
</script>

<style scoped>
.loading-indicator {
	display: flex;
	align-items: center;
	gap: 10px;
}

.loading-indicator__track {
	flex: 1 1 160px;
	max-width: 220px;
	height: 6px;
	background: #e6e6e6;
	border-radius: 3px;
	overflow: hidden;
}

.loading-indicator__bar {
	height: 100%;
	background: #718896;
	border-radius: 3px;
	transition: width 0.15s ease;
}

.loading-indicator__label {
	font-size: 12px;
	color: #718896;
	white-space: nowrap;
}
</style>
