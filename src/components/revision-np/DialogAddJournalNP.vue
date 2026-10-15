<template>
	<v-dialog v-model="isLocalDialogVisible" width="600px">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5"
			>
				<v-row>
					<v-col>Добавление в ручной журнал НП:</v-col>
				</v-row>
			</v-card-title>

			<v-card-text class="text-subtitle-2 text-left">
				<v-row dense>
					<v-col>
						<div class="d-flex">
							<span class="mt-2">Дата:</span>
							<CalendarLine
								v-model="localDate"
								class="ml-2"
								style="width: 1000px"
							/>
						</div>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Откуда:</span>
						<v-autocomplete
							solo
							dense
							:items="areasList"
							item-text="area_title"
							item-value="area_title"
							v-model="localWhere"
						></v-autocomplete>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Кто добавил: </span>
						<v-autocomplete
							solo
							dense
							:items="workers"
							item-text="fullName"
							item-value="id"
							v-model="localWorker"
						></v-autocomplete>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Модель:</span>
						<v-text-field
							v-model="localModel"
							disabled
							solo
							dense
						></v-text-field>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Артикль:</span>
						<v-autocomplete
							:no-data-text="articleNoDataText"
							v-model="localArticle"
							:search-input.sync="localSearchInput"
							:items="localArticles"
							:item-text="articleItemText"
							item-value="materialoldid"
							:loading="!isBorLocation && articlesLoading"
							:label="localArticle"
							solo
							dense
							@change="onArticleChange"
						></v-autocomplete>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col>
						<span>Количество:</span>
						<v-text-field
							v-model="localRevisionQuantity"
							solo
							dense
						></v-text-field>
					</v-col>
				</v-row>

				<v-row dense>
					<v-col>
						<span>Категория брака:</span>
						<v-autocomplete
							v-model="localSelectedItem"
							:items="categories"
							item-text="title"
							item-value="id"
							return-object
							solo
							dense
						></v-autocomplete>
					</v-col>
				</v-row>
			</v-card-text>
			<v-divider></v-divider>
			<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="isLocalDialogVisible = false"
				>
					ОТМЕНА
				</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						:disabled="!isFormValid"
						@click="completeAddJournalNP()"
					>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import CalendarLine from '@/components/CalendarLine.vue'
import { BASE_LOCATION } from '@/config/appEnv'

export default {
	// пропсы из родительского компонента
	props: {
		isShowDialogAddJournal: Boolean,
		accentBackground: String,
		buttonCanselBackground: String,
		accentBackgroundColor: String,
		date: String,
		where: String,
		model: String,
		article: String,
		revisionQuantity: Number,
		nokProductsQuantity: Number,
		nokCategory: String,
		nokItems: Array,
		categories: Array,
		articles: Array,
		articlesLoading: Boolean,
		searchInput: String,
		selectedItem: Object,
		workers: Array,
		areasList: Array,
	},
	components: {
		CalendarLine,
	},
	data() {
		return {
			isLocalDialogVisible: this.isShowDialogRevicionNp,
			localDate: null,

			localRevisionQuantity: this.revisionQuantity,

			localWhere: this.where,
			localModel: this.model,
			localArticle: this.article,
			localArticles: this.articles,
			localSearchInput: this.searchInput,
			localSelectedItem: this.selectedItem,
			localWorker: this.worker,
		}
	},

	watch: {
		isShowDialogAddJournal(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			if (!newVal) {
				this.resetForm()
			}
			this.$emit('update:isShowDialogAddJournal', newVal)
		},
		articles(newVal) {
			this.localArticles = newVal
		},
		localArticles(newVal) {
			this.$emit('update:articles', newVal)
		},
		revisionQuantity(newVal) {
			this.localRevisionQuantity = newVal
		},
		localRevisionQuantity(newVal) {
			this.$emit('update:revisionQuantity', newVal)
		},

		selectedItem(newVal) {
			this.localSelectedItem = newVal
		},
		localSelectedItem(newVal) {
			this.$emit('update:selectedItem', newVal)
		},

		model(newVal) {
			this.localModel = newVal
		},
		localModel(newVal) {
			this.$emit('update:model', newVal)
		},

		article(newVal) {
			this.localArticle = newVal
		},
		localArticle(newVal) {
			this.$emit('update:article', newVal)
		},

		where(newVal) {
			this.localWhere = newVal
		},
		localWhere(newVal) {
			this.$emit('update:where', newVal)
		},

		// остлеживаю изменения пропса для двухсторонней привязки через модификатор sync
		localSearchInput(val) {
			this.$emit('update:searchInput', val)
		},
		localWorker(newVal) {
			this.$emit('update:worker', newVal)
		},
	},
	methods: {
		resetForm() {
			this.localDate = null
			this.localWhere = null
			this.localModel = null
			this.localArticle = null
			this.localArticles = this.articles
			this.localSearchInput = null
			this.localSelectedItem = null
			this.localWorker = null
			this.localRevisionQuantity = null
		},
		completeAddJournalNP() {
			if (!this.isFormValid) return

			this.$emit(
				'completeAddJournalNP',
				this.localDate,
				this.localWhere,
				this.localModel,
				this.localArticle,
				this.localRevisionQuantity,
				this.localSelectedItem,
				this.localWorker
			)
			this.resetForm()
		},
		/**
		 * Вне Бора модель подставляется из выбранного артикула справочника.
		 * На Боре модель приходит от родителя после удалённого поиска.
		 */
		onArticleChange(value) {
			if (this.isBorLocation) return
			const selected = (this.localArticles || []).find(
				item => item.materialoldid === value
			)
			this.localModel = selected?.materialname || null
		},
		addNokItem() {
			this.$emit('addNokItem')
		},
		deleteDefectGroup(index) {
			this.$emit('deleteDefectGroup', index)
		},
	},
	computed: {
		isBorLocation() {
			return BASE_LOCATION === 'Bor'
		},
		/** На Боре — поле для удалённого поиска, вне Бора — «артикул — название», по обеим частям работает поиск */
		articleItemText() {
			if (this.isBorLocation) return 'materialoldid'
			return item => {
				const article = item?.materialoldid || ''
				const name = (item?.materialname || '').trim()
				return article && name ? `${article} — ${name}` : article || name
			}
		},
		articleNoDataText() {
			if (this.isBorLocation) return 'Введите артикль'
			if (this.articlesLoading) return 'Загрузка справочника...'
			return this.localArticles && this.localArticles.length
				? 'Нет совпадений'
				: 'Справочник пуст'
		},
		isFormValid() {
			const quantity = Number(this.localRevisionQuantity)
			return Boolean(
				this.localDate &&
					this.localWhere &&
					this.localWorker &&
					this.localModel &&
					this.localArticle &&
					this.localSelectedItem &&
					Number.isFinite(quantity) &&
					quantity > 0
			)
		},
	},
}
</script>
