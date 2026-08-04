<template>
	<div class="text-subtitle-2">
		<SideBar />
		<!-- ЗАГОЛОВОК UI -->
		<div class="pa-3 text-subtitle-2 text-uppercase">
			<v-row dense>
				<v-col cols="1">
					<!-- <v-btn class="text-caption" text @click="goBack"> << вернуться</v-btn> -->
				</v-col>

				<v-col cols="11" class="text-left pl-10 pt-2">
					<v-sheet
						class="white--text elevation-2 pl-2 mb-5"
						color="#2D2D2D"
						rounded="lg"
					>
						<h4>Перечень пользователей</h4>
					</v-sheet>
				</v-col>
			</v-row>
			<v-card rounded="lg" class="pa-3">
				<v-btn
					@click="openWinNewUser()"
					text
					class="d-flex align-content-space-around ml-auto mb-5"
				>
					<span>Добавить пользователя</span>
					<v-img
						src="../../../public/icon-project/add-downtime-icon.svg"
						width="25"
						class="ml-5"
					></v-img>
				</v-btn>

				<!-- ТАБЛИЦА ПОЛЬЗОВАТЕЛЕЙ -->
				<v-row>
					<v-col cols="5">
						<v-text-field
							solo
							dense
							v-model="search"
							label="Поиск по ФИО"
							append-icon="mdi-magnify"
						></v-text-field>
					</v-col>
					<!-- <v-col cols="5">
            <v-autocomplete :items="roles" item-text="role" item-value="role" solo dense v-model="searchRole" ></v-autocomplete>
          </v-col> -->
				</v-row>
				<v-row>
					<v-col>
						<v-data-table
							:headers="headers_users"
							:items="paginatedUsers"
							:items-per-page="itemsPerPage"
							hide-default-footer
							class="elevation-1"
							no-data-text="Данные отстутсвуют"
						>
							<template v-slot:item.roles="{ item }">
								<v-chip
									v-for="int in item.roles"
									:key="int"
									class="ma-1"
									dense
									small
									color="#40C4FF"
								>
									{{ int }}
								</v-chip>
							</template>
							<template v-slot:item.description="{ item }">
								<div
									class="text-lowercase text-caption"
									v-if="item.role === 'администратор'"
								>
									Права доступа ко всем интерфейсам. Возможность добавления,
									редактирования информационных табло и точек контроля.
									Администрирование пользователей
								</div>
								<div
									class="text-lowercase text-caption"
									v-if="item.role === 'менеджер'"
								>
									Права доступа ко всем интерфейсам. Возможность добавления,
									редактирования информационных табло и точек контроля.
								</div>
								<div
									class="text-lowercase text-caption"
									v-if="item.role === 'сотрудник'"
								>
									Права доступа к интерфейсам списка информационных табло и
									контрольным точкам, для работы с ними
								</div>
								<div
									class="text-lowercase text-caption"
									v-if="item.role === 'наблюдатель'"
								>
									Права доступа к интерфейсам списка информационных табло и
									выбранному информационному табло, для работы с ним
								</div>
							</template>
							<template v-slot:item.change_password="{ item }">
								<div class="d-flex justify-center">
									<v-btn @click="openChangePasswordDialog(item)" text>
										<v-icon>mdi-lock-reset</v-icon>
									</v-btn>
								</div>
							</template>
							<template v-slot:item.actions="{ item }">
								<div class="d-flex justify-space-between">
									<v-btn @click="editUser(item.id)" text>
										<v-img
											src="../../../public/icon-project/account-edit-outline.svg"
											width="30px"
											class="cursor-pointer"
										></v-img>
									</v-btn>

									<v-btn text @click="deleteUser(item.id)">
										<v-img
											src="../../../public/icon-project/delete-outline.svg"
											width="30px"
											class="cursor-pointer"
										></v-img>
									</v-btn>
								</div>
							</template>
						</v-data-table>
						<v-pagination
							v-model="page"
							:length="pageCount"
							class="mt-5"
							color="#2d2d2d"
						></v-pagination>
					</v-col>
				</v-row>
			</v-card>
		</div>

		<v-dialog v-model="isShowDialogResetPassword" width="600">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-5"
					>Смена пароля</v-card-title
				>
				<v-card-text>
					<div>
						<div>
							<span>Введите пароль:</span>
							<v-text-field solo dense v-model="newPassword"></v-text-field>
						</div>
						<div>
							<span>Подтвердите пароль:</span>
							<v-text-field
								solo
								dense
								v-model="acceptNewPassword"
								@input="validPassword"
							></v-text-field>

							<span class="red--text" v-if="dontMatchPassword"
								>Пароли не совпадают</span
							>
						</div>
					</div>
				</v-card-text>
				<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="closeDialogResetPassword()"
						>отмена</v-btn
					>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						@click="completeResetPassword()"
						:style="{ backgroundColor: accentBackground }"
						:disabled="
							newPassword === '' ||
							acceptNewPassword === '' ||
							dontMatchPassword
						"
						>применить</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>
		<v-dialog v-model="dialog_delete_user" width="800">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-5"
				>
					<v-row>
						<v-col>Удалить пользователя?</v-col>
					</v-row>
				</v-card-title>

				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="error" text @click="dialog_delete_user = false">
						отменить
					</v-btn>
					<v-btn color="primary" text @click="finaly_delete_user()">
						подтвердить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-dialog v-model="dialog_new_user" width="600">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-5"
				>
					<v-row>
						<v-col>Добавление нового пользователя:</v-col>
					</v-row>
				</v-card-title>

				<v-card-text class="mt-3">
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Фамилия И.О.</span>
							<v-text-field
								outlined
								dense
								v-model="fullname"
								class="mt-2"
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Права доступа</span>
							<v-autocomplete
								outlined
								dense
								v-model="role"
								:items="roles"
								class="mt-2"
							></v-autocomplete>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Логин</span>
							<v-text-field outlined dense v-model="login"></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Пароль</span>
							<v-text-field outlined dense v-model="password"></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>

					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Простои и дефекты</span>
							<v-checkbox
								label="Редактирование дефектов"
								color="#2d2d2d"
								hide-details
								v-model="defectsEditNewUser"
							/>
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
						@click="dialog_new_user = false"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="saveNewUser()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-dialog v-model="dialog_edit_user" width="600">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-5"
				>
					<v-row>
						<v-col>Редактирование пользователя:</v-col>
					</v-row>
				</v-card-title>

				<v-card-text class="mt-3">
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Фамилия И.О.</span>
							<v-text-field
								outlined
								dense
								v-model="edit_user.fullname"
								class="mt-2"
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Права доступа</span>
							<v-autocomplete
								outlined
								dense
								v-model="edit_user.role"
								:items="roles"
								class="mt-2"
							></v-autocomplete>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Логин</span>
							<v-text-field
								outlined
								dense
								v-model="edit_user.login"
								class="mt-2"
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row dense>
						<v-spacer></v-spacer>
						<v-col cols="10">
							<span class="font-weight-bold">Простои и дефекты</span>
							<v-checkbox
								label="Редактирование дефектов"
								color="#2d2d2d"
								hide-details
								v-model="defectsEditUserEditData"
							/>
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
						@click="dialog_edit_user = false"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="finaly_edit_user()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-snackbar v-model="snackbar">
			{{ snackbar_message }}

			<template v-slot:action="{ attrs }">
				<v-btn color="pink" text v-bind="attrs" @click="snackbar = false">
					Close
				</v-btn>
			</template>
		</v-snackbar>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import SideBar from '@/components/general-ui/SideBar.vue'
import { mapGetters } from 'vuex'

import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

export default {
	components: {
		SideBar,
	},
	data() {
		return {
			defectsEditNewUser: false,
			defectsEditUserEditData: false,
			isShowDialogResetPassword: false,
			newPassword: '',
			acceptNewPassword: '',
			userId: null,
			// переменные цветов
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			dontMatchPassword: false,
			users: [],
			roles: ['администратор', 'менеджер', 'сотрудник', 'наблюдатель'],
			headers_users: [
				{
					text: 'Ф.И.О.',
					value: 'fullname',
				},
				{
					text: 'Роли',
					value: 'role',
				},
				{
					text: 'Описание прав',
					value: 'description',
				},
				{
					text: 'Смена пароля',
					value: 'change_password',
					sortable: false,
					align: 'center',
				},
				{
					text: 'Действия',
					value: 'actions',
				},
			],
			dialog_new_user: false,
			interfaces: [
				{
					title: 'новое информационное табло',
					id: 1,
				},
				{
					title: 'список табло',
					id: 2,
				},
				{
					title: 'рабочее место',
					id: 3,
				},
				{
					title: 'перечень точек контроля',
					id: 4,
				},
				{
					title: 'отчеты',
					id: 5,
				},
			],
			non_choosen_interfaces: [],
			choosen_interfaces: [],
			admin_role: false,

			position: '',
			role: '',
			login: '',
			password: '',
			fullname: '',
			edit_user: {
				fullname: '',
				role: '',
				login: '',
				password: '',
			},
			snackbar: false,
			snackbar_message: '',

			deletedUser: 0,
			dialog_delete_user: false,
			dialog_edit_user: false,
			search: '',
			page: 1,
			itemsPerPage: 10,
			searchRole: '',
		}
	},

	watch: {
		admin_role() {
			if (this.admin_role === true) {
				this.goAllToRight()
				this.role = 'администратор'
			} else {
				this.goAllToLeft()
				this.role = 'пользователь'
			}
		},
	},
	mounted() {
		this.getAppsUsers()
	},

	methods: {
		validPassword() {
			if (this.newPassword !== this.acceptNewPassword) {
				this.dontMatchPassword = true
			} else {
				this.dontMatchPassword = false
			}
		},
		openChangePasswordDialog(item) {
			this.userId = item.id
			this.isShowDialogResetPassword = true
		},
		completeResetPassword() {
			httpServer
				.post('/Auth/reset_password', {
					user_id: this.userId,
					password: this.acceptNewPassword,
				})
				.then(response => {
					this.snackbar_message = response.data.message
					this.snackbar = true

					this.getAppsUsers()
				})
				.catch(() => {})
				.finally(() => {
					this.isShowDialogResetPassword = false
					this.newPassword = ''
					this.acceptNewPassword = ''
				})
		},
		closeDialogResetPassword() {
			this.isShowDialogResetPassword = false
			this.newPassword = ''
			this.acceptNewPassword = ''
		},
		openWinNewUser() {
			this.dialog_new_user = true
		},
		saveNewUser() {
			httpServer
				.post('/Auth/saveNewUser', {
					fullname: this.fullname,
					app_id: 1,
					role: this.role,
					login: this.login,
					password: this.password,
					flag_defects_admin: this.defectsEditNewUser,
				})
				.then(response => {
					this.interfaces = response.data
					this.dialog_new_user = false
					this.snackbar_message = response.data.message
					this.snackbar = true
					this.getAppsUsers()
					this.fullname = ''
					this.login = ''
					this.password = ''
				})
				.catch(error => {
					console.log(error)
				})
		},
		getAppsUsers() {
			httpServer
				.post('/Auth/getAppsUsers', {
					app_id: 1,
				})
				.then(response => {
					this.users = response.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		deleteUser(id) {
			this.deletedUser = id
			this.dialog_delete_user = true
		},
		finaly_delete_user() {
			httpServer
				.post('/Auth/deleteUser', {
					user_id: this.deletedUser,
				})
				.then(response => {
					this.snackbar_message = response.data.message
					this.snackbar = true
					this.dialog_delete_user = false
					this.getAppsUsers()
				})
				.catch(error => {
					if (error.response.status === 401) {
						this.$router.push('/')
					} else if (error.response.status === 403) {
						this.$router.push('/LayoutsList')
					}
					console.log(error)
				})
		},
		editUser(id) {
			this.deletedUser = id

			let choosen_user = this.users.filter(user => user.id === id)[0]

			this.edit_user.fullname = choosen_user.fullname
			this.edit_user.role = choosen_user.role
			this.edit_user.login = choosen_user.login
			this.password = choosen_user.password

			this.defectsEditUserEditData =
				choosen_user.interfaces_access?.flag_defects_admin || false

			this.dialog_edit_user = true
		},
		finaly_edit_user() {
			httpServer
				.post('/Auth/editUser', {
					user_id: this.deletedUser,
					role: this.edit_user.role,
					login: this.edit_user.login,
					password: this.password,
					fullname: this.edit_user.fullname,
					flag_defects_admin: this.defectsEditUserEditData,
				})
				.then(response => {
					this.snackbar_message = response.data.message
					this.snackbar = true
					this.dialog_edit_user = false
					this.getAppsUsers()
				})
				.catch(error => {
					if (error.response.status === 401) {
						this.$router.push('/')
					} else if (error.response.status === 403) {
						this.$router.push('/LayoutsList')
					}
					console.log(error)
				})
		},
		goBack() {
			this.$router.go(-1)
		},
	},

	computed: {
		...mapGetters('auth', ['getFlagDefectsAdmin']),
		filteredUsers() {
			return this.users.filter(user => {
				const matchesName = user.fullname
					.toLowerCase()
					.includes(this.search.toLowerCase())
				const matchesRole = !this.searchRole || user.roles === this.searchRole
				return matchesName && matchesRole
			})
		},
		pageCount() {
			return Math.ceil(this.filteredUsers.length / this.itemsPerPage)
		},
		paginatedUsers() {
			const start = (this.page - 1) * this.itemsPerPage
			const end = this.page * this.itemsPerPage
			return this.filteredUsers.slice(start, end)
		},
	},
}
</script>
