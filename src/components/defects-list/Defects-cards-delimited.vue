<template>
	<div class="defects-container">
		<div v-if="loadingDefectCard" class="defects-grid">
			<v-skeleton-loader
				v-for="(item, index) in defects"
				:key="`skeleton-${index}`"
				type="card"
				width="120"
				height="100"
			></v-skeleton-loader>
		</div>

		<div v-else>
			<h3 class="text-left">Дефекты 1 уровня</h3>
			<div v-if="isEmptyDefectsOneLevel" class="mt-2">
				<p class="red--text">Список дефектов первого уровня пуст</p>
			</div>
			<div v-else class="defects-grid mt-2">
				<div
					v-for="(item, index) in defectsOneLevel"
					:key="item.id"
					class="defect-card-wrapper"
				>
					<v-card
						v-if="!statusNrftOrScrap"
						:style="{ backgroundColor: accentBackgroundColor1 }"
						class="cursor-pointer font-weight-bold d-flex flex-column justify-center align-center text-center"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
					>
						<span>{{ item.title }}</span>
						<span>{{ item.nrft || 0 }}</span>
					</v-card>

					<v-card
						v-else
						:style="{ backgroundColor: redCardBackground }"
						class="cursor-pointer font-weight-bold d-flex flex-column justify-center align-center text-center white--text"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
					>
						<span>{{ item.title }}</span>
						<span>{{ item.scrap || 0 }}</span>
					</v-card>
				</div>
			</div>

			<v-divider class="mt-5 mb-5"></v-divider>

			<!-- Дефекты 2 уровня -->
			<h3 class="text-left">Дефекты 2 уровня</h3>
			<div v-if="isEmptyDefectsTwoLevel" class="mt-2">
				<p class="red--text">Список дефектов второго уровня пуст</p>
			</div>
			<div v-else class="defects-grid mt-2">
				<div
					v-for="(item, index) in defectsTwoLevel"
					:key="item.id"
					class="defect-card-wrapper"
				>
					<v-card
						v-if="!statusNrftOrScrap"
						:style="{ backgroundColor: accentBackgroundColor1 }"
						class="cursor-pointer font-weight-bold d-flex flex-column justify-center align-center text-center"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
					>
						<span>{{ item.title }}</span>
						<span>{{ item.nrft || 0 }}</span>
					</v-card>
					<v-card
						v-else
						:style="{ backgroundColor: redCardBackground }"
						class="cursor-pointer font-weight-bold d-flex flex-column justify-center align-center text-center white--text"
						@click="isShowFixDefectDialog(item.id, index, item)"
						width="120"
						height="100"
					>
						<span>{{ item.title }}</span>
						<span>{{ item.scrap || 0 }}</span>
					</v-card>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
export default {
	name: 'DefectsCard',
	props: {
		defects: {
			type: Array,
			required: true,
		},
		redCardBackground: {
			type: String,
			required: true,
		},
		accentBackgroundColor1: {
			type: String,
			required: true,
		},
		statusNrftOrScrap: {
			type: Boolean,
			required: true,
		},
		loadingDefectCard: {
			type: Boolean,
			default: false,
		},
	},
	computed: {
		defectsOneLevel() {
			return this.defects.filter(d => d.lvl === 1 && !d.status_first_visible)
		},
		isEmptyDefectsOneLevel() {
			return this.defectsOneLevel.length === 0
		},
		defectsTwoLevel() {
			return this.defects.filter(d => d.lvl === 2 && !d.status_first_visible)
		},
		isEmptyDefectsTwoLevel() {
			return this.defectsTwoLevel.length === 0
		},
	},
	methods: {
		isShowFixDefectDialog(id, index, item) {
			this.$emit('is-show-fix-defect-dialog', id, index, item)
		},
	},
}
</script>

<style scoped>
.defects-container {
	padding: 16px;
}

.defects-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 12px;
}

.defect-card-wrapper {
	flex: 0 0 auto;
	width: 120px;
}
</style>
