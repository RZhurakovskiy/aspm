<template>
	<v-dialog
		:value="isRevisionDialogOpen"
		@input="onDialogInput"
		@click:outside="closeDialog()"
		width="1000"
	>
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5"
			>
				<v-row>
					<v-col>Пересмотр {{ terms.gen }}:</v-col>
				</v-row>
			</v-card-title>

			<v-card-text class="text-subtitle-2 text-left">
				<v-row dense class="align-center">
					<v-col cols="8">
						<span>Дата: {{ revisionItem.date }}</span>
					</v-col>
					<v-col cols="4" class="d-flex justify-end">
						<v-btn
							v-if="!revisionItem.isManual"
							x-small
							color="#2d2d2d"
							dark
							:disabled="!revisionItem.shiftId"
							@click="goToShift()"
						>
							Перейти в смену
						</v-btn>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col v-if="!revisionItem.isManual" cols="6">
						<span>Смена:</span>
						<v-text-field :value="revisionItem.shift" solo dense disabled></v-text-field>
					</v-col>
					<v-col v-if="revisionItem.isManual" cols="6">
						<span>Откуда:</span>
						<v-text-field
							:value="revisionItem.where"
							solo
							dense
							disabled
						></v-text-field>
					</v-col>
				</v-row>
				<v-row v-if="!revisionItem.isManual" dense>
					<v-col cols="6">
						<span>Мастер:</span>
						<v-text-field :value="revisionItem.master" solo dense disabled></v-text-field>
					</v-col>
					<v-col v-if="revisionItem.operator" cols="6">
						<span>Оператор:</span>
						<v-text-field :value="revisionItem.operator" solo dense disabled></v-text-field>
					</v-col>
				</v-row>
				<v-row dense >
					<v-col>
						<span>Модель:</span>
						<div
							class="readonly-colored-field"
							:style="{ color: revisionItem.seriesColor }"
						>
							{{ revisionItem.model }}
						</div>
					</v-col>
					<v-col>
						<span>Артикль:</span>
						<div
							class="readonly-colored-field"
							:style="{ color: revisionItem.seriesColor }"
						>
							{{ revisionItem.article }}
						</div>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Пересматриваемый дефект:</span>
						<div class="readonly-colored-field">
							<div
								v-if="
									revisionItem.defectFirstLevelTitle ||
									revisionItem.defectSecondLevelTitle
								"
							>
								<div v-if="revisionItem.defectFirstLevelTitle">
									{{ revisionItem.defectFirstLevelTitle }}
								</div>
								<div v-if="revisionItem.defectSecondLevelTitle">
									{{ revisionItem.defectSecondLevelTitle }}
								</div>
							</div>
							<div v-else>{{ revisionItem.defectTitle || '-' }}</div>
						</div>
					</v-col>
				</v-row>

				<v-row dense>
					<v-col>
						<span>Пересмотрено:</span>
						<v-text-field
							:value="reviewedQuantity"
							solo
							dense
							readonly
							disabled
						></v-text-field>
					</v-col>
					<v-col>
						<span>Остаток после сохранения:</span>
						<v-text-field
							:value="remainingQuantity"
							solo
							dense
							readonly
							disabled
							:class="remainingQuantity < 0 ? 'text-field-error' : ''"
						></v-text-field>
					</v-col>
				</v-row>

				<v-row dense>
					<v-col>
						<span>Годного:</span>
						<v-text-field
							v-model="localOkProductsQuantity"
							:rules="okQuantityRules"
							solo
							dense
							type="number"
						></v-text-field>
					</v-col>
				</v-row>

				<v-row v-for="(item, index) in nokItems" :key="index" dense>
					<v-col cols="2">
						<span>Брак/{{ terms.nom }} (кол-во):</span>
						<v-text-field v-model="item.quantity" solo dense></v-text-field>
					</v-col>
					<v-col cols="3">
						<span>Дефект 1 уровня:</span>
						<v-autocomplete
							v-model="item.category1lvl"
							:items="defectsFirstLevel"
							item-text="title"
							:item-value="getOptionValue"
							solo
							dense
							@change="onChangeLevel1(item)"
						></v-autocomplete>
					</v-col>
					<v-col cols="3">
						<span>Дефект 2 уровня:</span>
						<v-autocomplete
							v-model="item.category"
							:items="getSecondLevelOptions(item.category1lvl)"
							item-text="title"
							:item-value="getOptionValue"
							solo
							dense
							@change="onChangeLevel2(item, $event)"
						></v-autocomplete>
					</v-col>
					<v-col cols="3">
						<span>Брак/{{ terms.nom }}:</span>
						<v-autocomplete
							v-model="item.npNrft"
							:items="npNrftOptions"
							item-text="title"
							item-value="value"
							solo
							dense
						></v-autocomplete>
					</v-col>

					<v-col cols="1" v-if="nokItems.length > 1">
						<v-btn text small class="mt-7" @click="removeNokItem(index)">
							<v-img
								width="30"
								src="../../../public/icon-project/delete-outline.svg"
							></v-img>
						</v-btn>
					</v-col>
				</v-row>
				<div class="text-right">
					<AddButton label="Добавить брак" @click="addNokItem" />
				</div>

				<v-row>
					<v-col>
						<span>Кто пересмотрел:</span>

						<v-autocomplete
							solo
							dense
							:items="workers"
							item-text="fullName"
							item-value="id"
							:rules="reviewerRules"
							v-model="localWorker"
						></v-autocomplete>
					</v-col>
				</v-row>
				<v-row>
					<v-col>
						<span>Комментарий:</span>
						<v-textarea
							solo
							dense
							auto-grow
							rows="4"
							v-model="localComment"
						></v-textarea>
					</v-col>
				</v-row>
			</v-card-text>
			<v-divider></v-divider>
			<v-card-actions class="d-flex justify-center pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3 mr-5"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeDialog()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					:disabled="isSaveButtonDisabled"
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					@click="saveRevision()"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { mapActions, mapState } from 'vuex'
import AddButton from '@/components/general-ui/AddButton.vue'
import { getFirstLevelParentId } from '@/store/modules/revision-np/revisionNpHelpers'
import { getTerms } from '@/constants/terminology'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

const createEmptyNokItem = () => ({
	quantity: '',
	category1lvl: null,
	category: null,
	npNrft: '',
})

const isBlank = value => value === null || value === undefined || value === ''

export default {
	components: {
		AddButton,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			terms: getTerms(),
			// значения 'НП' и 'Брак' уходят на бэкенд, меняется только подпись
			npNrftOptions: [
				{ value: 'НП', title: getTerms().nomCap },
				{ value: 'Брак', title: 'Брак' },
			],
			nokItems: [createEmptyNokItem()],
			localOkProductsQuantity: null,
			localWorker: '',
			localComment: '',
		}
	},

	watch: {
		isRevisionDialogOpen(isOpen) {
			if (isOpen) this.resetForm()
		},
	},
	methods: {
		...mapActions('revisionNp', ['closeRevisionDialog', 'submitRevision']),
		resetForm() {
			this.nokItems = [createEmptyNokItem()]
			this.localOkProductsQuantity = null
			this.localWorker = ''
			this.localComment = ''
		},
		onDialogInput(isOpen) {
			if (!isOpen) this.closeDialog()
		},
		closeDialog() {
			this.closeRevisionDialog()
			this.resetForm()
		},
		saveRevision() {
			if (this.isSaveButtonDisabled) return

			this.submitRevision({
				reviewedQuantity: this.reviewedQuantity,
				okQuantity: this.localOkProductsQuantity,
				scrapItems: this.nokItems,
				editorId: this.localWorker,
				comment: this.localComment,
			})
			// поля очищаются сразу, поэтому повторное нажатие «сохранить» до ответа сервера невозможно
			this.localOkProductsQuantity = null
			this.localWorker = ''
			this.localComment = null
		},
		addNokItem() {
			this.nokItems.push(createEmptyNokItem())
		},
		removeNokItem(index) {
			this.nokItems.splice(index, 1)
		},
		getOptionValue(option) {
			return String(option.id)
		},
		getSecondLevelOptions(firstLevelId) {
			if (!firstLevelId) return this.allSecondLevelDefects
			return this.allSecondLevelDefects.filter(
				defect => String(getFirstLevelParentId(defect)) === String(firstLevelId)
			)
		},
		onChangeLevel1(item) {
			item.category = null
		},
		onChangeLevel2(item, selectedId) {
			const secondLevelId =
				(selectedId && typeof selectedId === 'object'
					? selectedId.id
					: selectedId) ??
				item?.category
			if (!secondLevelId) return

			const selectedDefect = this.allSecondLevelDefects.find(
				defect => String(defect.id) === String(secondLevelId)
			)
			const parentFirstLevelId = getFirstLevelParentId(selectedDefect) ?? null
			if (!parentFirstLevelId) return

			if (String(item.category1lvl) !== String(parentFirstLevelId)) {
				this.$set(item, 'category1lvl', String(parentFirstLevelId))
			}
			this.$set(item, 'category', String(secondLevelId))
		},
		goToShift() {
			if (!this.revisionItem.shiftId) return
			this.$router.push(
				`/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/${this.revisionItem.shiftId}`
			)
		},
	},
	computed: {
		...mapState('revisionNp', [
			'revisionItem',
			'isRevisionDialogOpen',
			'workers',
			'defectsFirstLevel',
			'defectsSecondLevelByParentId',
		]),

		quantity() {
			return this.revisionItem.quantity
		},

		allSecondLevelDefects() {
			const defectsById = new Map()
			Object.values(this.defectsSecondLevelByParentId)
				.flat()
				.forEach(defect => {
					if (defect?.id != null) defectsById.set(String(defect.id), defect)
				})
			return Array.from(defectsById.values())
		},

		okValue() {
			if (isBlank(this.localOkProductsQuantity)) return 0

			const value = Number(this.localOkProductsQuantity)
			return Number.isFinite(value) ? value : -1
		},

		totalDefectsQuantity() {
			return this.nokItems.reduce((sum, item) => {
				if (isBlank(item?.quantity)) return sum

				const value = Number(item.quantity)
				return Number.isFinite(value) ? sum + value : sum
			}, 0)
		},

		reviewedQuantity() {
			return this.okValue + this.totalDefectsQuantity
		},

		remainingQuantity() {
			return (Number(this.quantity) || 0) - this.reviewedQuantity
		},

		isSaveButtonDisabled() {
			const revisionLimit = Number(this.quantity) || 0
			const reviewerRequired = !isBlank(this.localWorker)

			const validOk =
				isBlank(this.localOkProductsQuantity) ||
				(this.okValue >= 0 && this.okValue <= revisionLimit)

			const defectsHaveNoNegative = this.nokItems.every(item => {
				if (isBlank(item?.quantity)) return true

				const value = Number(item.quantity)
				return Number.isFinite(value) && value >= 0
			})

			const defectsHaveRequiredFields = this.nokItems.every(item => {
				const qty = Number(item?.quantity || 0)
				if (!Number.isFinite(qty) || qty <= 0) return true
				return (
					Boolean(item?.npNrft) &&
					Boolean(item?.category1lvl) &&
					Boolean(item?.category)
				)
			})

			return !(
				validOk &&
				defectsHaveNoNegative &&
				defectsHaveRequiredFields &&
				reviewerRequired &&
				this.reviewedQuantity > 0 &&
				this.reviewedQuantity <= revisionLimit &&
				this.remainingQuantity >= 0
			)
		},
		reviewerRules() {
			return [
				value => {
					if (isBlank(value)) {
						return 'Выберите кто пересмотрел'
					}
					return true
				},
			]
		},
		okQuantityRules() {
			return [
				value => {
					if (isBlank(value)) return true

					const numValue = Number(value)
					if (!Number.isFinite(numValue) || numValue < 0)
						return 'Годного должно быть 0 или больше'
					if (numValue > this.quantity)
						return `Значение не должно превышать ${this.quantity}`
					return true
				},
			]
		},
	},
}
</script>
<style scoped>
.readonly-colored-field {
	min-height: 40px;
	padding: 8px 12px;
	border-radius: 4px;
	background: #f5f5f5;
	display: flex;
	align-items: center;
}
.text-field-error {
	color: #c62828;
}
</style>
