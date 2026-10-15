﻿﻿<template>
	<div class="mb-10 text-subtitle-2">
		<!-- Полоса заголовка как в WorkPlaceList -->
		<v-row class="mb-3" dense>
			<v-col>
				<PageHeader :title="pageTitle" />
			</v-col>
		</v-row>

		<!-- Панель управления: фильтры + пересмотренные -->
		<div class="controls-bar">
			<div class="controls-left">
				<div class="control-item">
					<span>Показать фильтры</span>
					<v-switch
						class="ml-3"
						@change="showFilter()"
						color="#2d2d2d"
					></v-switch>
				</div>
				<div class="control-item">
					<FilterChecker
						class="ml-3"
						@filterChecker="filterCheckerTable"
						:checkerValue.sync="checkerValue"
					/>
				</div>
			</div>
			<div class="controls-right">
				<v-btn
					v-if="isShowFilter"
					small
					class="white--text mr-3"
					color="#718896"
					@click="resetFilter()"
				>
					Сбросить фильтр
				</v-btn>
				<v-btn
					small
					color="#2d2d2d"
					dark
					class="add-btn"
					@click="isShowDialogAddJournalNP()"
				>
					Добавление в ручной журнал НП
				</v-btn>
			</div>
		</div>

		<!-- Фильтры -->
		<v-card v-if="isShowFilter" class="filters-card">
			<FilteredTable
				:dateStart.sync="dateStart"
				:isShowPreloader="isShowPreloader"
				:dateEnd.sync="dateEnd"
				:areasList="areasList"
				:areaId.sync="areaId"
			/>
		</v-card>

		<div class="table-container">
			<v-overlay
				v-if="isShowPreloader && !arrayLengthStatus"
				class="preloader"
				color="#fff"
				opacity="1"
			>
				<v-progress-circular indeterminate color="#2D2D2D" size="32" />
				<p class="black--text mt-2">Загрузка данных...</p>
			</v-overlay>
			<RevisionNpTable
				v-else
				@isShowDialogRevisionNp="isShowDialogRevisionNp"
				:dataModel="dataModel"
				:showReviewed="checkerValue"
				:historyCache="historyCache"
				:historyLoading="historyLoading"
				:fetchHistory="fetchHistory"
			/>
			<v-pagination
				v-if="!arrayLengthStatus"
				color="#2D2D2D"
				v-model="page"
				:length="qntPages"
				@input="changePage"
				class="mt-5"
			></v-pagination>
		</div>

		<EmptyState v-if="arrayLengthStatus" message="Список пуст" />
		<DialogRevisionNp
			@completeRevicion="completeRevicion"
			@addNokItem="addNokItem"
			@closeDialogRevisionNp="closeDialogRevisionNp"
			@deleteDefectGroup="deleteDefectGroup"
			:isShowDialogRevicionNp.sync="isShowDialogRevicionNp"
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:date="date"
			:shift="shift"
			:shiftId="shiftId"
			:master="master"
			:operator="operator"
			:model="model"
			:article="article"
			:reviewDefect="reviewDefect"
			:reviewDefectLvl1="reviewDefectLvl1"
			:reviewDefectLvl2="reviewDefectLvl2"
			:seriesDevelopmentColor="seriesDevelopmentColor"
			:revisionQuantity="revisionQuantity"
			:okProductsQuantity="okProductsQuantity"
			:nokProductsQuantity="nokProductsQuantity"
			:nokCategory="nokCategory"
			:nokItems="nokItems"
			:categories="categories"
			:where="where"
			:flagManual="flagManual"
			:quantity="quantity"
			:npNrft="npNrft"
			:npNrftValue="npNrftValue"
			:workers="workers"
			:worker="worker"
			:comment="comment"
		/>

		<MessageSnackbar
			:showSnackbar.sync="showSnackbar"
			:backgroundSnackbarMessage="backgroundSnackbarMessage"
			:textSnackbarMessage="textSnackbarMessage"
		/>

		<DialogAddJournalNP
			@completeAddJournalNP="completeAddJournalNP"
			@addNokItem="addNokItem"
			@deleteDefectGroup="deleteDefectGroup"
			:isShowDialogAddJournal.sync="isShowDialogAddJournal"
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:searchInput.sync="searchInput"
			:date="date"
			:where="where"
			:areasList="areasList"
			:model="model"
			:article="article"
			:revisionQuantity="revisionQuantity"
			:okProductsQuantity="okProductsQuantity"
			:nokProductsQuantity="nokProductsQuantity"
			:nokCategory="nokCategory"
			:nokItems.sync="nokItems"
			:category="category"
			:categories="categories"
			:articles="articles"
			:articlesLoading="articlesLoading"
			:selectedItem="selectedItem"
			:workers="workers"
		/>
	</div>
</template>

<script>
// Импорты дочерних компонентов

import PageHeader from '@/components/general-ui/PageHeader.vue'
import EmptyState from '@/components/general-ui/EmptyState.vue'

import DialogRevisionNp from '@/components/revision-np/DialogRevisionNp.vue'
import FilteredTable from '@/components/revision-np/FilteredTable.vue'
import RevisionNpTable from '@/components/revision-np/RevisionNpTable.vue'

import FilterChecker from '@/components/general-ui/FilterChecker.vue'
import MessageSnackbar from '@/components/general-ui/message-ui/MessageSnackbar.vue'
import DialogAddJournalNP from '@/components/revision-np/DialogAddJournalNP.vue'

// импорт функции проверки аторизации

import { getMaterialName } from '@/api/general-api/getMaterialName.js'
import { BASE_LOCATION } from '@/config/appEnv'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

import { httpServer } from '@/api/httpClient'
export default {
	// регистрация дочерних компонентов
	components: {
		PageHeader,
		EmptyState,
		MessageSnackbar,

		FilteredTable,
		RevisionNpTable,
		DialogRevisionNp,

		FilterChecker,
		DialogAddJournalNP,
	},
	data() {
		return {
			areasList: [],
			areaId: '',
			// v-model переменные передаваемые props в компонент MessageSnackbar.vue
			showSnackbar: false,
			backgroundSnackbarMessage: '',
			textSnackbarMessage: '',

			isShowDialogAddJournal: false,
			isShowFilter: false,

			page: 1, //  Передается props, мутирует
			qntPages: null, // присвоить знаечние из API. Передается props

			isShowDialogRevicionNp: false,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			dataModel: [],

			revisionApiObject: null,
			historyCache: {},
			historyLoading: {},

			searchInput: '',
			// пропсы передаваемые в компонент диалогового онка пересмотра
			modelRevisionId: null, // modelRevisionId не передается в props
			date: '',
			shift: '',
			shiftId: null,
			master: '',
			operator: '',
			model: '',
			article: '',
			reviewDefect: '',
			reviewDefectLvl1: '',
			reviewDefectLvl2: '',
			seriesDevelopmentColor: '#6f757c',
			revisionQuantity: null,
			okProductsQuantity: null,
			nokProductsQuantity: null,
			nokCategory: '',
			category: '',
			nokItems: [{ quantity: '', category1lvl: null, category: null, npNrft: '' }],
			categories: [],
			checkerValue: false,
			npInfoApi: [],
			areaTitle: '',
			productionTitle: '',
			layoutId: null,
			where: '',
			selectedItem: null,
			dateStart: '',
			dateEnd: '',
			workers: [],
			// dateStart: new Date(new Date() - 60000 * 60 * 24 * 7).toLocaleDateString(),
			// dateEnd: new Date().toLocaleDateString(),
			isShowPreloader: false,

			arrayLengthStatus: false, // индикация для проверки длины массива. Используется в условной отрисовки сообщения, что данные пустые, взамен на прямую проверку длины массива в v-if
			defectId: null,
			articles: [],
			articlesLoading: false,
			flagManual: false,
			manualId: null,
			objectRevision: null,
			quantity: null,
			npNrft: [
				{
					value: 'НП',
					title: 'НП',
				},
				{
					value: 'Брак',
					title: 'Брак',
				},
			],
			npNrftValue: '',
			worker: '',
			comment: '',
		}
	},
	async created() {
		await this.getProductionByArea()
		await this.getAreaLayout()
		await this.getRevisionNpList()
		this.getListDefectLayout()
	},
	watch: {
		searchInput(newVal) {
			// вне Бора артикулы берутся из справочника целиком, удалённый поиск не нужен
			if (!this.isBorLocation) return
			if (newVal != null) {
				if (newVal.length > 6) {
					this.getAutocompleteItems(newVal)
				}
			}
		},
		dateStart(newValue) {
			this.dateStart = newValue
			this.getRevisionNpList()
		},
		dateEnd(newValue) {
			this.dateEnd = newValue
			if (this.validateDates()) {
				this.getRevisionNpList()
			}
		},
		areaId(newValue) {
			this.areaId = newValue

			this.getRevisionNpList()
		},
	},
	methods: {
		resetFilter() {
			this.areaId = ''
			this.dateStart = null
			this.dateStart = null
		},
		getWorkers() {
			httpServer
				.post('/ControlList/getWorkers ', {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(async res => {
					this.workers = res.data
					this.workers = this.workers.map(el => ({
						...el,
						fullName: el.surname + ' ' + el.name,
					}))
				})
				.catch(error => {
					console.log(error)
				})
		},
		deleteDefectGroup(index) {
			this.nokItems.splice(index, 1)
		},
		getListDefectLayout() {
			httpServer
				.post('/master_workplace/list_defects_area', {
					id_area: this.$route.params.id,
				})
				.then(response => {
					this.categories = response.data.defects
				})
				.catch(error => {
					console.log(error)
				})
		},
		getAutocompleteItems(value) {
			getMaterialName(value)
				.then(response => {
					this.model = response.data[0].materialname
					this.articles = response.data
				})
				.catch(() => {})
		},
		/**
		 * Загружает справочник артикулов целиком (пустой запрос) для локаций, кроме Бора.
		 * Повторно не запрашивается, пока в списке уже есть данные.
		 */
		async loadArticlesCatalog() {
			if (this.articlesLoading || this.articles.length) return
			this.articlesLoading = true
			try {
				const response = await getMaterialName('')
				this.articles = Array.isArray(response?.data) ? response.data : []
			} catch (error) {
				console.error('Не удалось загрузить справочник артикулов:', error)
				this.articles = []
				this.showSnackbar = true
				this.backgroundSnackbarMessage = 'error'
				this.textSnackbarMessage = 'Не удалось загрузить справочник артикулов'
			} finally {
				this.articlesLoading = false
			}
		},
		filterCheckerTable(checkerValue) {
			this.checkerValue = checkerValue
			this.getRevisionNpList(checkerValue)
			const isRevised = this.dataModel
				.flatMap(item => item.modelData)
				.some(model => model.remainderIndicator === 'ПЕРЕСМОТРЕНО')

			if (this.arrayLengthStatus) {
				this.showSnackbar = true
				this.backgroundSnackbarMessage = 'orange'
				this.textSnackbarMessage = 'Список данных для фильтрации пуст'
			}
		},

		async getAreaLayout() {
			try {
				if (!this.layoutId) {
					await this.getProductionByArea()
				}
				if (!this.layoutId) return

				const response = await httpServer.post(
					'/andon/getControlPoinsList',
					{
						id: this.layoutId,
						status: 'active',
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				const layout = Array.isArray(response?.data) ? response.data[0] : null
				const areas =
					Array.isArray(layout?.areas) && Array.isArray(layout.areas[0])
						? layout.areas[0]
						: Array.isArray(layout?.areas)
						? layout.areas
						: []

				this.areasList = areas
				const currentArea = areas.find(
					area => String(area.id) === String(this.$route.params.id)
				)
				this.areaTitle =
					currentArea?.area_title || currentArea?.title || this.areaTitle
			} catch (error) {
				console.log(error)
			}
		},
		async getProductionByArea() {
			try {
				const response = await httpServer.post(
					'/andon/get_area_2_id_title',
					{ id: this.$route.params.id },
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				this.productionTitle = response?.data?.layouts_titlle || ''
				this.layoutId = response?.data?.layout_id || this.layoutId
				this.areaTitle = response?.data?.area_title || this.areaTitle
			} catch (error) {
				console.log(error)
			}
		},
		async getRevisionNpList(checkerValue = this.checkerValue) {
			this.isShowPreloader = true

			let limitPage = 10
			try {
				const response = await httpServer.post(
					'/revision_np/revision_np_get',
					{
						layout_id: this.layoutId,
						area_id: this.areaId,
						page: this.page,
						limit: limitPage,
						flag_revision_check:
							checkerValue === true ? 'ПЕРЕСМОТРЕНО' : 'НЕ ПЕРЕСМОТРЕНО',
						startDate: this.dateStart,
						endDate: this.dateEnd,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				this.dataModel = response.data.dataModel
				this.dataModel.length === 0 ? (this.arrayLengthStatus = true) : false
				this.qntPages = response.data.count_page
				this.isShowPreloader = false

				// this.dataModel.forEach((elem) => {
				//   elem.modelData.map((item, index) => {
				//     if (index % 2 === 1) {
				//       item.comment = "Тестовый комментарий просто для того чтобы был. Комментарий не несет в себе никакого смысла";
				//     } else {
				//       item.comment = "";
				//     }
				//   });
				// });
			} catch (err) {
				console.log(err)
			}
		},
		showFilter() {
			this.isShowFilter = !this.isShowFilter
			if (!this.isShowFilter) {
				this.resetFilter()
			}
		},
		isShowDialogAddJournalNP() {
			this.getWorkers()
			this.isShowDialogAddJournal = true
			if (!this.isBorLocation) {
				this.loadArticlesCatalog()
			}
		},
		completeAddJournalNP(
			date,
			where,
			model,
			article,
			revisionQuantity,
			selectedItem,
			worker
		) {
			let areaId = this.$route.params.id
			const selectedWorker = this.workers.find(w => String(w.id) === String(worker))
			const masterName = selectedWorker ? selectedWorker.fullName : null
			httpServer
				.post('/revision_np/revision_np_set_defects_typical_insert', {
					area_id: areaId,
					layout_id: this.layoutId,
					date: date,
					model: model,
					article: article,
					where: where,
					nrft: selectedItem.title,
					nrft_id: selectedItem.id,
					quant_nrft: revisionQuantity,
					master_id: worker,
					master_name: masterName,
				})
				.then(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = 'success'
					this.textSnackbarMessage = 'Успешное ручное добавление в журнал НП'
					this.getRevisionNpList()
					this.isShowDialogAddJournal = false
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = 'error'
					this.textSnackbarMessage = 'Ошибка ручного добавления в журнал НП'
				})
		},

		changePage() {
			this.getRevisionNpList()
		},
		isShowDialogRevisionNp(model, date) {
			this.getWorkers()

			this.manualId = model.id_manual
			this.flagManual = model.flag_manual
			this.defectId = model.defects_id
			this.date = date
			this.modelRevisionId = model.id
			this.where = model.where
			this.shift = model.shift
			this.shiftId = model.id_shift || null
			this.master = model.master || ''
			this.operator = model.operator || ''
			this.model = model.model
			this.article = model.article
			this.reviewDefect = model.defect || ''
			this.reviewDefectLvl1 = model.defect_1lvl || ''
			this.reviewDefectLvl2 = model.defect_2lvl || ''
			this.seriesDevelopmentColor = model.series_development_color || '#6f757c'
			this.isShowDialogRevicionNp = true
			this.quantity = Number(model.total_quantity ?? model.remainderQnt ?? 0)
			this.objectRevision = model
		},
		async fetchHistory(revisionNpId) {
			if (!revisionNpId) return
			if (this.historyCache[revisionNpId]) return
			if (this.historyLoading[revisionNpId]) return

			this.$set(this.historyLoading, revisionNpId, true)
			try {
				const response = await httpServer.post('/revision_np/revision_np_history_get', {
					revision_np_id: revisionNpId,
				})
				this.$set(this.historyCache, revisionNpId, response.data)
			} catch (error) {
				console.log(error)
			} finally {
				this.$set(this.historyLoading, revisionNpId, false)
			}
		},
		addNokItem() {
			this.nokItems.push({ quantity: '', category1lvl: null, category: null, npNrft: '' })
		},
		completeRevicion(
			revisionQuantity,
			okProductsQuantity,
			nokItems,
			worker,
			comment
		) {
			const handleAfterSave = response => {
				const revisionNpId = response?.data?.revision_np_id || null
				if (revisionNpId) {
					this.$delete(this.historyCache, revisionNpId)
					this.$delete(this.historyLoading, revisionNpId)
					this.fetchHistory(revisionNpId)
				}
				this.getRevisionNpList(this.checkerValue)
			}

			if (!this.flagManual) {
				httpServer
					.post('/revision_np/revision_np_set_defects', {
						id: this.modelRevisionId,
						revision: revisionQuantity,
						id_defect: this.defectId,
						gp: okProductsQuantity,
						scrap: nokItems,
						nrft_editor: worker,
						comment: comment,
					})
					.then(response => {
						handleAfterSave(response)
					})
					.catch(error => {
						console.log(error)
					})
					.finally(() => {
						this.clearForm()
						this.isShowDialogRevicionNp = false
					})
			} else {
				httpServer
					.post('/revision_np/revision_np_set_defects_typical', {
						revision: revisionQuantity,
						gp: okProductsQuantity,
						scrap: nokItems,
						id_defects_nrft: this.objectRevision.manual_id_defects_nrft,
						nrft_editor: worker,
						comment: comment,
					})
					.then(response => {
						handleAfterSave(response)
					})
					.catch(error => {
						console.log(error)
					})
					.finally(() => {
						this.clearForm()
						this.isShowDialogRevicionNp = false
					})
			}
		},

		closeDialogRevisionNp() {
			this.clearForm()
			this.isShowDialogRevicionNp = false
		},

		clearForm() {
			this.modelRevisionId = null
			this.date = null
			this.shift = ''
			this.shiftId = null
			this.master = ''
			this.operator = ''
			this.model = ''
			this.article = ''
			this.reviewDefect = ''
			this.reviewDefectLvl1 = ''
			this.reviewDefectLvl2 = ''
			this.seriesDevelopmentColor = '#6f757c'
			this.nokItems = [{ quantity: '', category1lvl: null, category: null, npNrft: '' }]
		},

		validateDates() {
			if (this.dateStart > this.dateEnd) {
				this.showSnackbar = true
				this.backgroundSnackbarMessage = 'orange'
				this.textSnackbarMessage =
					"Выбранная дата 'ДО' больше выбранной даты 'ОТ', скорректируйте выбор диапазона дат"
			}
		},
	},
	computed: {
		isBorLocation() {
			return BASE_LOCATION === 'Bor'
		},
		selectedAreaTitle() {
			if (!this.areaId) return ''
			const selectedArea = (this.areasList || []).find(
				area => String(area.id) === String(this.areaId)
			)
			return selectedArea?.area_title || selectedArea?.title || ''
		},
		pageTitle() {
			const headerTarget =
				this.selectedAreaTitle ||
				this.productionTitle ||
				this.areaTitle ||
				''
			return 'Журнал НП' + ' / ' + headerTarget
		},
	},
}
</script>
<style scoped>
.add-btn {
	letter-spacing: 0.2px;
}
.controls-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	padding: 12px 16px;
	background: #f5f6f7;
	border-radius: 10px;
	margin-bottom: 12px;
}
.controls-left {
	display: flex;
	align-items: center;
	gap: 24px;
	flex-wrap: wrap;
}
.control-item {
	display: flex;
	align-items: center;
	gap: 8px;
}
.controls-right {
	display: flex;
	align-items: center;
}
.filters-card {
	padding: 12px 16px;
	margin-bottom: 16px;
}
.table-container {
	position: relative;
	width: 100%;
}
.table-container .preloader {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	display: flex;
	justify-content: center;
	align-items: center;
	z-index: 10;
}
</style>












