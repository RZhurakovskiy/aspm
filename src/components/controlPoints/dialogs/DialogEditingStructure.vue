<template>
	<v-dialog
		width="600"
		v-model="isLocalDialogVisible"
		@input="closeLocalDialogVisible()"
	>
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-10"
			>
				<v-row>
					<v-col>Редактирование структуры участка:</v-col>
				</v-row>
			</v-card-title>
			<v-card-text>
				<v-row dense>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Производство:</span>
						<v-autocomplete
							class="mt-2"
							:items="production_list"
							item-text="production_title"
							item-value="production_id"
							v-model="localProductionId"
							outlined
							dense
						>
						</v-autocomplete>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
				<v-row dense>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Линия:</span>
						<v-autocomplete
							class="mt-2"
							:items="production_lines_list"
							item-text="line_title"
							item-value="id"
							v-model="localLineId"
							outlined
							dense
						>
						</v-autocomplete>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
				<v-row dense>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Участок:</span>
						<v-autocomplete
							class="mt-2"
							:items="production_areas_list"
							item-text="title"
							item-value="id"
							v-model="localAreaId"
							outlined
							dense
						></v-autocomplete>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
				<v-row dense>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Количество потоков:</span>
						<v-autocomplete
							class="mt-2"
							:items="streams"
							item-text="title"
							item-value="value"
							v-model="localStreamValue"
							outlined
							dense
						></v-autocomplete>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
				<v-row dense>
					<v-spacer></v-spacer>
					<v-col cols="10">
						<span class="font-weight-bold">Наличие SBS:</span>
						<div class="mt-2">
							<v-switch
								inset
								color="#2d2d2d"
								:input-value="localFlagSbs"
								label="SBS доступен на участке"
								@change="onToggleSbs"
							></v-switch>
						</div>
					</v-col>
					<v-spacer></v-spacer>
				</v-row>
			</v-card-text>
			<v-divider></v-divider>
			<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeLocalDialogVisible()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					:disabled="!isFormValid"
					@click="confirm_complete()"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
export default {
	// пропсы из родительского компонента
	props: {
		dialogEditStructure: {
			type: Boolean,
			required: true,
		},
		flagSbs: Boolean,
		production_list: {
			type: Array,
			default: () => [],
		},
		production_lines_list: {
			type: Array,
			default: () => [],
		},
		production_areas_list: {
			type: Array,
			default: () => [],
		},
		streams: {
			type: Array,
			default: () => [],
		},
		production_id: {
			type: [Number, String],
		},
		line_id: {
			type: Number,
		},
		area_id: {
			type: Number,
		},
		// id точки (prod_area) из getControlPoinsByLayoutId -> element.id
		area_point_id: {
			type: Number,
			default: null,
		},
		streamValue: String,
	},
	data() {
		return {
			// локальные переменные компонента для отслеживания мутации
			isLocalDialogVisible: this.dialogEditStructure,
			localProductionId: this.production_id,
			localLineId: this.line_id,
			localAreaId: this.area_id,
			localStreamValue: this.streamValue,
			localFlagSbs: this.flagSbs,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		flagSbs(newVal) {
			this.localFlagSbs = newVal
		},
		localFlagSbs(newVal) {
			this.$emit('update:flagSbs', newVal)
		},
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		dialogEditStructure(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogEditStructure', newVal)
		},

		// обновление состояния v-model переменной prodiction_id в родительском компоненте передаваемой из props
		production_id(newVal) {
			this.localProductionId = newVal
		},
		localProductionId(newVal) {
			this.$emit('update:production_id', newVal)
		},

		streamValue(newVal) {
			this.localStreamValue = newVal
		},
		localStreamValue(newVal) {
			this.$emit('update:streamValue', newVal)
		},

		// обновление состояния v-model переменной line_id в родительском компоненте передаваемой из props
		line_id(newVal) {
			this.localLineId = newVal
		},
		localLineId(newVal) {
			this.$emit('update:line_id', newVal)
		},

		// обновление состояния v-model переменной area_id в родительском компоненте передаваемой из props
		area_id(newVal) {
			this.localAreaId = newVal
		},
		localAreaId(newVal) {
			this.$emit('update:area_id', newVal)
		},
	},
	methods: {
		// emit фнкции сохранения новой точки простоя в родительский компонент
		confirm_complete() {
			this.isLocalDialogVisible = false
			this.$emit('confirm_complete', this.localAreaId, this.localStreamValue)
		},

		async onToggleSbs(value) {
			this.localFlagSbs = Boolean(value)
			try {
				await httpServer.post('/andon/set_sbs_flag', {
					id_area: this.area_point_id ?? this.localAreaId,
					flag_sbs: this.localFlagSbs,
				})
			} catch (e) {
				this.localFlagSbs = !this.localFlagSbs
				console.error('Не удалось установить флаг SBS', e)
			}
		},

		// закрытие диалогового окна и очищение паеременных локального состояния компонента
		closeLocalDialogVisible() {
			this.isLocalDialogVisible = false
			this.localAreaId = 0
			this.localLineId = 0
			this.localProductionId = 0
			this.localFlagSbs = false
		},
	},
	computed: {
		isFormValid() {
			return (
				this.localProductionId !== null &&
				this.localLineId !== null &&
				this.localAreaId !== null
			)
		},
	},
}
</script>
