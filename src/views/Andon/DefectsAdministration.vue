<template>
	<div>
		<div class="d-flex align-center mb-2">
			<GoBackButton />
			<PageTitle title="Администрирование дефектов" />
		</div>
		<div class="d-flex justify-space-between mt-2 mb-2">
			<SearchTextField />
			<AddDefectButton v-if="getFlagDefectsAdmin && !isLocation" />
		</div>

		<DefectsDataTable />
		<WindowAddDefect />
		<WindowAddDefectSecondLevel />
		<WindowEditSecondLevelDefect />
		<WindowEditOneLevelDefect />

		<SystemPreloader
			:is-loading="getIsLoading"
			:title="getLoadingTitle"
			:subtitle="getLoadingSubtitle"
			:show-progress="getShowProgress"
			:progress="getLoadingProgress"
		/>
	</div>
</template>

<script>
/**
 * Компонент страницы администрирования дефектов второго уровня.
 *
 * Основная страница для управления дефектами второго уровня.
 * Включает в себя функциональность поиска, отображения таблицы дефектов,
 * добавления/редактирования дефектов первого и второго уровня.
 *
 * @component
 * @example
 * <SecondLevelDefects />
 *
 * @description
 * Структура компонента:
 * - GoBackButton - кнопка возврата на предыдущую страницу
 *   (доступен в поиске по проекту: name: GoBackButton)
 * - PageTitle - заголовок страницы
 *   (доступен в поиске по проекту: name: PageTitle)
 * - SearchTextField - поле поиска по дефектам первого уровня
 *   (доступен в поиске по проекту: name: SearchTextField)
 * - AddDefectButton - кнопка открытия окна добавления дефекта первого уровня
 *   (доступен в поиске по проекту: name: AddDefectButton)
 * - DefectsDataTable - таблица дефектов первого уровня с раскрывающимся списком
 *   дефектов второго уровня, где доступны операции CRUD
 *   (доступен в поиске по проекту: name: DefectsDataTable)
 * - WindowAddDefect - модальное окно для добавления дефекта первого уровня
 *   (доступен в поиске по проекту: name: WindowAddDefect)
 * - WindowAddDefectSecondLevel - модальное окно для добавления дефекта второго уровня
 *   (доступен в поиске по проекту: name: WindowAddDefectSecondLevel)
 * - WindowEditSecondLevelDefect - модальное окно для редактирования дефекта второго уровня
 *   (доступен в поиске по проекту: name: WindowEditSecondLevelDefect)
 * - SystemPreloader - системный индикатор загрузки
 *   (доступен в поиске по проекту: name: SystemPreloaderApp)
 */

import SystemPreloader from "@/components/common/SystemPreloaderApp.vue"
import AddDefectButton from "@/components/defects-administration/AddDefectButton.vue"
import DefectsDataTable from "@/components/defects-administration/DefectsDataTable.vue"
import SearchTextField from "@/components/defects-administration/SearchTextField.vue"
import WindowAddDefect from "@/components/defects-administration/WindowAddDefect.vue"
import WindowAddDefectSecondLevel from "@/components/defects-administration/WindowAddDefectSecondLevel.vue"
import WindowEditSecondLevelDefect from "@/components/defects-administration/WindowEditSecondLevelDefect.vue"
import WindowEditOneLevelDefect from "@/components/defects-administration/WindowEditOneLevelDefect.vue"
import GoBackButton from "@/components/general-ui/GoBackButton.vue"
import PageTitle from "@/components/general-ui/PageTitle.vue"

/**
 * Подключаемые Vuex-функции:
 *
 * - "mapActions" из модуля 'systemLoader':
 *   - showLoader   — отображает системный индикатор загрузки
 *   - hideLoader   — скрывает индикатор загрузки
 *   - updateProgress — обновляет значение прогресс-бара загрузки
 *
 * - "mapGetters" из модуля 'systemLoader':
 *   - getIsLoading        — флаг активной загрузки
 *   - getLoadingTitle     — заголовок окна загрузки
 *   - getLoadingSubtitle  — подзаголовок окна загрузки
 *   - getShowProgress     — флаг отображения прогресс-бара
 *   - getLoadingProgress  — текущее значение прогресса (0–100)
 */
import { mapActions, mapGetters } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"

export default {
	name: "DefectsAdministration",
	components: {
		DefectsDataTable,
		WindowAddDefect,
		WindowEditSecondLevelDefect,
		WindowEditOneLevelDefect,
		GoBackButton,
		PageTitle,
		AddDefectButton,
		SystemPreloader,
		SearchTextField,
		WindowAddDefectSecondLevel,
	},

	methods: {
		...mapActions("systemLoader", [
			"showLoader",
			"hideLoader",
			"updateProgress",
		]),
	},

	computed: {
		...mapGetters("systemLoader", [
			"getIsLoading",
			"getLoadingTitle",
			"getLoadingSubtitle",
			"getShowProgress",
			"getLoadingProgress",
		]),
		...mapGetters("auth", ["getFlagDefectsAdmin"]),
		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
	},

	/**
	 * Жизненный цикл компонента:
	 *
	 * - Инициализирует системный индикатор загрузки с прогресс-баром
	 * - Имитирует пошаговую загрузку данных для визуальной обратной связи
	 * - Выполняет запрос к Vuex-модулю 'getOneLevelDefects' через action 'fetchDefectsOneLevel'
	 *   (модуль доступен в поиске по проекту: getOneLevelDefects.js)
	 * - Обрабатывает ошибки загрузки через уведомление
	 */
	async mounted() {
		this.showLoader({
			title: "Загрузка дефектов",
			subtitle: "Получение данных...",
			showProgress: true,
		})

		try {
			this.updateProgress(20)

			await this.$store.dispatch("getOneLevelDefects/fetchDefectsOneLevel")

			this.updateProgress(80)
		} catch (error) {
			this.$toast.error("Ошибка загрузки данных")
		} finally {
			this.updateProgress(100)
			this.hideLoader()
		}
	},
}
</script>
