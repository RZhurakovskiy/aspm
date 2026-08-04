<template>
	<v-card height="400px">
		<v-simple-table height="400px">
			<thead>
				<tr>
					<th class="text-center">Дата</th>
					<th class="text-center">Модель</th>
					<th class="text-center">Артикль</th>
					<th class="text-center">Всего продукции</th>
					<th class="text-center">SCRAP</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="(item, index) of table_data" :key="index">
					<template>
						<td>{{ new Date(item.date).toLocaleDateString("ru") }}</td>
						<td>{{ item.model }}</td>
						<td>{{ item.article }}</td>
						<td>{{ item.all }}</td>
						<td>{{ item.scrap }}</td>
					</template>
				</tr>
			</tbody>
		</v-simple-table>
	</v-card>
</template>

<script>
import { httpServer } from "@/api/httpClient"

export default {
	props: ["areaID", "time_start", "time_end", "number"],
	data() {
		return {
			table_data: [],
		}
	},
	watch: {
		areaID() {
			this.getTimersByArea(this.areaID)
		},
		time_start() {
			this.getTimersByArea(this.areaID)
		},
		time_end() {
			this.getTimersByArea(this.areaID)
		},
	},
	mounted() {
		this.getTimersByArea(this.areaID)
	},
	methods: {
		getTimersByArea(id) {
			httpServer
				.post(
					"/ControlList/Graphics_table_scrap ",
					{
						area: id,
						time_start: this.time_start,
						time_end: this.time_end,
						department: this.number,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.table_data = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
	},
}
</script>
