<template>
	<div class="title-pill">
		<slot />
	</div>
</template>

<script>
export default {
	name: "TitlePill",
}
</script>

<style scoped>
.title-pill {
	background-color: #2d2d2d;
	color: #fff;
	border-radius: 6px;
	padding: 6px 14px;
	font-weight: 700;
	text-align: left;
}
</style>
