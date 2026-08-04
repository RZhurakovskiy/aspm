<template>
	<v-card v-if="showListDefectsArea[index].value" class="pa-4">
		<div class="d-flex align-center justify-end mb-4">
			<template v-if="!isShowSettings">
				<v-btn color="#718896" class="white--text mr-2" @click="enterTop16Mode">
					Выбрать топ 16 дефектов
				</v-btn>

				<v-btn color="#2d2d2d" class="white--text" @click="enterNormalMode">
					Настроить отображение дефектов
				</v-btn>
			</template>

			<template v-else>
				<v-btn
					class="white--text mr-2"
					color="#718895"
					@click="saveSettings"
					:loading="isSaving"
				>
					Сохранить
				</v-btn>
				<v-btn class="white--text" color="#8B8B8B" @click="cancelSettings">
					Отменить
				</v-btn>
			</template>
		</div>

		<div class="mb-4 mr-2 text-right" v-if="isShowSettings && isTop16Mode">
			<v-chip
				class="mb-4 mr-2 font-weight-medium"
				:color="selectedTop16Count >= 16 ? 'success' : 'grey'"
				text-color="white"
			>
				<v-icon v-if="selectedTop16Count >= 16" left small>
					mdi-check-bold
				</v-icon>
				<span>Выбрано: {{ selectedTop16Count }} / 16 </span>
				<v-icon @click="clearAllTop16Selections" small class="ml-2"
					>mdi-close</v-icon
				>
			</v-chip>
		</div>

		<div v-if="isShowSettings && !isTop16Mode" class="mb-4">
			<div class="d-flex align-center mb-2">
				<v-checkbox
					:input-value="allTopDefectsSelected"
					color="#2d2d2d"
					hide-details
					@click="toggleAllDefects"
				/>
				<span class="mt-5 ml-2">
					{{
						allTopDefectsSelected
							? "Отменить выбор всех дефектов 1-го уровня"
							: "Выбрать все дефекты 1-го уровня"
					}}
				</span>
			</div>
		</div>

		<template v-if="!isShowSettings && filteredDefects.length === 0">
			<div class="text-center mt-4 grey--text">
				Настройте дефекты для отображения
			</div>
		</template>

		<template v-else>
			<v-divider></v-divider>
			<ul class="defects-list">
				<li v-for="(defect, idx) in filteredDefects" :key="defect.id || idx">
					<div class="d-flex align-center justify-space-between mb-1">
						<div class="d-flex align-center">
							<v-checkbox
								v-if="isShowSettings && !isTop16Mode"
								:input-value="defect.status"
								hide-details
								color="#2d2d2d"
								class="mr-2"
								@click="toggleParentDefect(defect)"
							/>

							<div class="mt-4 d-flex align-center flex-wrap">
								<v-icon
									v-if="defect.defects2lvl !== undefined"
									@click="defect.expanded = !defect.expanded"
									text
									class="mr-2"
									:style="{
										transform: defect.expanded
											? 'rotate(0deg)'
											: 'rotate(180deg)',
										transition: 'transform 0.3s',
									}"
									small
								>
									mdi-triangle
								</v-icon>

								<v-chip
									v-if="defect.status_top"
									small
									color="#718896"
									text-color="white"
									class="mr-2"
								>
									топ 16
								</v-chip>

								<span>{{ defect.title }}</span>

								<v-chip
									v-if="
										isShowSettings && isTop16Mode && hasTop16Children(defect)
									"
									small
									color="#FFA726"
									text-color="white"
									class="ml-2"
								>
									Есть дефекты 2 уровня для топ 16
								</v-chip>
							</div>
						</div>

						<!-- <div
							v-if="isShowSettings && isTop16Mode && defect.status"
							class="d-flex align-center"
						>
							<span class="mr-2 mt-4">{{
								defect.status_top ? 'отменить выбор' : 'выбор топ 16'
							}}</span>
							<v-checkbox
								:input-value="defect.status_top"
								:disabled="!defect.status_top && selectedTop16Count >= 16"
								hide-details
								color="#EA0101"
								@click="toggleTop16Item(defect)"
							/>
						</div> -->
					</div>
					<v-divider class="mt-2"></v-divider>

					<ul
						v-if="defect.expanded && defect.defects2lvl !== undefined"
						class="defects-list ml-4"
					>
						<template v-if="isShowSettings && !isTop16Mode">
							<li class="d-flex align-center mb-2">
								<v-checkbox
									:input-value="areAllChildrenSelected(defect)"
									:disabled="defect.defects2lvl.length === 0"
									hide-details
									class="mr-2"
									color="#2d2d2d"
									@click="toggleAllChildren(defect)"
								/>
								<span class="mt-5">
									{{
										areAllChildrenSelected(defect)
											? "Отменить выбор всех дефектов 2-го уровня"
											: "Выбрать все дефекты 2-го уровня"
									}}
								</span>
							</li>
							<v-divider class="mt-2"></v-divider>
						</template>

						<template
							v-if="defect.defects2lvl && defect.defects2lvl.length > 0"
						>
							<template v-if="!isShowSettings">
								<template v-if="defect.defects2lvl.some(child => child.status)">
									<li
										v-for="(childDefect, childIdx) in defect.defects2lvl.filter(
											c => c.status
										)"
										:key="childDefect.id || `${defect.id}-${childIdx}`"
										class="mb-1"
									>
										<div class="d-flex align-center">
											<v-chip
												v-if="childDefect.status_top"
												small
												color="#718896"
												text-color="white"
												class="ml-5 mt-5"
											>
												топ 16
											</v-chip>
											<span class="ml-4 mt-4">{{ childDefect.title }}</span>
										</div>
										<v-divider class="mt-2"></v-divider>
									</li>
								</template>
								<template v-else>
									<li class="mb-1">
										<span class="ml-4 mt-4 grey--text">
											Дефекты второго уровня не выбраны
										</span>
									</li>
								</template>
							</template>

							<template v-else>
								<template v-if="getChildDefectsForDisplay(defect).length > 0">
									<li
										v-for="(childDefect, childIdx) in getChildDefectsForDisplay(
											defect
										)"
										:key="childDefect.id || `${defect.id}-${childIdx}`"
										class="mb-1"
									>
										<div class="d-flex align-center justify-space-between">
											<div class="d-flex align-center">
												<v-checkbox
													v-if="!isTop16Mode"
													:input-value="childDefect.status"
													hide-details
													color="#2d2d2d"
													class="mr-2"
													@click="toggleChildDefect(defect, childDefect)"
												/>
												<div class="d-flex align-center">
													<div
														v-if="isTop16Mode && childDefect.status"
														class="d-flex align-center"
													>
														<span class="mr-2 mt-4">{{
															childDefect.status_top
																? "Отменить выбор"
																: "Выбор топ 16"
														}}</span>
														<v-checkbox
															:input-value="childDefect.status_top"
															:disabled="
																!childDefect.status_top &&
																selectedTop16Count >= 16
															"
															hide-details
															color="#EA0101"
															@click="toggleTop16Item(childDefect)"
														/>
													</div>
													<v-divider
														vertical
														class="mt-5 mr-2 ml-2"
													></v-divider>
													<span class="ml-4 mt-4">{{ childDefect.title }}</span>
													<v-chip
														v-if="childDefect.status_top"
														small
														color="#718896"
														text-color="white"
														class="ml-5 mt-5"
													>
														топ 16
													</v-chip>
												</div>
											</div>
										</div>
										<v-divider class="mt-2"></v-divider>
									</li>
								</template>

								<template v-else>
									<li class="mb-1">
										<span class="ml-4 mt-4 grey--text">
											Нет активных дефектов второго уровня
										</span>
									</li>
									<v-divider></v-divider>
								</template>
							</template>
						</template>

						<template v-else>
							<li class="mb-2 mt-2">
								<span class="ml-4 mt-4"
									>Дефекты второго уровня отсутствуют</span
								>
							</li>
							<v-divider></v-divider>
						</template>
					</ul>
				</li>
			</ul>
		</template>

		<SystemPreloader
			:is-loading="getLoading"
			title="Загрузка дефектов"
			subtitle="Получение данных..."
			:show-progress="getShowProgress"
			:progress="getLoadingProgress"
		/>
	</v-card>
</template>

<script>
import SystemPreloader from "@/components/common/SystemPreloaderApp.vue"
import { mapGetters } from "vuex"

export default {
	name: "DefectsCard",
	components: {
		SystemPreloader,
	},
	props: {
		showListDefectsArea: { type: Array, required: true },
		index: { type: Number, required: true },
		activePointId: { type: Number, default: null },
	},
	data() {
		return {
			isShowSettings: false,
			isSaving: false,
			isTop16Mode: false,
		}
	},
	computed: {
		...mapGetters("getDefectsArea", [
			"getAreaDefectsData",
			"getLoading",
			"getShowProgress",
			"getLoadingProgress",
		]),

		selectDefect() {
			return (
				this.getAreaDefectsData.length > 0 &&
				this.getAreaDefectsData.some(defect => defect.status)
			)
		},

		allTopDefectsSelected() {
			return (
				this.getAreaDefectsData.length > 0 &&
				this.getAreaDefectsData.every(defect => defect.status)
			)
		},

		filteredDefects() {
			if (this.isShowSettings) {
				if (this.isTop16Mode) {
					return this.getAreaDefectsData.filter(defect => defect.status)
				}
				return this.getAreaDefectsData
			}
			return this.getAreaDefectsData.filter(defect => defect.status)
		},

		selectedTop16Count() {
			let count = 0
			this.getAreaDefectsData.forEach(defect => {
				if (defect.status_top) count++
				if (defect.defects2lvl) {
					count += defect.defects2lvl.filter(c => c.status_top).length
				}
			})
			return count
		},
	},
	methods: {
		hasTop16Children(defect) {
			return (
				defect.defects2lvl && defect.defects2lvl.some(child => child.status_top)
			)
		},
		clearAllTop16Selections() {
			this.getAreaDefectsData.forEach(defect => {
				defect.status_top = false
				if (defect.defects2lvl) {
					defect.defects2lvl.forEach(child => {
						child.status_top = false
					})
				}
			})
		},
		getChildDefectsForDisplay(parentDefect) {
			if (this.isTop16Mode) {
				return parentDefect.defects2lvl?.filter(child => child.status) || []
			}
			return parentDefect.defects2lvl || []
		},

		areAllChildrenSelected(defect) {
			return (
				defect.defects2lvl &&
				defect.defects2lvl.length > 0 &&
				defect.defects2lvl.every(child => child.status)
			)
		},

		hasAnyChildSelected(defect) {
			return (
				defect.defects2lvl &&
				defect.defects2lvl.length > 0 &&
				defect.defects2lvl.some(child => child.status)
			)
		},

		toggleParentDefect(defect) {
			defect.status = !defect.status

			if (defect.defects2lvl) {
				defect.defects2lvl.forEach(child => {
					child.status = defect.status
					if (!defect.status) {
						child.status_top = false
					}
				})
			}

			if (!defect.status) {
				defect.status_top = false
			}
		},

		toggleChildDefect(parent, child) {
			child.status = !child.status
			if (!child.status) {
				child.status_top = false
			}
			this.updateParentFromChildren(parent)
		},

		updateParentFromChildren(defect) {
			defect.status = this.hasAnyChildSelected(defect)
		},

		resetExpansionStates() {
			this.getAreaDefectsData.forEach(defect => {
				defect.expanded = false
			})
		},

		enterTop16Mode() {
			if (!this.selectDefect) {
				this.$toast.warning(
					"Для выбора топ-16 дефектов выберите дефект(ы) 1-го уровня в настройках."
				)
				return
			}

			this.isTop16Mode = true
			this.isShowSettings = true
			this.resetExpansionStates()

			this.$store.dispatch(
				"getDefectsArea/fetchDefectsArea",
				this.activePointId
			)
		},

		enterNormalMode() {
			this.isTop16Mode = false
			this.isShowSettings = true
			this.resetExpansionStates()
		},

		async saveSettings() {
			this.isSaving = true
			try {
				const payload = {
					id_area: this.activePointId,
					array_defects: this.getAreaDefectsData,
				}
				await this.$store.dispatch(
					"editDefectsArea/fetchEditDefectsArea",
					payload
				)
				this.$toast.success("Успешное изменение дефектов")
			} catch (error) {
				this.$toast.error("Ошибка изменения дефектов")
			} finally {
				await this.$store.dispatch(
					"getDefectsArea/fetchDefectsArea",
					this.activePointId
				)
				this.resetExpansionStates()
				this.isShowSettings = false
				this.isTop16Mode = false
				this.isSaving = false
			}
		},

		async cancelSettings() {
			this.resetExpansionStates()
			this.isShowSettings = false
			this.isTop16Mode = false
		},

		toggleAllDefects() {
			const shouldSelect = !this.allTopDefectsSelected
			this.getAreaDefectsData.forEach(defect => {
				defect.status = shouldSelect
				if (!shouldSelect) {
					defect.status_top = false
				}
				if (defect.defects2lvl) {
					defect.defects2lvl.forEach(child => {
						child.status = shouldSelect
						if (!shouldSelect) {
							child.status_top = false
						}
					})
				}
			})
		},

		toggleAllChildren(defect) {
			if (!defect.defects2lvl || defect.defects2lvl.length === 0) return
			const shouldSelect = !this.areAllChildrenSelected(defect)
			defect.defects2lvl.forEach(child => {
				child.status = shouldSelect
				if (!shouldSelect) {
					child.status_top = false
				}
			})
			this.updateParentFromChildren(defect)
		},

		toggleTop16Item(item) {
			if (!item.status) return
			if (this.selectedTop16Count >= 16 && !item.status_top) return
			item.status_top = !item.status_top
		},
	},
	beforeDestroy() {
		this.isShowSettings = false
		this.isTop16Mode = false

		this.getAreaDefectsData.forEach(defect => {
			defect.expanded = false
		})
	},
}
</script>

<style scoped>
.defects-list {
	list-style-type: none;
	padding: 0;
}
.defects-list li {
	padding: 4px 0;
}

.quant-card {
	background-color: #718895;
	color: #fff;
	font-weight: 800;
	padding: 5px 7px;
}
</style>
