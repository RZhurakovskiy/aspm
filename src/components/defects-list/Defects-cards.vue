<template>
	<div>
		<div class="d-flex flex-wrap" style="gap: 5px">
			<!-- Скелетоны -->
			<v-skeleton-loader
				v-if="loadingDefectCard && !showSecondLevel"
				v-for="(item, index) in defectsActive"
				:key="`skeleton-${index}`"
				type="card"
				width="120"
				height="100"
			></v-skeleton-loader>

			<v-skeleton-loader
				v-if="loadingDefectCard && showSecondLevel"
				v-for="(item, index) in defectsNotActive"
				:key="`skeleton-second-${index}`"
				type="card"
				width="120"
				height="100"
			></v-skeleton-loader>

			<!-- Активные дефекты (первый уровень) -->
			<template v-if="!loadingDefectCard && !showSecondLevel">
				<div v-for="(item, index) in defectsActive" :key="item.id">
					<v-card
						v-if="!statusNrftOrScrap"
						:style="{ backgroundColor: accentBackgroundColor1 }"
						class="cursor-pointer font-weight-bold d-flex justify-center align-center pr-1 pl-1"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
						:ripple="false"
					>
						{{ item.title }}: {{ item.nrft || 0 }}
					</v-card>
					<v-card
						v-else
						:style="{ backgroundColor: redCardBackground }"
						class="cursor-pointer font-weight-bold d-flex justify-center align-center pr-1 pl-1 white--text"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
						:ripple="false"
					>
						{{ item.title }}: {{ item.scrap || 0 }}
					</v-card>
				</div>

				<!-- Сообщение "Нет данных", если defectsActive пуст -->
				<v-card
					v-if="defectsActive.length === 0"
					:style="{ backgroundColor: '#6E6E6E' }"
					class="font-weight-bold d-flex justify-center align-center pr-1 pl-1 white--text"
					width="120"
					height="100"
				>
					Нет данных
				</v-card>
			</template>

			<!-- Неактивные дефекты (второй уровень) -->
			<template v-if="!loadingDefectCard && showSecondLevel">
				<div v-for="(item, index) in defectsNotActive" :key="item.id">
					<v-card
						v-if="!statusNrftOrScrap"
						:style="{ backgroundColor: accentBackgroundColor1 }"
						class="cursor-pointer font-weight-bold d-flex justify-center align-center pr-1 pl-1"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="150"
						height="100"
						:ripple="false"
					>
						{{ item.title }}: {{ item.nrft || 0 }}
					</v-card>
					<v-card
						v-else
						:style="{ backgroundColor: redCardBackground }"
						class="cursor-pointer font-weight-bold d-flex justify-center align-center pr-1 pl-1 white--text"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
					>
						{{ item.title }}: {{ item.scrap || 0 }}
					</v-card>
				</div>

				<!-- Сообщение "Нет данных", если defectsNotActive пуст -->
				<v-card
					v-if="defectsNotActive.length === 0"
					:style="{ backgroundColor: '#6E6E6E' }"
					class="font-weight-bold d-flex justify-center align-center pr-1 pl-1 white--text"
					width="120"
					height="100"
				>
					Нет данных
				</v-card>
			</template>

			<!-- Кнопка "ПРОЧЕЕ" / "НАЗАД" всегда отображается -->
			<div v-if="!loadingDefectCard && !showSecondLevel">
				<v-card
					:style="{ backgroundColor: '#3D3D3D' }"
					class="cursor-pointer font-weight-bold d-flex justify-center align-center pr-1 pl-1 white--text"
					@click="toggleSecondLevel"
					width="120"
					height="100"
					:ripple="false"
				>
					ПРОЧЕЕ
				</v-card>
			</div>

			<div v-if="!loadingDefectCard && showSecondLevel">
				<v-card
					:style="{ backgroundColor: '#3D3D3D' }"
					class="cursor-pointer font-weight-bold d-flex justify-center align-center pr-1 pl-1 white--text"
					@click="toggleSecondLevel"
					width="120"
					height="100"
					:ripple="false"
				>
					НАЗАД
				</v-card>
			</div>
		</div>
	</div>
</template>

<script>
export default {
	name: 'Defects-card',
	props: {
		defectsActive: {
			type: Array,
			default: () => [],
		},
		defectsNotActive: {
			type: Array,
			default: () => [],
		},
		redCardBackground: String,
		accentBackgroundColor1: String,
		statusNrftOrScrap: Boolean,
		loadingDefectCard: Boolean,
	},
	data() {
		return {
			showSecondLevel: false,
		}
	},
	methods: {
		isShowFixDefectDialog(id, index, item) {
			this.$emit('is-show-fix-defect-dialog', id, index, item)
		},
		toggleSecondLevel() {
			this.showSecondLevel = !this.showSecondLevel
		},
	},
}
</script>
