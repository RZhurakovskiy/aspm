<template>
	<div class="empty-state">
		<svg
			class="empty-state__icon"
			viewBox="0 0 48 48"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
		>
			<path
				d="M14 6H29L37 14V41C37 41.5523 36.5523 42 36 42H12C11.4477 42 11 41.5523 11 41V7C11 6.44772 11.4477 6 12 6H14Z"
				stroke="currentColor"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<path
				d="M29 6V13C29 13.5523 29.4477 14 30 14H37"
				stroke="currentColor"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<line
				x1="16"
				y1="23"
				x2="32"
				y2="23"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-dasharray="1 4.5"
			/>
			<line
				x1="16"
				y1="29"
				x2="32"
				y2="29"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-dasharray="1 4.5"
			/>
			<line
				x1="16"
				y1="35"
				x2="26"
				y2="35"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-dasharray="1 4.5"
			/>
		</svg>
		<div class="empty-state__message">{{ message }}</div>
	</div>
</template>

<script>
export default {
	name: "EmptyState",
	props: {
		message: {
			type: String,
			default: "Данные отсутствуют",
		},
	},
}
</script>

<style scoped>
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 12px;
	padding: 32px 16px;
	color: #8a8a8a;
}

.empty-state__icon {
	width: 48px;
	height: 48px;
	color: #b3b3b3;
}

.empty-state__message {
	font-size: 0.9rem;
	font-weight: 600;
	text-align: center;
}
</style>
