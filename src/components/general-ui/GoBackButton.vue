<template>
	<button
		type="button"
		class="go-back-button"
		:class="{ 'mg-btn andon-control': $andonMgc }"
		id="tour-go-back-button"
		@click="$router.go(-1)"
	>
		&lt;&lt; Вернуться
	</button>
</template>

<script>
export default {
	name: "GoBackButton",
}
</script>

<style scoped>
.go-back-button {
	background: none;
	border: none;
	padding: 0;
	font-family: inherit;
	font-size: 0.75rem;
	color: rgba(0, 0, 0, 0.87);
	cursor: pointer;
	white-space: nowrap;
}

.go-back-button:hover {
	text-decoration: underline;
}
</style>
