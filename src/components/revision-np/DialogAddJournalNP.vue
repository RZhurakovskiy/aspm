<template>
	<v-dialog v-model="isLocalDialogVisible" width="600px">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-5"
			>
				<v-row>
					<v-col>Добавление в ручной журнал {{ terms.gen }}:</v-col>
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
							:items="layoutAreas"
							item-text="area_title"
							item-value="id"
							v-model="localAreaId"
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
						<span>Артикль:</span>
						<v-autocomplete
							:no-data-text="articleNoDataText"
							v-model="localArticle"
							:search-input.sync="localSearchInput"
							:items="articles"
							:item-text="articleItemText"
							item-value="materialoldid"
							:loading="!isBorLocation && isArticlesLoading"
							:label="localArticle"
							solo
							dense
							@change="onArticleChange"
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
							:no-data-text="categoryNoDataText"
							:items="categoryItems"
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
					@click="submit()"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { mapActions, mapState } from 'vuex'
import CalendarLine from '@/components/CalendarLine.vue'
import { BASE_LOCATION } from '@/config/appEnv'
import { getTerms } from '@/constants/terminology'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

export default {
	props: {
		isShowDialogAddJournal: Boolean,
	},
	components: {
		CalendarLine,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			terms: getTerms(),
			localDate: null,
			localRevisionQuantity: null,
			localAreaId: null,
			localModel: null,
			localArticle: null,
			localSearchInput: null,
			localSelectedItem: null,
			localWorker: null,
		}
	},

	watch: {
		isShowDialogAddJournal(isVisible) {
			if (!isVisible) {
				this.resetForm()
			}
		},
		// на Бору модель приходит из результатов поиска по SAP номеру
		manualEntryModelName(modelName) {
			this.localModel = modelName
		},
		localSearchInput(query) {
			this.searchArticles(query)
		},
		// категории брака зависят от участка, поэтому при смене «Откуда» список и выбор обновляются
		localAreaId(areaId) {
			this.localSelectedItem = null
			if (areaId) {
				this.fetchAreaDefectCategories(areaId)
			}
		},
	},
	methods: {
		...mapActions('revisionNp', [
			'searchArticles',
			'fetchAreaDefectCategories',
			'resetManualEntryDraft',
		]),
		resetForm() {
			this.localDate = null
			this.localAreaId = null
			this.localModel = null
			this.localArticle = null
			this.localSearchInput = null
			this.localSelectedItem = null
			this.localWorker = null
			this.localRevisionQuantity = null
			this.resetManualEntryDraft()
		},
		submit() {
			if (!this.isFormValid) return

			this.$emit('submit', {
				date: this.localDate,
				areaId: this.localAreaId,
				where: this.selectedAreaTitle,
				model: this.localModel,
				article: this.localArticle,
				quantity: this.localRevisionQuantity,
				category: this.localSelectedItem,
				workerId: this.localWorker,
			})
			this.resetForm()
		},
		/**
		 * Вне Бора модель подставляется из выбранного артикула справочника.
		 * На Боре модель приходит из результатов поиска (см. watcher manualEntryModelName).
		 */
		onArticleChange(value) {
			if (this.isBorLocation) return
			const selected = this.articles.find(item => item.materialoldid === value)
			this.localModel = selected?.materialname || null
		},
	},
	computed: {
		...mapState('revisionNp', [
			'layoutAreas',
			'workers',
			'areaDefectCategories',
			'isAreaDefectCategoriesLoading',
			'articles',
			'isArticlesLoading',
			'manualEntryModelName',
		]),
		isLocalDialogVisible: {
			get() {
				return this.isShowDialogAddJournal
			},
			set(isVisible) {
				this.$emit('update:isShowDialogAddJournal', isVisible)
			},
		},
		selectedAreaTitle() {
			return this.layoutAreas.find(area => area.id === this.localAreaId)?.area_title
		},
		isBorLocation() {
			return BASE_LOCATION === 'Bor'
		},
		/** На Боре - поле для удалённого поиска, вне Бора - «артикул - название», по обеим частям работает поиск */
		articleItemText() {
			if (this.isBorLocation) return 'materialoldid'
			return item => {
				const article = item?.materialoldid || ''
				const name = (item?.materialname || '').trim()
				return article && name ? `${article} - ${name}` : article || name
			}
		},
		articleNoDataText() {
			if (this.isBorLocation) return 'Введите артикль'
			if (this.isArticlesLoading) return 'Загрузка справочника...'
			return this.articles.length ? 'Нет совпадений' : 'Справочник пуст'
		},
		/**
		 * Категории показываются только для участка, выбранного в «Откуда»: в store до этого лежат категории
		 * участка самой страницы, а на время загрузки - категории прежнего участка.
		 */
		categoryItems() {
			return this.localAreaId && !this.isAreaDefectCategoriesLoading ? this.areaDefectCategories : []
		},
		/** Пустой список - это «выберите участок», «идёт загрузка» или «у участка нет категорий». */
		categoryNoDataText() {
			if (!this.localAreaId) return 'Сначала выберите участок в поле «Откуда»'
			if (this.isAreaDefectCategoriesLoading) return 'Загрузка...'
			return 'На этом участке нет категорий брака'
		},
		isFormValid() {
			const quantity = Number(this.localRevisionQuantity)
			return Boolean(
				this.localDate &&
					this.localAreaId &&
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
