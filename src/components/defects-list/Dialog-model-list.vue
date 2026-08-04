<template>
	<div>
		<BaseDialog v-model="isLocalDialogVisible" :width="1000" :max-width="1200">
			<template #header>
				<div>Список запланированных моделей:</div>
			</template>

			<template #default>
				<v-data-table
					:headers="headers"
					:items="getAllModelListData"
					:items-per-page="-1"
					hide-default-footer
					class="elevation-1"
					v-if="getAllModelListData.length > 0"
				>
					<template v-slot:[`item.model`]="{ item }">
						<span
							v-if="item.data_model.related_model_id_point !== null"
							v-html="
								item.data_model.model +
								' <span style=\'color: green;\'>(' +
								item.data_model.related_model_id_point +
								')</span>'
							"
						></span>
						<span v-else>{{ item.data_model.model }}</span>
					</template>

					<template v-slot:[`item.article`]="{ item }">
						<span>{{ item.data_model.article }}</span>
					</template>

					<template v-slot:[`item.status`]="{ item }">
						<v-chip
							small
							:color="
								item.status === 'closed'
									? '#d2d2d2'
									: item.status === 'В_работе'
									? '#43A047'
									: '#FFA726'
							"
							text-color="white"
							>{{
								item.status === 'closed'
									? 'закрыто'
									: item.status === 'В_работе'
									? 'В работе'
									: 'Запланированно'
							}}</v-chip
						>
					</template>
				</v-data-table>
				<div class="text-center" v-else>
					<span>Запланированные модели отсутствуют</span>
				</div>
			</template>

			<template #footer>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="isLocalDialogVisible = false"
				>
					закрыть
				</v-btn>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
import BaseDialog from '@/components/base-components/BaseDialog.vue';
import {
    accentBackground,
    accentBackgroundColor,
    buttonCanselBackground,
} from '@/constans/colors.js';
import { mapGetters } from 'vuex';

export default {
	name: 'ModelListDialog',
	components: {
		BaseDialog,
	},
	props: {
		isOpenDialogModelList: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			isLocalDialogVisible: this.isOpenDialogModelList,
			headers: [
				{ text: 'Модель', value: 'model', width: '30%' },
				{ text: 'Артикль', value: 'article', width: '30%' },
				{ text: 'Статус', value: 'status', width: '10%' },
			],
		}
	},
	watch: {
		isOpenDialogModelList(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:isOpenDialogModelList', newVal)
		},
	},
	computed: {
		...mapGetters('getModelWorkToFixWorkBatchStatus', ['getAllModelListData']),
	},
	methods: {
		selectCardModel(item) {
			if (this.selectedCardModel === item) {
				this.selectedCardModel = null
			} else {
				this.selectedCardModel = item
			}
		},
		isSelectedModel(item) {
			return this.selectedCardModel === item
		},
	},
}
</script>
