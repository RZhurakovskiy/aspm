<template>
	<div class="text-subtitle-2">
		<PageHeader title="Список сотрудников">
			<template #actions>
				<AddButton label="Добавить сотрудника" @click="showDialogAddPersonal" />
			</template>
		</PageHeader>

		<v-card rounded="lg" class="pa-3">
			<WorkersTable
				:workers_list="workers_list"
				@edit-user="showDialogEditUsers"
				@delete-user="deleteWorker"
			/>
		</v-card>

		<!-- Компонент диалогового окна добавления нового пользователя -->
		<DialogAddPersonal
			:dialogAddPersonal.sync="dialogAddPersonal"
			:surname.sync="surname"
			:position.sync="position"
			:name.sync="name"
			:lastname.sync="lastname"
			:department_id.sync="department_id"
			:layouts_list="layoutsList"
			@completeAddWorker="completeAddWorker"
		/>

		<!-- Компонент диалогового окна редактирования пользователя -->
		<DialogEditPersonal
			:dialogEditPersonal.sync="dialogEditPersonal"
			:surname.sync="editSurname"
			:position.sync="editPosition"
			:name.sync="editName"
			:lastname.sync="editLastname"
			:department_id.sync="editDepartmentId"
			:layouts_list="layoutsList"
			@completeEditWorkers="completeEditWorkers"
		/>

		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:successSnackbar="successSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>

<script>
/**
 * @fileoverview Основной компонент управления списком сотрудников.
 * Содержит таблицу сотрудников, кнопку добавления, диалоговые окна редактирования и удаления.
 *
 * @module PersonalList
 */
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

import { httpServer } from '@/api/httpClient'

import MessageSnackbar from '@/components/message/MessageSnackbar.vue'
import DialogAddPersonal from '@/components/personalList/dialogs/DialogAddPersonal.vue'
import DialogEditPersonal from '@/components/personalList/dialogs/DialogEditPersonal.vue'
import WorkersTable from '@/components/personalList/table/WorkersTable.vue'
import PageHeader from '@/components/general-ui/PageHeader.vue'
import AddButton from '@/components/general-ui/AddButton.vue'

export default {
	components: {
		PageHeader,
		AddButton,
		MessageSnackbar,
		WorkersTable,
		DialogAddPersonal,
		DialogEditPersonal,
	},
	/**
	 * @typedef {Object} Data
	 * @property {string} messageSnackbar - Сообщение для всплывающего уведомления
	 * @property {boolean} successSnackbar - Флаг успешного действия
	 * @property {boolean} errorSnackbar - Флаг ошибки
	 * @property {number} save_id - ID пользователя для редактирования
	 * @property {Object} edit_user_obj - Объект данных редактируемого пользователя
	 * @property {Array} workers_list - Список сотрудников
	 * @property {string} accentBackground - Цвет акцентной кнопки
	 * @property {string} buttonCanselBackground - Цвет кнопки отмены
	 * @property {string} accentBackgroundColor - Цвет фона
	 * @property {boolean} dialogAddPersonal - Управление видимостью диалога добавления
	 * @property {string} surname - Фамилия при добавлении
	 * @property {string} name - Имя при добавлении
	 * @property {string} lastname - Отчество при добавлении
	 * @property {number|null} department_id - ID отдела при добавлении
	 * @property {string} position - Должность при добавлении
	 * @property {boolean} dialogEditPersonal - Управление видимостью диалога редактирования
	 * @property {string} editSurname - Фамилия для редактирования
	 * @property {string} editName - Имя для редактирования
	 * @property {string} editLastname - Отчество для редактирования
	 * @property {number|null} editDepartmentId - ID отдела для редактирования
	 * @property {string} editPosition - Должность для редактирования
	 * @property {Array} layoutsList - Список макетов интерфейсов
	 * @property {number} interfaceNumber - Текущий номер интерфейса
	 */
	data() {
		return {
			messageSnackbar: '',
			successSnackbar: false,
			errorSnackbar: false,

			save_id: 0,

			edit_user_obj: {
				surname: '',
				name: '',
				lastname: '',
				department_id: null,
				position: '',
			},

			workers_list: [],

			// переменные цветов
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,

			// переменные передаваемые через props в компонент DialogAddPersonal
			dialogAddPersonal: false,
			surname: '',
			name: '',
			lastname: '',
			department_id: null,
			position: '',

			// переменные передаваемые через props в компонент DialogEditPersonal
			dialogEditPersonal: false,
			editSurname: '',
			editName: '',
			editLastname: '',
			editDepartmentId: null,
			editPosition: '',

			// общие props
			layoutsList: [],

			interfaceNumber: 3,
		}
	},
	mounted() {
		this.getWorkers()
		this.getLayoutList()
	},
	methods: {
		getWorkers() {
			httpServer
				.post('/ControlList/getWorkers ', {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(async res => {
					this.workers_list = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		getLayoutList() {
			httpServer
				.get('/andon/getLayoutList', {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(response => {
					this.layoutsList = response.data
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		// Добавлдение сотрудника
		showDialogAddPersonal() {
			this.dialogAddPersonal = true
		},
		completeAddWorker(
			localSurname,
			localPosition,
			localName,
			localLastname,
			localDepartmentId
		) {
			const workerData = {
				surname: localSurname,
				name: localName,
				patronymic: localLastname,
				job: localPosition,
				department: localDepartmentId,
			}

			const config = {
				headers: {
					Authorization: 'Bearer ' + localStorage.jwt,
				},
			}

			httpServer
				.post('/ControlList/addWorkers', workerData, config)
				.then(async () => {
					this.getWorkers()
					this.dialogAddPersonal = false
					this.messageSnackbar = 'Успешно сохранено'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
					this.resetForm()
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка сохранения'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},

		resetForm() {
			this.surname = ''
			this.name = ''
			this.lastname = ''
			this.position = ''
			this.department_id = null
		},

		// Редактирование сотрудника
		showDialogEditUsers(id, index) {
			this.dialogEditPersonal = true
			this.save_id = id

			this.workers_list.forEach((el, ind) => {
				if (index == ind) {
					this.editSurname = el.surname
					this.editName = el.name
					this.editLastname = el.patronymic
					this.editPosition = el.job
					this.editDepartmentId = el.department
				}
			})
		},
		completeEditWorkers(
			localSurname,
			localPosition,
			localName,
			localLastname,
			localDepartmentId
		) {
			httpServer
				.post(
					'/ControlList/editWorkers',
					{
						id: this.save_id,
						surname: localSurname,
						name: localName,
						patronymic: localLastname,
						job: localPosition,
						department: localDepartmentId,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					this.getWorkers()
					this.dialogEditPersonal = false
					this.messageSnackbar = 'Успешно изменено'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
				.catch(() => {
					this.dialogEditPersonal = false
					this.messageSnackbar = 'Ошибка изменения'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		//Удаление сотрудника
		deleteWorker(id) {
			httpServer
				.post(
					'/ControlList/delWorkers',
					{
						id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					this.getWorkers()
					this.messageSnackbar = 'Успешно удалено'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
				.catch(() => {
					this.messageSnackbar = 'Ошибка удаления'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
	},
}
</script>
