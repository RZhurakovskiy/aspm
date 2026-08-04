<!-- расположение компонента /components/defects-administration/SearchTextField.vue -->

<template>
	<v-text-field
		v-model="searchQueryLocal"
		label="Поиск по первому символу"
		placeholder="Введите название"
		solo
		dense
		clearable
		style="max-width: 300px"
		class="mr-2"
	/>
</template>

<script>
import { mapActions } from 'vuex'
export default {
	name: 'SearchTextField',
	data() {
		return {
			searchQueryLocal: '',
		}
	},
	watch: {
		searchQueryLocal(newVal) {
			this.updateSearchTextField(newVal || '')
		},
	},
	methods: {
		...mapActions('getOneLevelDefects', ['updateSearchTextField']),
	},
}
</script>
