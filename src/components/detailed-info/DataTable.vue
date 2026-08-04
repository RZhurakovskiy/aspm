<template>
	<v-data-table
		:headers="headers"
		:items="data"
		item-value="id"
		class="elevation-1"
		:items-per-page="data.length"
		hide-default-footer
	>
		<template v-slot:[`item.sum`]="{ item }">
			{{ item.sum }}
		</template>

		<template v-slot:[`item.action`]="{ item }">
			<v-btn
				:style="{ backgroundColor: accentBackground }"
				class="white--text"
				@click="openDialog(item.title)"
				>Пересмотр</v-btn
			>
		</template>
	</v-data-table>
</template>

<script>
export default {
	props: {
		headers: {
			type: Array,
			default: () => [],
		},
		data: {
			type: Array,
			default: () => [],
		},
		accentBackground: {
			type: String,
		},
	},
	data() {
		return {}
	},
	methods: {
		openDialog() {
			this.$emit('openDialog')
		},
	},
}
</script>
