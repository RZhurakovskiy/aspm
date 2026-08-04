<template>
	<v-row dense>
		<v-col cols="1">
			<v-btn class="text-caption" text @click="$router.go(-1)">
				&lt;&lt; вернуться</v-btn
			>
		</v-col>

		<v-col cols="11" class="text-left pl-10 pt-2">
			<v-sheet
				class="white--text elevation-2 pl-2 mb-5"
				color="#2D2D2D"
				rounded="lg"
			>
				<h4>Список сотрудников</h4>
			</v-sheet>
		</v-col>
	</v-row>
</template>
