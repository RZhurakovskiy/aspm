<template>
	<v-container
		class="d-flex flex-column align-center justify-center"
		style="height: 80vh"
	>
		<v-icon x-large color="red">mdi-lock</v-icon>
		<h2 class="mt-4">Доступ запрещён</h2>
		<p class="text-body-1 mt-2">У вас нет прав для просмотра этой страницы.</p>
		<v-btn color="primary" class="mt-4" @click="$router.push('/LayoutsList')">
			Вернуться на главную
		</v-btn>
	</v-container>
</template>

<script>
export default {
	name: 'AccessDenied',
}
</script>
