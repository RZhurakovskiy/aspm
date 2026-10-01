<template>
	<!-- Jss: лоадер в фирменном виде Jss (тот же, что при переходах между экранами) -->
	<JssGlobalLoader
		v-if="isLoading && isJssLocation"
		:is-loading="isLoading"
		:title="title"
		:subtitle="subtitle"
		:progress="showProgress ? progress : 0"
		logo-theme="dark"
		:style="zIndex ? { zIndex } : null"
	/>
	<div
		v-else-if="isLoading"
		class="industrial-preloader"
		:style="zIndex ? { zIndex } : null"
	>
		<div class="preloader-overlay">
			<div class="loading-panel">
				<!-- Спиннер -->
				<div class="spinner-container">
					<div class="spinner-ring">
						<div class="spinner-ring-inner"></div>
					</div>
					<div class="spinner-dots">
						<div class="dot"></div>
						<div class="dot"></div>
						<div class="dot"></div>
					</div>
				</div>

				<!-- Текст загрузки -->
				<div class="loading-text">
					<span class="loading-title">{{ title || 'Загрузка...' }}</span>
					<span v-if="subtitle" class="loading-subtitle">{{ subtitle }}</span>
				</div>

				<!-- Прогресс бар -->
				<div v-if="showProgress" class="progress-container">
					<div class="progress-bar">
						<div class="progress-fill" :style="{ width: progress + '%' }"></div>
					</div>
					<span class="progress-text">{{ progress }}%</span>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import { BASE_LOCATION } from '@/config/appEnv'
import { getNextOverlayZIndex } from '@/utils/overlayZIndex'
import JssGlobalLoader from '@/components/LoaderGromalJss/JssGlobalLoader.vue'

export default {
	name: 'IndustrialPreloader',
	components: { JssGlobalLoader },
	data() {
		return {
			// z-index из общего счётчика оверлеев: лоадер, показанный при открытом диалоге
			// (например, при сохранении), должен оказаться выше диалога, а не под ним
			zIndex: null,
		}
	},
	props: {
		isLoading: {
			type: Boolean,
			default: false,
		},
		title: {
			type: String,
			default: 'Загрузка...',
		},
		subtitle: {
			type: String,
			default: '',
		},
		showProgress: {
			type: Boolean,
			default: false,
		},
		progress: {
			type: Number,
			default: 0,
			validator: value => value >= 0 && value <= 100,
		},
	},
	computed: {
		isJssLocation() {
			return BASE_LOCATION === 'Jss'
		},
	},
	watch: {
		isLoading: {
			immediate: true,
			handler(value) {
				if (value) this.zIndex = getNextOverlayZIndex()
			},
		},
	},
}
</script>

<style scoped>
.industrial-preloader {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	z-index: 9999;
	pointer-events: all;
}

.preloader-overlay {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background: #ffffff60;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 20px;
	box-sizing: border-box;
}

.loading-panel {
	width: 320px;
	max-width: 100%;
	padding: 30px;
	background: #f5f5f5;
	border-radius: 12px;
	box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 20px;
	border: 1px solid #e0e0e0;
}

.spinner-container {
	position: relative;
}

.spinner-ring {
	width: 60px;
	height: 60px;
	border: 3px solid #e0e0e0;
	border-top: 3px solid #333;
	border-radius: 50%;
	animation: spin 1.5s linear infinite;
	position: relative;
}

.spinner-ring-inner {
	position: absolute;
	top: 6px;
	left: 6px;
	width: 42px;
	height: 42px;
	border: 2px solid #e0e0e0;
	border-top: 2px solid #333;
	border-radius: 50%;
	animation: spin 1s linear infinite reverse;
}

.spinner-dots {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	display: flex;
	gap: 4px;
}

.dot {
	width: 6px;
	height: 6px;
	background: #333;
	border-radius: 50%;
	animation: pulse 1.4s ease-in-out infinite both;
}

.dot:nth-child(1) {
	animation-delay: -0.32s;
}
.dot:nth-child(2) {
	animation-delay: -0.16s;
}
.dot:nth-child(3) {
	animation-delay: 0s;
}

.loading-text {
	text-align: center;
}

.loading-title {
	display: block;
	font-size: 18px;
	font-weight: 600;
	color: #333;
	margin-bottom: 6px;
}

.loading-subtitle {
	display: block;
	font-size: 14px;
	color: #666;
	font-weight: 400;
}

.progress-container {
	width: 100%;
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.progress-bar {
	width: 100%;
	height: 10px;
	background: #e0e0e0;
	border-radius: 5px;
	overflow: hidden;
	position: relative;
}

.progress-fill {
	height: 100%;
	background: #718896;
	border-radius: 5px;
	transition: width 0.3s ease;
}

.progress-text {
	font-size: 12px;
	color: #666;
	font-weight: 600;
	text-align: right;
}

@keyframes spin {
	0% {
		transform: rotate(0deg);
	}
	100% {
		transform: rotate(360deg);
	}
}

@keyframes pulse {
	0%,
	80%,
	100% {
		transform: scale(0.8);
		opacity: 0.6;
	}
	40% {
		transform: scale(1.3);
		opacity: 1;
	}
}

@media (max-width: 768px) {
	.loading-panel {
		width: 100%;
		padding: 24px;
	}
}
</style>
