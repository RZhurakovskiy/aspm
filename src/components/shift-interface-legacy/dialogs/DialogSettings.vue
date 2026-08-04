<template>
	<BaseDialog
		:value="localShowDialogSettings"
		@input="val => (localShowDialogSettings = val)"
	>
		<template #header>
			<div>Настройки</div>
		</template>

		<template #default>
			<div>
				<v-row class="d-flex align-center" dense>
					<v-col cols="3">
						<span>Время запуска линии:</span>
						<v-text-field
							outlined
							dense
							:value="start_line_setting"
							@input="updateStartLine($event)"
							type="number"
						></v-text-field>
					</v-col>
					<v-col cols="3">
						<span>Время завершения смены:</span>
						<v-text-field
							outlined
							dense
							:value="end_line_setting"
							@input="updateEndLine($event)"
							type="number"
						></v-text-field>
					</v-col>
					<v-col cols="4">
						<v-card
							height="40"
							class="mb-1 green lighten-1 pl-2 font-weight-bold d-flex align-center"
							dark
						>
							НЕРАСПРЕДЕЛЕННОЕ ВРЕМЯ: {{ getTimeShiftLineSetting }}
						</v-card>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<v-checkbox
							label="Наличие следующей смены"
							:input-value="flag_line_setting"
							@change="updateFlagLine($event)"
							color="#2d2d2d"
						></v-checkbox>
					</v-col>
				</v-row>
			</div>

			<v-data-table
				:headers="headers"
				:items="tableRows"
				hide-default-header
				hide-default-footer
				dense
				class="elevation-1 no-row-border"
			>
				<template #header="{ props: { headers } }">
					<thead>
						<tr>
							<th
								v-for="header in headers"
								:key="header.value"
								class="text-subtitle-2"
								:class="{
									'font-weight-bold text-uppercase': header.textColor,
									'black--text': header.textColor === 'black' || !header.textColor,
								}"
								:style="header.textColor && header.textColor !== 'black'
									? { color: header.textColor }
									: null"
							>
								{{ header.text }}
							</th>
						</tr>
					</thead>
				</template>
				<template v-slot:body="{ items }">
					<tbody>
						<tr v-for="(item, index) in items" :key="index">
							<td>{{ item.label }}</td>
							<td
								v-for="hour in hours"
								:key="hour"
								class="pa-0"
								:style="getColumnBgStyle(hour)"
							>
								<v-text-field
									v-if="item.type === 'formsCount_model'"
									:value="formData.formsCount_model[hour]"
									@input="updateField('formsCount_model', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>

								<v-text-field
									v-if="item.type === 'formsCount_switch'"
									:value="formData.formsCount_switch[hour]"
									@input="updateField('formsCount_switch', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>

								<v-text-field
									v-if="item.type === 'formsCount_setup'"
									:value="formData.formsCount_setup[hour]"
									@input="updateField('formsCount_setup', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>

								<v-text-field
									v-if="item.type === 'formsCount'"
									:value="formData.formsCount[hour]"
									@input="updateField('formsCount', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>

								<v-text-field
									v-if="item.type === 'speed'"
									:value="formData.speed[hour]"
									@input="updateField('speed', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>

								<v-text-field
									v-if="item.type === 'time_iter'"
									:value="formData.time_iter[hour]"
									@input="updateField('time_iter', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled || getStatusIterTime[hour] === false"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>

								<!-- Исправленное поле для formsCount_razv -->
								<v-text-field
									v-if="item.type === 'formsCount_razv'"
									:value="getFormsCountRazv[hour]"
									@input="updateField('formsCount_razv', hour, $event)"
									outlined
									dense
									type="number"
									min="0"
									class="ma-1"
									:disabled="item.disabled || getStatusIterTime[hour] === false"
									:class="{ 'danger-field': isDangerHour(hour) }"
								></v-text-field>
							</td>
						</tr>

						<tr>
							<td></td>
							<td
								v-for="hour in hours"
								:key="hour"
								class="pa-0"
								:style="getColumnBgStyle(hour)"
							>
								<span
									v-if="getTimeShift == 480 && hour == 1"
									class="font-weight-bold text-caption"
								>
									расчетное время первого круга:
									{{ getFirstIter !== null ? getFirstIter : 'отсутствует' }}
								</span>

								<span
									class="font-weight-bold text-caption"
									v-if="hour === lastHour"
								>
									расчетное время последнего круга:
									{{ getEndIter !== null ? getEndIter : 'отсутствует' }}
								</span>
							</td>
						</tr>
					</tbody>
				</template>
			</v-data-table>
		</template>

		<template #footer>
			<div class="d-flex justify-end pa-4">
				<v-btn
					style="background-color: #2d2d2d; margin-right: 10px"
					dark
					@click="cancel"
				>
					Отменить
				</v-btn>
				<v-btn style="background-color: #7c919e" dark @click="saveFormData">
					Сохранить
				</v-btn>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from '@/components/base-components/BaseDialog.vue'
import { mapGetters, mapMutations, mapState } from 'vuex'
import shiftLegacyStoreMixin from '../shiftLegacyStoreMixin.js'

export default {
	components: {
		BaseDialog,
	},

	mixins: [shiftLegacyStoreMixin],

	props: {
		showDialogSettings: {
			type: Boolean,
			required: true,
		},
	},

	data() {
		return {
			localShowDialogSettings: this.showDialogSettings,
		}
	},

	computed: {
		...mapState('getSettingsFormSpeed', [
			'formData',
			'start_line_setting',
			'end_line_setting',
			'flag_line_setting',
		]),

		modelInfoLabelObject() {
			return this.shiftLegacyStoreState.modelInfoLabelObject || {}
		},

		...mapGetters('getSettingsFormSpeed', [
			'getFlagLineSettings',
			'getFormsTitle',
			'getFormsCountModel',
			'getStartLineSettings',
			'getEndLineSettings',
			'getTimeShift',
			'getFirstIter',
			'getEndIter',
			'getStatusIterTime',
			'getTimeShiftLineSetting',
			'getFormsCountRazv',
		]),

		hours() {
			return Object.keys(this.getFormsCountModel)
				.map(Number)
				.sort((a, b) => a - b)
		},

		headers() {
			return [
				{ text: 'Параметр', value: 'label', sortable: false },
				...this.hours.map(hour => ({
					text: this.getFormsTitle[hour] || `Час ${hour}`,
					textColor: this.getHeaderColor(this.getFormsTitle[hour]),
					value: `h${hour}`,
					sortable: false,
				})),
			]
		},

		tableRows() {
			return [
				{
					label: 'Количество вагонов, режим',
					type: 'formsCount_model',
					disabled: true,
				},
				{
					label: 'Количество вагонов, переход',
					type: 'formsCount_switch',
					disabled: true,
				},
				{
					label: 'Количество вагонов, настройка',
					type: 'formsCount_setup',
					disabled: true,
				},
				{
					label: 'Количество вагонов, прочее',
					type: 'formsCount',
					disabled: true,
				},

				{
					label: 'Количество вагонов, развитие',
					type: 'formsCount_razv',
					disabled: true,
				},
				{
					label: 'Шт. в час',
					type: 'speed',
					disabled: true,
				},
				{
					label: 'Время круга',
					type: 'time_iter',
					disabled: false,
				},
			]
		},
		lastHour() {
			return this.hours.length ? this.hours[this.hours.length - 1] : null
		},
	},

	watch: {
		showDialogSettings(newVal) {
			this.localShowDialogSettings = newVal
			if (newVal) {
				this.initFormData()
			}
		},

		localShowDialogSettings(newVal) {
			this.$emit('update:showDialogSettings', newVal)
		},
	},

	methods: {
		...mapMutations('getSettingsFormSpeed', [
			'SET_FIELD',
			'SET_START_LINE',
			'SET_END_LINE',
			'SET_FLAG_LINE',
		]),
		getHeaderColor(title) {
			if (title === 'Аварийный круг') return 'red'
			if (title === 'Круг настройки') return '#8E24AA'
			if (title === 'Круг вжигания') return '#FB8C00'
			return 'black'
		},
		getColumnBgStyle(hour) {
			const title = this.getFormsTitle?.[hour]
			if (title === 'Аварийный круг') return { backgroundColor: 'rgba(244, 67, 54, 0.12)' }
			if (title === 'Круг настройки') return { backgroundColor: 'rgba(142, 36, 170, 0.12)' }
			if (title === 'Круг вжигания') return { backgroundColor: 'rgba(251, 140, 0, 0.12)' }
			return null
		},
		isDangerHour(hour) {
			return this.getFormsTitle?.[hour] === 'Аварийный круг'
		},
		updateField(field, hour, value) {
			const numValue = value === '' || value === null ? 0 : Number(value)
			this.SET_FIELD({ field, hour, value: numValue })
		},

		updateStartLine(value) {
			const numValue = value === '' ? null : Number(value)
			this.SET_START_LINE(numValue)
		},

		updateEndLine(value) {
			const numValue = value === '' ? null : Number(value)
			this.SET_END_LINE(numValue)
		},

		updateFlagLine(value) {
			this.SET_FLAG_LINE(Boolean(value))
		},

		initFormData() {
			const fields = [
				'formsCount',
				'formsCount_model',
				'formsCount_switch',
				'formsCount_setup',
				'speed',
				'time_iter',
				'formsCount_razv',
			]

			this.hours.forEach(hour => {
				fields.forEach(field => {
					if (!this.formData[field].hasOwnProperty(hour)) {
						this.$set(this.formData[field], hour, 0)
					}
				})
			})
		},

		cancel() {
			this.localShowDialogSettings = false
		},

		saveFormData() {
			this.localShowDialogSettings = false

			this.$emit(
				'saveFormData',
				JSON.parse(JSON.stringify(this.formData)),
				this.start_line_setting,
				this.end_line_setting,
				this.flag_line_setting
			)
		},
	},
}
</script>

<style scoped>
.no-row-border >>> tbody tr:not(:last-child) {
	border-bottom: none !important;
}

.no-row-border >>> .v-data-table__wrapper > table > thead > tr > th {
	border-bottom: 2px solid rgba(0, 0, 0, 0.12);
}

.ma-1 {
	margin: 4px;
}
.danger-field >>> .v-input__slot,
.danger-field >>> input {
	background-color: #ffcdd2 !important;
}
</style>
