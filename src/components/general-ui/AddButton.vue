<template>
	<button type="button" class="add-button" :class="{ 'mg-btn andon-control': $andonMgc }" @click="$emit('click')">
		<span class="add-button__label">{{ label }}</span>
		<span class="add-button__icon" :class="{ 'add-button__icon--mgc': $andonMgc }" aria-hidden="true">
			<mg-icon v-if="$andonMgc" name="plus" />
		</span>
	</button>
</template>

<script>
export default {
	name: "AddButton",
	props: {
		label: {
			type: String,
			default: "",
		},
	},
}
</script>

<style scoped>
.add-button {
	display: inline-flex;
	align-items: center;
	gap: 12px;
	padding: 10px 18px;
	border: none;
	border-radius: 999px;
	background: #fff;
	color: #2d2d2d;
	font-family: inherit;
	font-size: 0.95rem;
	font-weight: 600;
	text-transform: uppercase;
	white-space: nowrap;
	cursor: pointer;
}

.add-button__icon {
	position: relative;
	width: 26px;
	height: 26px;
	border-radius: 50%;
	background: #eceff1;
	flex: none;
}

.add-button__icon::before,
.add-button__icon::after {
	content: "";
	position: absolute;
	top: 50%;
	left: 50%;
	background: #2d2d2d;
	transform: translate(-50%, -50%);
}

.add-button__icon::before {
	width: 12px;
	height: 2px;
}

.add-button__icon::after {
	width: 2px;
	height: 12px;
}
.add-button__icon--mgc::before,
.add-button__icon--mgc::after {
	content: none;
}
.add-button__icon--mgc .mg-ic {
	width: 18px;
	height: 18px;
	margin: 4px;
	stroke-linecap: square;
	stroke-width: 2.67;
}
</style>
