<template>
	<div class="text-center" style="margin-top: 100px">
		<h1>404</h1>
		<h2>Страница не найдена</h2>
		<p>Запрашиваемая вами страница не существует.</p>
		<router-link to="/LayoutsList/">На главную</router-link>
	</div>
</template>

<script>
export default {
	name: 'NotFound',
}
</script>
