<template>
	<div>
		<!-- Копмонент кнопки возврата на предыдущую страницу -->

		<PageHeader title="Тестовый интерфейс" class="mt-5" />

		<!-- Копмонент таблицы -->
		<DataTable
			:headers="headers"
			:data="data"
			:accentBackground="accentBackground"
			@openDialog="openDialog"
		/>

		<!-- Копмонент диалогового окна -->
		<EditDialog
			:accentBackground="accentBackground"
			:buttonCanselBackground="buttonCanselBackground"
			:accentBackgroundColor="accentBackgroundColor"
			:selectedItem="selectedItem"
			:isShowDialog.sync="isShowDialog"
			:date="date"
			:qntGlass="qntGlass"
			:qntDefects="qntDefects"
			@closeDialog="closeDialog"
		/>
	</div>
</template>

<script>
// Импорты компонентов
import DataTable from '@/components/detailed-info/DataTable.vue'
import EditDialog from '@/components/detailed-info/EditDialog.vue'
import PageHeader from '@/components/general-ui/PageHeader.vue'

// Импор переменных color
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
export default {
	components: {
		PageHeader,
		DataTable,
		EditDialog,
	},
	data() {
		return {
			// props в компонент EditDialog
			isShowDialog: false,
			selectedItem: null,
			qntGlass: null,
			qntDefects: null,
			date: null,
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,

			//  props в компонент DataTable
			headers: [
				{ text: 'Название', value: 'title' },
				{ text: 'Общее количество', value: 'sum' },
				{ text: 'Брак', value: 'defects' },
				{ text: 'Пересмотрено', value: 'revised' },
				{ text: 'Остаток', value: 'remainder' },
				{ text: 'Действия', value: 'action', sortable: false },
			],
			data: [
				{
					id: '285',
					title: 'NOK положение печати серебром SP13',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '287',
					title: 'Серебро в прозрачной зоне SP16',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '288',
					title: 'Непрокрас в печати серебром SP17',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '289',
					title: 'Дефекты печати SP20',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '290',
					title: 'Грязь под кантом SP23',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '292',
					title: 'Непропечатка растровой печати SP25',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '293',
					title: 'Ток (несоответствие эл. параметрам) SP26',
					area_id: '44',
					status: 'Viable',
				},
				{
					id: '295',
					title: 'Бой в накопителе SG23',
					area_id: '44',
					status: 'Viable',
				},
				{ id: '261', title: 'Осыпь SC24', area_id: '43', status: 'Viable' },
				{ id: '262', title: 'Посечка SC25', area_id: '43', status: 'Viable' },
				{
					id: '263',
					title: 'Дефект Float SC26',
					area_id: '43',
					status: 'Viable',
				},
				{ id: '264', title: 'Просвет SC03', area_id: '43', status: 'Viable' },
				{
					id: '265',
					title: 'NOK размер стекла SC01',
					area_id: '43',
					status: 'Viable',
				},
				{
					id: '266',
					title: 'Завал кромки SC05',
					area_id: '43',
					status: 'Viable',
				},
				{
					id: '267',
					title: 'Расщелочение SC06',
					area_id: '43',
					status: 'Viable',
				},
				{
					id: '268',
					title: 'Сверление - бой SC12',
					area_id: '43',
					status: 'Viable',
				},
				{
					id: '269',
					title: 'Сверление - скол SC13',
					area_id: '43',
					status: 'Viable',
				},
				{
					id: '270',
					title: 'Сверление - NOK положение SC15',
					area_id: '43',
					status: 'Viable',
				},
				{ id: '271', title: 'Прижоги SC18', area_id: '43', status: 'Viable' },
			],
		}
	},
	mounted() {
		// Вызовы функции при загрузке страницы
		this.createdTestData()
		this.sumValue()
	},
	methods: {
		// Функция создания рандомных данных - используется в функции createdTestData()
		getRandomNumber() {
			return Math.floor(Math.random() * 50) + 1
		},
		// функция создания тестовых статических данных, на момент отстутсвия API
		createdTestData() {
			this.data = this.data.map(item => ({
				...item,

				defects: this.getRandomNumber(),
				revised: this.getRandomNumber(),
				remainder: this.getRandomNumber(),
			}))
		},
		// Функция расчета суммы тестовых статических данных, на момент отстутсвия API
		sumValue() {
			this.data.forEach(el => {
				el.sum = el.defects + el.revised + el.remainder
			})
		},

		// Функция открытия диалоговог окна
		openDialog(title) {
			this.selectedItem = title
			this.isShowDialog = true
		},

		// Функция закрытия диалоговог окна, эмитится из компонента EditDialog
		closeDialog() {
			this.isShowDialog = false
		},
	},
}
</script>
