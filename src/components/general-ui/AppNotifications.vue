<template>
	<div class="app-notifications" :style="{ zIndex: state.zIndex || undefined }">
		<div
			v-for="position in activePositions"
			:key="position"
			class="app-notifications__stack"
			:class="`app-notifications__stack--${position}`"
		>
			<transition-group name="app-notification" tag="div" class="app-notifications__list">
				<div
					v-for="item in itemsAt(position)"
					:key="item.id"
					class="app-notification"
					:class="`app-notification--${item.type}`"
					:style="item.style"
					:role="item.type === 'error' ? 'alert' : 'status'"
					@click="dismiss(item.id)"
				>
					<svg
						class="app-notification__icon"
						viewBox="0 0 24 24"
						width="22"
						height="22"
						aria-hidden="true"
					>
						<path v-if="item.type === 'success'" d="M5 12.5l4.5 4.5L19 7.5" />
						<path v-else-if="item.type === 'error'" d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
						<path v-else-if="item.type === 'warning'" d="M12 6v7M12 17v.5" />
						<path v-else d="M12 11v6M12 7v.5" />
					</svg>

					<div class="app-notification__body">
						<div v-if="item.title" class="app-notification__title">{{ item.title }}</div>
						<div class="app-notification__text">{{ item.message }}</div>
					</div>

					<button
						type="button"
						class="app-notification__close"
						aria-label="Закрыть"
						@click.stop="dismiss(item.id)"
					>
						<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
							<path d="M6 6l12 12M18 6L6 18" />
						</svg>
					</button>

					<span
						v-if="item.timeout > 0"
						class="app-notification__progress"
						:style="{ animationDuration: item.timeout + 'ms' }"
					></span>
				</div>
			</transition-group>
		</div>
	</div>
</template>

<script>
import { notify, NOTIFY_POSITIONS } from "@/utils/notify"

/**
 * Контейнер уведомлений: подключается один раз в App.vue и показывает всё, что отправлено через
 * notify (this.$notify / this.$toast). Только CSS, без Vuetify и сторонних библиотек.
 */
export default {
	name: "AppNotifications",
	data() {
		return { state: notify.state }
	},
	computed: {
		activePositions() {
			return NOTIFY_POSITIONS.filter(position => this.itemsAt(position).length)
		},
	},
	methods: {
		itemsAt(position) {
			return this.state.items.filter(item => item.position === position)
		},
		dismiss(id) {
			notify.dismiss(id)
		},
	},
}
</script>

<style scoped>
.app-notifications {
	/* z-index выставляется из общего счётчика оверлеев (см. utils/notify.js) */
	position: fixed;
	inset: 0;
	pointer-events: none;
}

.app-notifications__stack {
	position: fixed;
	display: flex;
	width: min(380px, calc(100vw - 24px));
	padding: 12px;
	box-sizing: content-box;
}
.app-notifications__list {
	display: flex;
	flex-direction: column;
	gap: 8px;
	width: 100%;
}

.app-notifications__stack--top-left { top: 0; left: 0; }
.app-notifications__stack--top-center { top: 0; left: 50%; transform: translateX(-50%); }
.app-notifications__stack--top-right { top: 0; right: 0; }
.app-notifications__stack--bottom-left { bottom: 0; left: 0; }
.app-notifications__stack--bottom-center { bottom: 0; left: 50%; transform: translateX(-50%); }
.app-notifications__stack--bottom-right { bottom: 0; right: 0; }
.app-notifications__stack--bottom-left .app-notifications__list,
.app-notifications__stack--bottom-center .app-notifications__list,
.app-notifications__stack--bottom-right .app-notifications__list {
	justify-content: flex-end;
}

/* Цвета по типу; переопределяются на конкретном уведомлении через --notify-bg / --notify-color */
.app-notification {
	--notify-bg-default: #455a64;
	--notify-color-default: #ffffff;

	position: relative;
	display: flex;
	align-items: center;
	gap: 12px;
	box-sizing: border-box;
	width: 100%;
	padding: 12px 12px 14px 14px;
	border-radius: 6px;
	background: var(--notify-bg, var(--notify-bg-default));
	color: var(--notify-color, var(--notify-color-default));
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
	font-family: "Inter", sans-serif;
	font-size: 14px;
	line-height: 1.35;
	text-align: left;
	cursor: pointer;
	overflow: hidden;
	pointer-events: auto;
}
.app-notification--success { --notify-bg-default: #2e7d32; }
.app-notification--error { --notify-bg-default: #c62828; }
.app-notification--warning { --notify-bg-default: #b45309; }
.app-notification--info { --notify-bg-default: #455a64; }

.app-notification__icon {
	flex: none;
	fill: none;
	stroke: currentColor;
	stroke-width: 2.4;
	stroke-linecap: round;
	stroke-linejoin: round;
}
.app-notification__body {
	flex: 1 1 auto;
	min-width: 0;
	overflow-wrap: anywhere;
}
.app-notification__title {
	font-weight: 700;
	margin-bottom: 2px;
}
.app-notification__close {
	flex: none;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 32px;
	height: 32px;
	margin: -4px -4px -4px 0;
	padding: 0;
	border: none;
	border-radius: 4px;
	background: transparent;
	color: inherit;
	opacity: 0.85;
	cursor: pointer;
}
.app-notification__close svg {
	fill: none;
	stroke: currentColor;
	stroke-width: 2.4;
	stroke-linecap: round;
}

/* Полоска оставшегося времени: анимируется только transform, без перерисовки */
.app-notification__progress {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	height: 3px;
	background: currentColor;
	opacity: 0.45;
	transform-origin: left center;
	animation-name: app-notification-progress;
	animation-timing-function: linear;
	animation-fill-mode: forwards;
}
@keyframes app-notification-progress {
	from { transform: scaleX(1); }
	to { transform: scaleX(0); }
}

.app-notification-enter-active,
.app-notification-leave-active {
	transition: opacity 0.18s ease, transform 0.18s ease;
}
.app-notification-enter,
.app-notification-leave-to {
	opacity: 0;
	transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
	.app-notification-enter-active,
	.app-notification-leave-active {
		transition: none;
	}
	.app-notification__progress {
		animation: none;
	}
}
</style>
