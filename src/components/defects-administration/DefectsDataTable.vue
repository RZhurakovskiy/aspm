<template>
	<div>
		<table class="defects-table elevation-1 mb-2">
			<thead>
				<tr>
					<th class="text-center" style="width: 1%"></th>
					<th>Дефекты первого уровня</th>
				</tr>
			</thead>
			<tbody v-for="item in getPaginatedData" :key="item.id">
				<template>
					<tr class="row-main">
						<td class="text-center">
							<v-icon @click="toggleExpand(item)" small>
								{{
									isExpanded(item.id) ? 'mdi-chevron-up' : 'mdi-chevron-down'
								}}
							</v-icon>
						</td>
						<td>
							<div class="d-flex justify-space-between align-center">
								<span>{{ item.title }}</span>
								<div v-if="getFlagDefectsAdmin">
									<v-icon
										small
										class="mr-2"
										@click.stop="editDefectFirstLevel(item)"
										>mdi-pencil</v-icon
									>
									<v-icon
										small
										class="mr-2"
										@click.stop="deleteDefectFirstLevel(item)"
										>mdi-delete</v-icon
									>
								</div>
							</div>
						</td>
					</tr>
					<tr v-if="isExpanded(item.id)" class="row-expanded">
						<td :colspan="3">
							<v-card class="px-4">
								<div
									class="second-level-header mb-2 d-flex justify-space-between align-center"
								>
									<span>Дефекты второго уровня</span>
									<v-btn
										v-if="getFlagDefectsAdmin"
										small
										color="#2d2d2d"
										class="white--text"
										@click="addSecondLevelDefect(item)"
										>Добавить дефект второго уровня</v-btn
									>
								</div>

								<template v-if="getSecondLevelDefectsData.length > 0">
									<div
										v-for="defect in getSecondLevelDefectsData"
										:key="defect.id"
									>
										<div class="d-flex justify-space-between">
											<span>- {{ defect.title }}</span>
											<div>
												<v-icon
													v-if="getFlagDefectsAdmin"
													small
													class="mr-2"
													@click="editDefectSecondLevel(defect, item)"
													>mdi-pencil</v-icon
												>

												<v-icon
													v-if="getFlagDefectsAdmin"
													small
													class="mr-2"
													@click="deleteDefectSecondLevel(defect, item)"
													>mdi-delete</v-icon
												>
											</div>
										</div>
										<v-divider class="mt-2 mb-2"></v-divider>
									</div>
								</template>
								<template v-else>
									<div class="text-center py-4">
										Нет дефектов второго уровня
									</div>
								</template>
							</v-card>
						</td>
					</tr>
				</template>
			</tbody>
			<tbody v-if="getPaginatedData.length === 0">
				<tr>
					<td :colspan="3" class="text-center py-4">
						Нет данных для отображения
					</td>
				</tr>
			</tbody>
		</table>

		<v-pagination
			v-if="getFilteredOneLevelDefectsData.length > 0"
			v-model="currentPage"
			:length="getTotalPages"
			color="#2d2d2d"
		></v-pagination>
	</div>
</template>

<script>
import { mapActions, mapGetters } from 'vuex'

export default {
	name: 'DefectsDataTable',
	data() {
		return {
			expanded: [],
			selectedDefects: {},
		}
	},

	computed: {
		...mapGetters('getSecondLevelDefects', ['getSecondLevelDefectsData']),
		...mapGetters('getOneLevelDefects', [
			'getFilteredOneLevelDefectsData',
			'getPaginatedData',
			'getCurrentPage',
			'getTotalPages',
		]),
		...mapGetters('stateModalWindow', ['getStateWindow']),
		...mapGetters('auth', ['getFlagDefectsAdmin']),
		currentPage: {
			get() {
				return this.getCurrentPage
			},
			set(value) {
				this.setCurrentPage(value)
			},
		},
	},

	watch: {
		getCurrentPage(newPage, oldPage) {
			if (newPage !== oldPage) {
				this.expanded = []
			}
		},
	},

	methods: {
		...mapActions('getOneLevelDefects', ['setCurrentPage']),

		toggleExpand(item) {
			const itemId = item.id
			const isCurrentlyExpanded = this.isExpanded(itemId)

			if (isCurrentlyExpanded) {
				this.expanded = this.expanded.filter(id => id !== itemId)
			} else {
				this.expanded = [itemId]
				const payload = {
					id1lvl: item.id,
				}
				this.$store.dispatch(
					'getSecondLevelDefects/fetchSecondLevelDefects',
					payload
				)
			}
		},

		isExpanded(itemId) {
			return this.expanded.includes(itemId)
		},

		onCheckboxChange(parentId, childId) {
			this.$nextTick(() => {
				if (!this.selectedDefects[parentId]) {
					this.selectedDefects[parentId] = []
				}
			})
		},

		editDefectFirstLevel(item) {
			this.$store.dispatch('stateModalWindow/setCurrentEditItem', item)
			this.$store.dispatch(
				'stateModalWindow/toggleModalEditOneLevelDefect'
			)
		},

		async deleteDefectFirstLevel(item) {
			this.$store.dispatch('systemLoader/updateProgress', 33)
			this.$store.dispatch('systemLoader/showLoader', {
				title: 'Удаление дефекта',
				subtitle: 'Обработка запроса...',
				showProgress: true,
			})

			try {
				this.$store.dispatch('systemLoader/updateProgress', 57)

				await this.$store.dispatch(
					'deleteOneLevelDefect/fetchDeleteOneLevelDefect',
					item
				)
				this.$store.dispatch('systemLoader/updateProgress', 87)

				await this.$store.dispatch('getOneLevelDefects/fetchDefectsOneLevel')

				this.$toast.success('Успешное удаление дефекта первого уровня')
			} catch (error) {
				this.$toast.error('Ошибка при удалении дефекта первого уровня')
			} finally {
				this.$store.dispatch('systemLoader/updateProgress', 100)
				this.$store.dispatch('systemLoader/hideLoader')
			}
		},

		addSecondLevelDefect(item) {
			this.$store.dispatch('stateModalWindow/toggleModalAddSecondDefect')
			this.$store.dispatch('stateModalWindow/setCurrentEditItem', item)
		},

		editDefectSecondLevel(defect, item) {
			this.$store.dispatch('stateModalWindow/toggleModalEdit')
			this.$store.dispatch(
				'stateModalWindow/setCurrentEditItemSecondLevelDefect',
				defect
			)
			this.$store.dispatch('stateModalWindow/setCurrentEditItem', item)
		},

		async deleteDefectSecondLevel(defect, item) {
			this.$store.dispatch('systemLoader/updateProgress', 33)
			this.$store.dispatch('systemLoader/showLoader', {
				title: 'Удаление дефекта',
				subtitle: 'Обработка запроса...',
				showProgress: true,
			})

			try {
				this.$store.dispatch('systemLoader/updateProgress', 57)

				await this.$store.dispatch(
					'deleteDefectSecondLevel/fetchDeleteSecondLevelDefect',
					defect
				)
				this.$store.dispatch('systemLoader/updateProgress', 87)

				this.$toast.success('Успешное удаление дефекта второго уровня')
			} catch (error) {
				this.$toast.error('Ошибка при удалении дефекта второго уровня')
			} finally {
				const payload = {
					id1lvl: item.id,
				}
				this.$store.dispatch(
					'getSecondLevelDefects/fetchSecondLevelDefects',
					payload
				)
				this.$store.dispatch('systemLoader/updateProgress', 100)
				this.$store.dispatch('systemLoader/hideLoader')
			}
		},
	},
}
</script>

<style scoped>
.defects-table {
	width: 100%;
	border-collapse: collapse;
	background: #fff;
	border-radius: 4px;
	overflow: hidden;
	box-shadow: 0 2px 4px -1px rgba(0, 0, 0, 0.2), 0 4px 5px 0 rgba(0, 0, 0, 0.14),
		0 1px 10px 0 rgba(0, 0, 0, 0.12);
}

.defects-table th,
.defects-table td {
	padding: 12px 16px;
	text-align: left;
	border-bottom: 1px solid rgba(0, 0, 0, 0.12);
}

.defects-table th {
	font-weight: 500;
	color: rgba(0, 0, 0, 0.87);
}

.defects-table .row-expanded td {
	background-color: #fafafa;
	line-height: 2rem;
}

.gap-2 {
	gap: 0.5rem;
}

.mb-2 {
	margin-bottom: 8px;
}

.second-level-header {
	text-align: left;
	padding-top: 8px;
	padding-bottom: 4px;
}

.second-level-header h4 {
	margin: 0;
	font-size: 16px;
	font-weight: 500;
	color: rgba(0, 0, 0, 0.87);
}
</style>
