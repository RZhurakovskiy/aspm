<template>
	<v-data-table
		:headers="headers"
		:items="defects"
		:items-per-page="defects.length"
		class="elevation-1"
		hide-default-footer
	>
		<template v-slot:top>
			<v-toolbar flat>
				<v-toolbar-title class="text-caption">
					Справочник дефектов
				</v-toolbar-title>
				<v-spacer></v-spacer>
			</v-toolbar>
		</template>

		<template v-slot:[`item.actions`]="{ item }">
			<div class="d-flex justify-end">
				<v-icon class="mr-2" @click="editDefect(item)">mdi-pencil</v-icon>
				<v-icon @click="deleteDefect(item)">mdi-delete</v-icon>
			</div>
		</template>
	</v-data-table>
</template>

<script>
export default {
	name: 'DefectsTable',
	props: {
		defects: Array,
	},
	data() {
		return {
			headers: [
				{ text: 'Название дефекта', value: 'title', align: 'start' },
				{ text: 'Действия', value: 'actions', align: 'end' },
			],
		}
	},
	methods: {
		editDefect(item) {
			this.$emit('edit-defect', item)
		},
		deleteDefect(item) {
			this.$emit('delete-defect', item)
		},
	},
}
</script>
