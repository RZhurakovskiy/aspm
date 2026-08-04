<template>
	<div id="tour-close-shift-button">
		<v-btn
			color="#F44336"
			large
			class="white--text ml-10 btn-data"
			@click="logOut()"
			>завершить смену
		</v-btn>
	</div>
</template>

<script>
export default {
	name: 'ShiftExit',

	data() {
		return {}
	},

	mounted() {},

	methods: {
		logOut() {
			this.$emit('logOut')
		},
	},
}
</script>

<style scoped>
.radiowave .btn-data {
	display: flex;
	align-items: center;
	justify-content: center;
	background: #337ab7;
	border: 12px solid #bfe2ff;
}
.radiowave .btn-text {
	color: #fff;
	font-size: 20px;
}
.radiowave .wave {
	border: 4px solid #bfe2ff;
	position: absolute;
	animation: radio 4s linear infinite;
	z-index: -1;
	pointer-events: none;
}
.radiowave .wave:nth-of-type(2) {
	animation-delay: 1s;
}
.radiowave .wave:nth-of-type(3) {
	animation-delay: 2s;
}
.radiowave .wave:nth-of-type(4) {
	animation-delay: 3s;
}
.radiowave:hover .wave {
	animation-play-state: paused;
}
@keyframes radio {
	0% {
		width: 0;
		height: 0;
	}
	30% {
		opacity: 0.8;
	}
	80% {
		opacity: 0.6;
	}
	100% {
		width: 160vw;
		height: 160vw;
		opacity: 0;
	}
}
</style>
