<template>
	<div>
		<v-dialog v-model="localDialogVisible" width="600">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-10 d-flex justify-center"
				>
					Выберите участок прикрепленный к этой точке:
				</v-card-title>
				<v-card-text class="mt-10">
					<v-row dense>
						<v-col class="mt-3">Выберите ИТ со связанной точкой</v-col>
						<v-col>
							<v-autocomplete
								outlined
								dense
								:items="layouts_list"
								item-text="title"
								item-value="id"
								v-model="localLayoutId"
								label="Выберите ИТ со связанной точкой"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col class="mt-3">Выберите участок связанный с точкой</v-col>
						<v-col>
							<v-autocomplete
								outlined
								dense
								:items="control_points_list"
								item-text="area_title"
								item-value="id"
								v-model="localAreaId"
								label="Выберите участок связанный с точкой"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col class="mt-3">Наименование точки контроля</v-col>
						<v-col>
							<v-text-field
								outlined
								dense
								label="Наименование точки контроля"
								v-model="localTitle"
							></v-text-field>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col class="mt-3">Простои</v-col>
						<v-col>
							<v-autocomplete
								:items="downtime_list"
								item-text="title"
								item-value="id"
								v-model="localSelectedItems"
								multiple
								solo
								dense
								label="Простои"
							>
								<template v-slot:selection="{ item, index }">
									<template v-if="index === 0">
										{{ item.title }}
									</template>
									<template v-else-if="index === 1">
										<span class="grey--text text--darken-1">
											(+{{ localSelectedItems.length - 1 }}
											{{
												localSelectedItems.length - 1 === 1
													? 'другой'
													: 'других'
											}})
										</span>
									</template>
								</template>
							</v-autocomplete>
						</v-col>
					</v-row>
				</v-card-text>
				<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="closeDialog()"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						:disabled="isButtonValid"
						@click="saveNewControlPoints()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

export default {
	props: {
		// Булевые переменные передаваемые через props
		dialogVisible: {
			type: Boolean,
			required: true,
		},

		// массивы данных передаваемые через props
		layouts_list: {
			type: Array,
			default: () => [],
		},
		control_points_list: {
			type: Array,
			default: () => [],
		},
		downtime_list: {
			type: Array,
			default: () => [],
		},
		selectedItems: {
			type: Array,
			default: () => [],
		},

		// v-model переменные передаваемые через props
		layout_id: {
			type: Number,
			required: false,
		},
		area_id: {
			type: Number,
			required: false,
		},
		title_control_points: {
			type: String,
			required: false,
		},
	},
	data() {
		return {
			// локальные переменные для обновления состояния переменной передаваемой в props из родительского компонента
			localDialogVisible: this.dialogVisible,
			localLayoutId: this.layout_id,
			localAreaId: this.area_id,
			localTitle: this.title_control_points,
			localSelectedItems: this.selectedItems,
			save_parent_id: 0,
			isButtonDisabled: false,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		// обновление состояния переменной в родительском компоненте передаваемой из props для дилогового окна
		dialogVisible(newVal) {
			this.localDialogVisible = newVal
		},
		localDialogVisible(newVal) {
			this.$emit('update:dialogVisible', newVal)
		},

		// обновление состояния переменной в родительском компоненте передаваемой из props для id лейаута
		layout_id(newVal) {
			this.localLayoutId = newVal
		},
		localLayoutId(newVal) {
			this.$emit('update:layout_id', newVal)
			this.updateTitleControlPoints()
		},
		// обновление состояния переменной в родительском компоненте передаваемой из props для id участка
		area_id(newVal) {
			this.localAreaId = newVal
		},
		localAreaId(newVal) {
			this.$emit('update:area_id', newVal)
			this.updateTitleControlPoints()
		},

		title_control_points(newVal) {
			this.localTitle = newVal
		},
		localTitle(newVal) {
			this.$emit('update:title_control_points', newVal)
		},

		selectedItems(newVal) {
			this.localSelectedItems = newVal
		},
		localSelectedItems(newVal) {
			this.$emit('update:selectedItems', newVal)
		},
	},
	mounted() {},
	methods: {
		updateTitleControlPoints() {
			let layoutTitle = ''
			let controlPointTitile = ''
			this.layouts_list.forEach(layout => {
				if (layout.id === this.localLayoutId) {
					layoutTitle = layout.title
				}
			})

			this.control_points_list.forEach(point => {
				if (point.id === this.localAreaId) {
					controlPointTitile = point.area_title
				}
			})
			this.localTitle = layoutTitle + '-' + controlPointTitile
		},

		closeDialog() {
			this.localDialogVisible = false
		},
		saveNewControlPoints() {
			this.layouts_list.forEach(el => {
				this.save_parent_id = el.id_parent
			})

			// прокидываем событие в родительский компонент AddingСontrolPointsModal
			this.$emit(
				'saveNewControlPoints',
				this.save_parent_id,
				this.localAreaId,
				this.localTitle,
				this.localSelectedItems
			)

			// очищаем локальные переменные дочернего компонента
			this.localLayoutId = 0
			this.localAreaId = 0
			this.localTitle = ''
			this.localSelectedItems = []
		},
	},
	computed: {
		isButtonValid() {
			if (
				this.localLayoutId === 0 ||
				this.localAreaId === 0 ||
				this.localLayoutId === null ||
				this.localAreaId === null ||
				this.localTitle === '' ||
				this.localSelectedItems.length === 0
			) {
				return (this.isButtonDisabled = true)
			}
		},
	},
}
</script>
