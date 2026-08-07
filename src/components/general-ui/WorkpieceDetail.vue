<template>
	<div
		style="display: flex; column-gap: 10px"
		class="text-caption font-weight-bold"
	>
		<GoBackButton />
		<TitlePill style="width: 50%" class="text-uppercase">
			<v-skeleton-loader v-if="isLoading" type="text"></v-skeleton-loader>
			<div v-else>
				<div class="d-flex">
					<div v-if="Object.keys(getShiftData).length > 0">
						Участок: {{ areaTitle }} | Смена: {{ getShiftData.shift }} | Дата:
						{{ new Date(getShiftData.date).toLocaleDateString() }} | Мастер:
						{{ getShiftData.title_master }} | Отчет мастера открыт на участке -
						{{ getShiftData.title_area }}
					</div>
					<div v-else>Нет открытой смены</div>
				</div>
			</div>
		</TitlePill>

		<TitlePill style="width: 50%" class="text-uppercase">
			<v-skeleton-loader v-if="isLoading" type="text"></v-skeleton-loader>
			<div class="text-caption font-weight-bold" v-else>
				<span v-if="getInWorkModelData && getInWorkModelData.length">
					Открыта наработка модели:
					<span>
						{{ getInWorkModelData[0].data_model.model }}, арт.:{{
							getInWorkModelData[0].data_model.article
						}}
					</span>
					<template v-if="getInWorkModelData.length > 1">
						<br />
						<span
							v-for="(model, idx) in getInWorkModelData.slice(1)"
							:key="model.id || idx"
						>
							{{ model.data_model.model }}, арт.:{{ model.data_model.article }}
							<template v-if="idx < getInWorkModelData.slice(1).length - 1"
								><br
							/></template>
						</span>
					</template>
				</span>

				<span v-else>Нет открытой наработки</span>
			</div>
		</TitlePill>
	</div>
</template>

<script>
import { mapGetters } from "vuex"
import GoBackButton from "./GoBackButton.vue"
import TitlePill from "./TitlePill.vue"

export default {
	components: {
		GoBackButton,
		TitlePill,
	},
	props: {
		areaTitle: String,
	},
	data() {
		return {}
	},
	computed: {
		...mapGetters("getModelWorkToFixWorkBatchStatus", [
			"getShiftData",
			"getInWorkModelData",
			"isLoading",
		]),
	},
}
</script>
