<template>
	<v-card class="pa-5 mt-10">
		<v-row dense>
			<v-col cols="2">
				<v-autocomplete
					outlined
					dense
					filled
					:items="localControlPoints"
					item-text="area_title"
					item-value="id"
					v-model="localAreaId"
					label="Участок"
				></v-autocomplete>
			</v-col>

			<v-col cols="9">
				<v-row class="ml-6">
					<v-col cols="5" xl="3" lg="5" class="d-flex">
						<label class="mt-2 mr-2">Дата с:</label>
						<CalendarLine v-model="localDateStart"></CalendarLine>
					</v-col>

					<v-col cols="5" xl="3" lg="5" class="d-flex">
						<label class="mt-2 mr-2">Дата по:</label>
						<CalendarLine v-model="localDateEnd"></CalendarLine>
					</v-col>
				</v-row>
			</v-col>
		</v-row>
		<v-row dense>
			<v-spacer></v-spacer>
			<v-col cols="8">
				<GraphicsTableScrap
					:areaID="localAreaId"
					:time_start="localDateStart"
					:time_end="localDateEnd"
					:number="layout_id"
					height="400px"
				></GraphicsTableScrap>
			</v-col>
			<v-spacer></v-spacer>
		</v-row>
	</v-card>
</template>

<script>
import CalendarLine from '@/components/CalendarLine.vue'
import GraphicsTableScrap from '@/components/tables/GraphicsTableScrap.vue'
export default {
	props: {
		control_points: {
			type: Array,
			default: () => [],
		},
		layout_id: {
			type: Number,
		},
		area_id1: {
			type: Number,
		},
		date_start1: {
			type: String,
		},
		date_end1: {
			type: String,
		},
	},
	components: {
		CalendarLine,
		GraphicsTableScrap,
	},
	data() {
		return {
			localControlPoints: this.control_points,
			localAreaId: this.area_id1,
			localDateStart: this.date_start1,
			localDateEnd: this.date_end1,
		}
	},
	watch: {
		control_points(newVal) {
			this.localControlPoints = newVal
		},
		localControlPoints(newVal) {
			this.$emit('update:control_points', newVal)
		},

		area_id1(newVal) {
			this.localAreaId = newVal
		},
		localAreaId(newVal) {
			this.$emit('update:area_id1', newVal)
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
