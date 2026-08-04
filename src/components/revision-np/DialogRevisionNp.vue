<template>
	<v-dialog
		v-model="isLocalDialogVisible"
		@click:outside="closeDialogRevisionNp()"
		width="1000"
	>
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5"
			>
				<v-row>
					<v-col>Пересмотр НП:</v-col>
				</v-row>
			</v-card-title>

			<v-card-text class="text-subtitle-2 text-left">
				<v-row dense class="align-center">
					<v-col cols="8">
						<span>Дата: {{ date }}</span>
					</v-col>
					<v-col cols="4" class="d-flex justify-end">
						<v-btn
							v-if="!flagManual"
							x-small
							color="#2d2d2d"
							dark
							:disabled="!shiftId"
							@click="goToShift()"
						>
							Перейти в смену
						</v-btn>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col v-if="!flagManual" cols="6">
						<span>Смена:</span>
						<v-text-field v-model="shift" solo dense disabled></v-text-field>
					</v-col>
					<v-col v-if="flagManual" cols="6">
						<span>Откуда:</span>
						<v-text-field
							v-model="localWhere"
							solo
							dense
							disabled
						></v-text-field>
					</v-col>
				</v-row>
				<v-row v-if="!flagManual" dense>
					<v-col cols="6">
						<span>Мастер:</span>
						<v-text-field v-model="master" solo dense disabled></v-text-field>
					</v-col>
					<v-col v-if="operator" cols="6">
						<span>Оператор:</span>
						<v-text-field v-model="operator" solo dense disabled></v-text-field>
					</v-col>
				</v-row>
				<v-row dense >
					<v-col>
						<span>Модель:</span>
						<div
							class="readonly-colored-field"
							:style="{ color: seriesDevelopmentColor || '#6f757c' }"
						>
							{{ model }}
						</div>
					</v-col>
					<v-col>
						<span>Артикль:</span>
						<div
							class="readonly-colored-field"
							:style="{ color: seriesDevelopmentColor || '#6f757c' }"
						>
							{{ article }}
						</div>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Пересматриваемый дефект:</span>
						<div class="readonly-colored-field">
							<div v-if="reviewDefectLvl1 || reviewDefectLvl2">
								<div v-if="reviewDefectLvl1">{{ reviewDefectLvl1 }}</div>
								<div v-if="reviewDefectLvl2">{{ reviewDefectLvl2 }}</div>
							</div>
							<div v-else>{{ reviewDefect || '-' }}</div>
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
						<span>Брак/НП (кол-во):</span>
						<v-text-field v-model="item.quantity" solo dense></v-text-field>
					</v-col>
					<v-col cols="3">
						<span>Дефект 1 уровня:</span>
						<v-autocomplete
							v-model="item.category1lvl"
							:items="defectsLvl1"
							item-text="title"
							:item-value="item => String(item.id)"
							solo
							dense
							@change="onChangeLevel1(item, index)"
						></v-autocomplete>
					</v-col>
					<v-col cols="3">
						<span>Дефект 2 уровня:</span>
						<v-autocomplete
							v-model="item.category"
							:items="getLvl2Options(item.category1lvl)"
							item-text="title"
							:item-value="item => String(item.id)"
							solo
							dense
							@change="onChangeLevel2(item, $event)"
						></v-autocomplete>
					</v-col>
					<v-col cols="3">
						<span>Брак/НП:</span>
						<v-autocomplete
							v-model="item.npNrft"
							:items="npNrft"
							item-text="title"
							item-value="value"
							solo
							dense
						></v-autocomplete>
					</v-col>

					<v-col cols="1" v-if="nokItems.length > 1">
						<v-btn text small class="mt-7" @click="deleteDefectGroup(index)">
							<v-img
								width="30"
								src="../../../public/icon-project/delete-outline.svg"
							></v-img>
						</v-btn>
					</v-col>
				</v-row>
				<div class="text-right">
					<v-btn text small @click="addNokItem">
						Добавить брак
						<v-img
							src="../../../public/icon-project/add-downtime-icon.svg"
							width="30"
							class="ml-5"
						></v-img>
					</v-btn>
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
					@click="closeDialogRevisionNp()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					:disabled="isSaveButtonDisabled"
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					@click="completeRevicion()"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { httpServer } from '@/api/httpClient'

export default {
	// пропсы из родительского компонента
	props: {
		isShowDialogRevicionNp: Boolean,
		accentBackground: String,
		buttonCanselBackground: String,
		accentBackgroundColor: String,

		date: String,
		shift: String,
		shiftId: [String, Number],
		master: String,
		operator: [String, Number],
		model: String,
		article: String,
		reviewDefect: {
			type: String,
			default: '',
		},
		reviewDefectLvl1: {
			type: String,
			default: '',
		},
		reviewDefectLvl2: {
			type: String,
			default: '',
		},
		seriesDevelopmentColor: {
			type: String,
			default: '#6f757c',
		},
		revisionQuantity: Number,
		okProductsQuantity: Number,
		nokProductsQuantity: Number,

		nokItems: Array,
		categories: Array,
		flagManual: Boolean,
		where: String,
		quantity: Number,
		npNrft: Array,
		npNrftValue: String,
		workers: Array,
		worker: String,
		comment: String,
	},

	data() {
		return {
			isLocalDialogVisible: this.isShowDialogRevicionNp,
			defectFields: [
				[
					{
						fieldTitle: 'Брак (кол-во):',
					},
					{
						fieldTitle: 'Категория брака:',
					},
				],
			],
			localRevisionQuantity: this.revisionQuantity,
			localOkProductsQuantity: this.okProductsQuantity,
			localWhere: this.where,
			errorMessage: null,
			localNpNrftValue: this.npNrftValue,
			localWorker: this.worker,
			localComment: this.comment,
			defectsLvl1: [],
			defectsLvl2ByLvl1: {},
		}
	},

	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		isShowDialogRevicionNp(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:isShowDialogRevicionNp', newVal)
			if (newVal) {
				this.ensureDefectRowsShape()
				this.loadDefectsLvl1()
			}
		},
		where(newVal) {
			this.localWhere = newVal
		},
		localWhere(newVal) {
			this.$emit('update:where', newVal)
		},
		revisionQuantity(newVal) {
			this.localRevisionQuantity = newVal
		},
		localRevisionQuantity(newVal) {
			this.$emit('update:revisionQuantity', newVal)
		},
		okProductsQuantity(newVal) {
			this.localOkProductsQuantity = newVal
		},
		localOkProductsQuantity(newVal) {
			this.$emit('update:okProductsQuantity', newVal)
		},
		localNpNrftValue(newVal) {
			this.$emit('update:npNrftValue', newVal)
		},
		localComment(newVal) {
			this.$emit('update:comment', newVal)
		},

		localWorker(newVal) {
			this.$emit('update:worker', newVal)
		},
	},
	methods: {
		ensureDefectRowsShape() {
			this.nokItems.forEach(item => {
				if (item.category1lvl === undefined) this.$set(item, 'category1lvl', null)
				if (item.category1lvl) this.loadDefectsLvl2(item.category1lvl)
			})
		},
		async loadDefectsLvl1() {
			try {
				const response = await httpServer.post('/defects/defects_1lvl_get', {})
				this.defectsLvl1 = Array.isArray(response?.data) ? response.data : []
				await this.loadAllDefectsLvl2()
			} catch (error) {
				this.defectsLvl1 = []
			}
		},
		async loadAllDefectsLvl2() {
			try {
				const response = await httpServer.post('/defects/defects_2lvl_get', {})
				const allLvl2 = Array.isArray(response?.data) ? response.data : []
				const grouped = {}
				allLvl2.forEach(item => {
					const parentId =
						item?.id_1lvl ??
						item?.id1lvl ??
						item?.id_lvl_1 ??
						item?.defect_1lvl_id ??
						item?.new_id_defect_1lvl
					if (parentId == null) return
					const key = String(parentId)
					if (!grouped[key]) grouped[key] = []
					grouped[key].push(item)
				})
				this.defectsLvl2ByLvl1 = grouped
			} catch (error) {
				this.defectsLvl2ByLvl1 = {}
			}
		},
		async loadDefectsLvl2(level1Id) {
			if (!level1Id) return
			const key = String(level1Id)
			if (this.defectsLvl2ByLvl1[key]) return
			this.$set(this.defectsLvl2ByLvl1, key, [])
		},
		onChangeLevel1(item) {
			item.category = null
			if (item.category1lvl) this.loadDefectsLvl2(String(item.category1lvl))
		},
		getLvl2Options(level1Id) {
			const fromCache = Object.values(this.defectsLvl2ByLvl1 || {}).flat()
			const merged = [...fromCache]
			const uniqMap = new Map()
			merged.forEach(item => {
				if (item?.id != null) uniqMap.set(String(item.id), item)
			})
			const allLvl2 = Array.from(uniqMap.values())
			if (!level1Id) return allLvl2
			return allLvl2.filter(item => {
				const parentId =
					item?.id_1lvl ??
					item?.id1lvl ??
					item?.id_lvl_1 ??
					item?.defect_1lvl_id ??
					item?.new_id_defect_1lvl
				return String(parentId) === String(level1Id)
			})
		},
		onChangeLevel2(item, selectedId) {
			const level2Id =
				(selectedId && typeof selectedId === 'object'
					? selectedId.id
					: selectedId) ??
				item?.category
			if (!level2Id) return
			const allLvl2 = this.getLvl2Options(null)
			const selectedLvl2 = allLvl2.find(
				level2 => String(level2.id) === String(level2Id)
			)
			const parentLevel1Id =
				selectedLvl2?.id_1lvl ??
				selectedLvl2?.id_lvl_1 ??
				selectedLvl2?.defect_1lvl_id ??
				selectedLvl2?.new_id_defect_1lvl ??
				null
			if (!parentLevel1Id) return
			if (String(item.category1lvl) !== String(parentLevel1Id)) {
				this.$set(item, 'category1lvl', String(parentLevel1Id))
			}
			this.$set(item, 'category', String(level2Id))
			this.loadDefectsLvl2(String(parentLevel1Id))
		},
		addNokItem() {
			this.$emit('addNokItem')
		},
		completeRevicion() {
			if (this.isSaveButtonDisabled) {
				return
			}
			this.$emit(
				'completeRevicion',
				this.reviewedQuantity,
				this.localOkProductsQuantity,
				this.nokItems,
				this.localWorker,
				this.localComment
			)
			this.localOkProductsQuantity = null
			this.localWorker = ''
			this.localComment = null
		},
		closeDialogRevisionNp() {
			this.$emit('closeDialogRevisionNp')
			this.localOkProductsQuantity = null
			this.localWorker = ''
			this.localComment = ''
		},
		deleteDefectGroup(index) {
			this.$emit('deleteDefectGroup', index)
		},
		goToShift() {
			if (!this.shiftId) return
			this.$router.push(
				`/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/${this.shiftId}`
			)
		},
		validateInput(value) {
			const numValue = Number(value)
			if (numValue > this.quantity) {
				this.errorMessage = `Значение не должно превышать ${this.quantity}`
			} else {
				this.errorMessage = null
			}
		},
	},
	computed: {
		okValue() {
			if (
				this.localOkProductsQuantity === null ||
				this.localOkProductsQuantity === undefined ||
				this.localOkProductsQuantity === ''
			) {
				return 0
			}

			const value = Number(this.localOkProductsQuantity)
			return Number.isFinite(value) ? value : -1
		},

		totalDefectsQuantity() {
			return this.nokItems.reduce((sum, item) => {
				if (
					item?.quantity === null ||
					item?.quantity === undefined ||
					item?.quantity === ''
				) {
					return sum
				}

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
			const reviewerRequired =
				this.localWorker !== null &&
				this.localWorker !== undefined &&
				this.localWorker !== ''

			const okIsEmpty =
				this.localOkProductsQuantity === null ||
				this.localOkProductsQuantity === undefined ||
				this.localOkProductsQuantity === ''
			const validOk =
				okIsEmpty || (this.okValue >= 0 && this.okValue <= revisionLimit)

			const defectsHaveNoNegative = this.nokItems.every(item => {
				if (
					item?.quantity === null ||
					item?.quantity === undefined ||
					item?.quantity === ''
				) {
					return true
				}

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
					if (value === null || value === undefined || value === '') {
						return 'Выберите кто пересмотрел'
					}
					return true
				},
			]
		},
		okQuantityRules() {
			return [
				value => {
					if (value === null || value === undefined || value === '') return true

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
