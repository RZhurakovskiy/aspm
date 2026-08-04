<template>
	<div class="d-flex">
		<span class="text-caption mr-3 mt-3">Выбор участка</span>
		<v-autocomplete
			class="custom-autocomplete mr-2"
			:items="localLayoutsList"
			item-text="title"
			item-value="id"
			v-model="localSelectedLayout"
			return-object
			outlinded
			solo
			dense
			width="100"
		>
		</v-autocomplete>
		<span class="text-caption mr-3 mt-3">Выберите период дат:</span>
		<CalendarLine v-model="localDateStart" class="mr-2"></CalendarLine>
		<CalendarLine v-model="localDateEnd"></CalendarLine>
		<span class="text-caption ml-3 mt-3 filter-text"
			>(по умолчанию - последняя неделя)</span
		>
	</div>
</template>

<script>
import CalendarLine from '@/components/CalendarLine.vue'
export default {
	props: {
		layouts_list: {
			type: Array,
			default: () => [],
		},
		selectedLayout: {
			type: Object,
		},
		date_start: {
			type: String,
		},
		date_end: {
			type: String,
		},
	},
	components: {
		CalendarLine,
	},
	data() {
		return {
			localLayoutsList: this.layouts_list,
			localSelectedLayout: this.selectedLayout,
			localDateStart: this.date_start,
			localDateEnd: this.date_end,
		}
	},
	watch: {
		layouts_list(newVal) {
			this.localLayoutsList = newVal
		},
		localLayoutsList(newVal) {
			this.$emit('update:layouts_list', newVal)
		},

		selectedLayout(newVal) {
			this.localSelectedLayout = newVal
		},
		localSelectedLayout(newVal) {
			this.$emit('update:selectedLayout', newVal)
		},

		date_start(newVal) {
			this.localDateStart = newVal
		},
		localDateStart(newVal) {
			this.$emit('update:date_start', newVal)
		},

		date_end(newVal) {
			this.localDateEnd = newVal
		},
		localDateEnd(newVal) {
			this.$emit('update:date_end', newVal)
		},
	},
}
</script>
<style scoped>
.cursor-pointer {
	cursor: pointer;
}

.custom-autocomplete {
	max-width: 150px;
	margin: 0;
	height: 32px;
}

.filter-text {
	color: #999;
}
</style>
