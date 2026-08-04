<template>
	<v-simple-table v-if="sortedWorkers.length > 0" class="text-subtitle-2 ma-5">
		<template v-slot:default>
			<thead>
				<tr>
					<th class="text-left">Фамилия</th>
					<th class="text-left">Имя</th>
					<th class="text-left">Отчество</th>
					<th class="text-left">Должность</th>
					<th class="text-left">Департамент</th>
					<th class="text-left">Действия</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="(item, index) in sortedWorkers" :key="item.id">
					<td class="text-left">{{ item.surname }}</td>
					<td class="text-left">{{ item.name }}</td>
					<td class="text-left">{{ item.patronymic }}</td>
					<td class="text-left">{{ item.job }}</td>
					<td class="text-left">{{ item.title }}</td>
					<td class="text-left">
						<div style="display: flex">
							<button
								@click="showDialogEditUsers(item.id, getOriginalIndex(item.id))"
							>
								<v-icon color="#000">mdi-account-edit</v-icon>
							</button>
							<button @click="deleteWorker(item.id)">
								<v-icon color="#000">mdi-delete</v-icon>
							</button>
						</div>
					</td>
				</tr>
			</tbody>
		</template>
	</v-simple-table>
</template>

<script>
export default {
	props: {
		workers_list: {
			type: Array,
			required: true,
		},
	},
	computed: {
		sortedWorkers() {
			return [...this.workers_list].sort((a, b) => {
				const surnameA = (a.surname || "").toLowerCase()
				const surnameB = (b.surname || "").toLowerCase()
				if (surnameA < surnameB) return -1
				if (surnameA > surnameB) return 1
				return 0
			})
		},
	},
	methods: {
		getOriginalIndex(id) {
			return this.workers_list.findIndex(worker => worker.id === id)
		},
		showDialogEditUsers(id) {
			const originalIndex = this.getOriginalIndex(id)
			this.$emit("edit-user", id, originalIndex)
		},
		deleteWorker(id) {
			this.$emit("delete-user", id)
		},
	},
}
</script>

<style scoped>
.cursor-pointer {
	cursor: pointer;
}

tbody tr:nth-of-type(even) {
	background-color: #fff;
}

tbody tr:nth-of-type(odd) {
	background-color: #e8e8e8;
}

tr:hover {
	background-color: #d0d0d0 !important;
}
</style>
