<template>
	<v-layout align-center justify-center>
		<v-flex xs12 sm8 md6>
			<v-card class="error-card">
				<v-card-title class="error-title"> 404 </v-card-title>
				<v-card-text class="error-text"> Страница не найдена. </v-card-text>
				<v-card-actions>
					<v-btn color="primary" to="/">На главную</v-btn>
				</v-card-actions>
			</v-card>
		</v-flex>
	</v-layout>
</template>

<script>
export default {
	name: 'Error404',
}
</script>

<style scoped>
.error-card {
	text-align: center;
	padding: 20px;
}

.error-title {
	font-size: 48px;
	font-weight: bold;
	margin-bottom: 20px;
}

.error-text {
	font-size: 24px;
	margin-bottom: 20px;
}
</style>
