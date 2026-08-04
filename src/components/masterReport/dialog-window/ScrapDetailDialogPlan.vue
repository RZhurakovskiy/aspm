<template>
	<v-dialog v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-center white--text mb-10"
			>
				<v-col>
					<h3>{{ dialogTitleDetailsInfo }}</h3>
				</v-col>
			</v-card-title>
			<v-card-text class="mt-10">
				<v-data-table
					:headers="
						dialogTitleDetailsInfo === 'Детальная информация о дефекте'
							? headers_scrap
							: headers_downtime
					"
					:items="
						dialogTitleDetailsInfo === 'Детальная информация о дефекте'
							? headers_scrap
							: getDownTimeWeekData
					"
					no-data-text="Данные о простоях отсутствуют"
					hide-default-footer
					:items-per-page="-1"
				></v-data-table>
			</v-card-text>
			<v-card-actions class="d-flex justify-center">
				<v-btn
					:style="{ backgroundColor: cardBackground }"
					dark
					@click="isLocalDialogVisible = false"
					>закрыть</v-btn
				>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { cardBackground } from '@/constans/colors.js'
import { mapGetters } from 'vuex'
export default {
	props: {
		showScrapDetailDialog: {
			type: Boolean,
			required: true,
		},
		scrapDetailData: {
			type: Array,
			default: () => [],
		},
		dialogTitleDetailsInfo: {
			type: String,
			required: true,
		},
	},
	data() {
		return {
			headers_scrap: [
				{
					text: 'Дефект первого уровня',
					value: 'defect_lvl1',
				},
				{
					text: 'Дефект второго уровня',
					value: 'defect_lvl2',
				},
				{
					text: 'Колличество',
					value: 'quant',
				},
				{
					text: 'Модель',
					value: 'model',
				},
				{
					text: 'Артикль',
					value: 'article',
				},
			],
			headers_downtime: [
				{
					text: 'дата простоя',
					value: 'data',
				},
				{
					text: 'Номер смены',
					value: 'shift_n',
				},

				{
					text: 'Модель',
					value: 'model',
				},
				{
					text: 'Артикль',
					value: 'article',
				},
				{
					text: 'Тип простоя',
					value: 'type_downtime',
				},

				{
					text: 'Время простоя мин.',
					value: 'time_downtime',
				},
			],
			isLocalDialogVisible: this.showScrapDetailDialog,

			cardBackground,
		}
	},
	watch: {
		showScrapDetailDialog(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:showScrapDetailDialog', newVal)
		},
	},

	computed: {
		...mapGetters('getDownTimeWeek', ['getDownTimeWeekData']),
	},
}
</script>
