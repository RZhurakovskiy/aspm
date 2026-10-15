<template>
	<div>
		<ContolPointsHeader :layout="layout" :switch_value.sync="showInactivePoints" />
		<v-spacer></v-spacer>

		<v-card class="pa-2 rounded-lg">
			<DataState
				v-if="isPointsLoading || !filteredPoints.length"
				:loading="isPointsLoading"
				:empty="!filteredPoints.length"
				list
			/>
			<v-card class="card mt-5 logo" v-for="point in filteredPoints" :key="point.id">
				<div class="card-row">
					<div class="card-title__item">
						<div
							class="card-row__title"
							:style="{ backgroundColor: accentBackground }"
							:title="point.area_title"
						>
							{{ truncateTitle(point.area_title) }}
						</div>

						<div class="card-row__switch">
							<span class="text-caption" v-if="isSwitchOn(point)">ВКЛ.</span>
							<span class="text-caption" v-else>ВЫКЛ.</span>
							<div
								class="switch-wrapper"
								:class="{ 'switch-wrapper--loading': togglingPointId === point.id }"
							>
								<v-switch
									color="#A79B64"
									:disabled="togglingPointId === point.id"
									:input-value="isSwitchOn(point)"
									@click="togglePoint(point)"
								></v-switch>
								<v-progress-circular
									v-if="togglingPointId === point.id"
									indeterminate
									size="18"
									width="2"
									color="#A79B64"
									class="switch-loader"
								/>
							</div>
						</div>
					</div>

					<div class="card-row__images">
						<div
							v-for="cardTab in cardTabs"
							:key="cardTab.tab"
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							:title="cardTab.title"
							@click="openTab({ tab: cardTab.tab, pointId: point.id })"
						>
							<v-icon
								:color="cardTab.iconColor"
								class="pa-1"
								:class="{
									'active-icon-background': isTabActive(cardTab.tab, point.id),
								}"
								>{{ cardTab.icon }}</v-icon
							>
							<span class="caption mt-1 font-weight-bold">{{ cardTab.caption || cardTab.title }}</span>
						</div>
					</div>

					<div class="card-row__groop-btns">
						<v-btn
							@click="confirmDelete(point)"
							color="#2D2D2D"
							class="white--text"
							>Удалить</v-btn
						>
					</div>
				</div>

				<v-alert v-if="isTabActive(tabs.responsible, point.id)">
					<v-data-table
						:headers="headersResponsibles"
						:items="responsibles"
						:loading="isTabLoading"
						loading-text="Загрузка..."
						class="elevation-1 text-subtitle-2 ma-5 align-start"
						hide-default-footer
					>
						<template v-slot:[`item.actions`]="{ item }">
							<v-btn text @click="showDialogAddResponsible(item.id)">
								<v-icon> mdi-account-plus </v-icon>
							</v-btn>
						</template>
						<template v-slot:[`item.responsible`]="{ item }">
							<div>
								<span
									class="text-uppercase"
									v-for="(fullnames, index) in item.people"
									:key="index"
								>
									{{ fullnames.fullname
									}}<span v-if="index !== item.people.length - 1">,</span></span
								>
							</div>
						</template>
					</v-data-table>
				</v-alert>

				<DefectsCard
					:key="`defects-${point.id}`"
					:is-active="isTabActive(tabs.defects, point.id)"
					:activePointId="activePointId"
				/>

				<v-alert class="pa-5 ml-3 mb-2" v-if="isTabActive(tabs.downtimeTypes, point.id)">
					<div class="d-flex justify-end mb-5">
						<AddButton
							label="Добавить простой из справочника"
							@click="showDialogAddDowntime(point.id)"
						/>
					</div>
					<div v-if="isTabLoading" class="text-center pa-4">
						<v-progress-circular indeterminate color="#2d2d2d" />
					</div>
					<draggable
						v-else-if="problems.length"
						v-model="problemsModel"
						class="downtime-card__row"
						handle=".downtime-card__drag-handle"
						filter=".no-drag"
						:preventOnFilter="false"
						:animation="200"
						ghost-class="downtime-card--ghost"
						drag-class="downtime-card--drag"
						@end="onDowntimeTypesReorder"
					>
						<v-card
							class="downtime-card"
							v-for="problem in problems"
							:key="problem.id"
							color="#FFF"
						>
							<div class="downtime-card__head">
								<v-icon class="downtime-card__drag-handle" title="Переместить">
									mdi-drag-vertical
								</v-icon>
								<div class="downtime-card__title">{{ problem.title }}</div>
							</div>

							<div class="downtime-card__row-icon">
								<v-img
									width="20"
									max-width="20"
									class="cursor-pointer no-drag"
									src="../../../public/icon-project/delete-downtime-icon.svg"
									@click="deleteProblem(problem.id, point.id)"
									title="Удалить тип простоя"
								></v-img>
							</div>
						</v-card>
					</draggable>
					<div v-else>
						<span class="text-caption font-weight-bold">Список простоев пуст</span>
					</div>
				</v-alert>

				<v-alert v-if="isTabActive(tabs.emailList, point.id)">
					<div class="d-flex align-center justify-end">
						<AddButton label="Добавить email" @click="openAddEmailDialog()" />
					</div>

					<v-data-table
						:headers="headersEmails"
						:items="emails"
						:loading="isTabLoading"
						loading-text="Загрузка..."
						class="elevation-1 text-subtitle-2 ma-5 align-start"
						no-data-text="Данные отсутствуют"
						hide-default-footer
					>
						<template v-slot:[`item.actions`]="{ item }">
							<v-icon @click="removeEmail(item)">mdi-delete</v-icon>
						</template>
					</v-data-table>
				</v-alert>

				<v-alert v-if="isTabActive(tabs.downtimeMailing, point.id)">
					<v-data-table
						:headers="headersDowntimeMailing"
						:items="downtimeMailing"
						:loading="isTabLoading"
						loading-text="Загрузка..."
						class="elevation-1 text-subtitle-2 ma-5 align-start"
						hide-default-footer
						no-data-text="Данные отсутствуют"
					>
						<template v-slot:[`item.emails`]="{ item }">
							<div class="d-flex flex-wrap" style="gap: 4px">
								<v-chip
									v-for="m in item.mailings"
									:key="m.id"
									close
									small
									@click:close="removeDowntimeMailing(m.id)"
								>
									<v-icon x-small class="mr-1" :color="m.notify_start ? 'green' : 'grey'" title="Начало">
										{{ m.notify_start ? 'mdi-checkbox-marked' : 'mdi-checkbox-blank-outline' }}
									</v-icon>
									<v-icon x-small class="mr-1" :color="m.notify_end ? 'green' : 'grey'" title="Окончание">
										{{ m.notify_end ? 'mdi-checkbox-marked' : 'mdi-checkbox-blank-outline' }}
									</v-icon>
									{{ m.email }}
								</v-chip>
							</div>
						</template>
						<template v-slot:[`item.actions`]="{ item }">
							<v-btn text @click="showDialogAddDowntimeMailing(item.id)">
								<v-icon>mdi-email-plus</v-icon>
							</v-btn>
						</template>
					</v-data-table>
				</v-alert>

				<v-alert
					v-if="isTabActive(tabs.integrations, point.id)"
					class="pa-5 ml-3 mb-2"
				>
					<AreaIntegrationsPanel
						:areaId="point.id"
						:structure="point.structure"
						@maintenanceSaved="fetchPoints({ silent: true })"
					/>
				</v-alert>

				<v-alert v-if="isTabActive(tabs.settings, point.id)" class="pa-5 ml-3 mb-2">
					<AreaSettingsPanel
						:areaId="point.id"
						:way="point.way"
						:flagSbs="point.flag_sbs === true"
						:shiftWorkingHours="point.shift_working_hours"
						@saved="fetchPoints({ silent: true })"
					/>
				</v-alert>
			</v-card>
		</v-card>

		<v-dialog max-width="800px" v-model="dialogAddEmail">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: '#2d2d2d' }"
					class="text-subtitle-2 text-center white--text mb-5"
					>Добавление email</v-card-title
				>
				<v-card-text>
					<v-form>
						<span>email:</span>
						<v-text-field
							v-model="emailValue"
							label="email"
							solo
							dense
							required
							:rules="emailRules"
						></v-text-field>
					</v-form>
				</v-card-text>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn
						color="#939393"
						class="white--text"
						@click="closeAddEmailDialog()"
						>Отмена</v-btn
					>
					<v-btn
						color="#7C919E"
						class="white--text"
						:disabled="isAddButtonDisabled"
						@click="completeAddEmail()"
						>Добавить</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<v-dialog max-width="500px" v-model="dialogAddDowntimeMailing">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: '#2d2d2d' }"
					class="text-subtitle-2 text-center white--text mb-5"
					>Добавление email рассылки простоя</v-card-title
				>
				<v-card-text>
					<v-form>
						<v-text-field
							v-model="downtimeMailingEmail"
							label="Email"
							solo
							dense
							required
							:rules="emailRules"
						></v-text-field>
						<v-checkbox
							v-model="downtimeMailingNotifyStart"
							label="Начало простоя"
							hide-details
							class="mt-0"
						></v-checkbox>
						<v-checkbox
							v-model="downtimeMailingNotifyEnd"
							label="Окончание простоя"
							hide-details
							class="mt-0"
						></v-checkbox>
					</v-form>
				</v-card-text>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn
						color="#939393"
						class="white--text"
						@click="dialogAddDowntimeMailing = false"
						>Отмена</v-btn
					>
					<v-btn
						color="#7C919E"
						class="white--text"
						:disabled="isDowntimeMailingEmailInvalid"
						@click="completeAddDowntimeMailing()"
						>Добавить</v-btn
					>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<!-- окно добавления овтетственного за простой -->
		<DialogAddResponsible
			:dialogAddResponsible.sync="dialogAddResponsible"
			:selectedUsers="selectedUsers"
			:users="appUsers"
			@saveResponsible="saveResponsible"
		/>

		<!-- окно добавления простоя из справочника в контрольную точку -->
		<DialogAddIdlePoint
			:dialogAddIdlePoint.sync="dialogAddIdlePoint"
			:downtimes="downtimes"
			:downtimesLoading="isDowntimesLoading"
			:usedDowntimeIds="usedDowntimeIds"
			:users="appUsers"
			@newIdlePoint="newIdlePoint"
		/>

		<BaseDialog v-model="isDeleteDialogOpen" width="50%">
			<template #header>
				<div
					class="text-subtitle-2 white--text"
					style="background-color: #2d2d2d; padding: 12px 16px"
				>
					<span class="text-subtitle-2 font weight-bold"
						>Подтверждение удаления участка</span
					>
				</div>
			</template>
			<template #default>
				<div class="text-center pa-6">
					<div class="mb-4">
						<v-icon color="error" size="64" class="mb-2">
							mdi-alert-circle
						</v-icon>
						<div
							class="text-h6 font-weight-bold grey--text text--darken-2 mt-2"
						>
							Подтвердите действие
						</div>
					</div>

					<div class="mb-2">
						<div class="text-body-1 grey--text text--darken-1">
							Вы действительно хотите удалить контрольную точку?
						</div>
					</div>

					<div class="mt-3">
						<span
							class="text-subtitle-1 font-weight-bold error--text text--darken-1 px-3 py-1 rounded"
							style="background-color: #ffebee; display: inline-block"
						>
							{{ pointToDelete.title }}
						</span>
					</div>

					<div class="mt-4">
						<v-alert dense text type="warning" class="mb-0">
							Это действие нельзя будет отменить
						</v-alert>
					</div>
				</div>
			</template>
			<template #footer>
				<div class="pa-4 d-flex justify-end">
					<v-btn color="#2d2d2d" class="mr-2" dark @click="closeDeleteDialog">
						Отменить
					</v-btn>
					<v-btn color="#7C919E" dark @click="deleteConfirmedPoint">
						Подтвердить
					</v-btn>
				</div>
			</template>
		</BaseDialog>

		<MessageSnackbar
			:showSnackbar.sync="showSnackbar"
			:backgroundSnackbarMessage="backgroundSnackbarMessage"
			:textSnackbarMessage="textSnackbarMessage"
		/>
	</div>
</template>

<script>
import { mapActions, mapGetters, mapState } from "vuex"
import draggable from "vuedraggable"

import MessageSnackbar from "@/components/general-ui/message-ui/MessageSnackbar.vue"
import AddButton from "@/components/general-ui/AddButton.vue"
import DataState from "@/components/general-ui/DataState.vue"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import AreaIntegrationsPanel from "@/components/controlPoints/AreaIntegrationsPanel.vue"
import AreaSettingsPanel from "@/components/controlPoints/AreaSettingsPanel.vue"
import DefectsCard from "@/components/controlPoints/DefectsCard.vue"
import DialogAddIdlePoint from "@/components/controlPoints/dialogs/DialogAddIdlePoint.vue"
import DialogAddResponsible from "@/components/controlPoints/dialogs/DialogAddResponsible.vue"
import ContolPointsHeader from "@/components/controlPoints/header/ContolPointsHeader.vue"

import {
	POINT_STATUS_ACTIVE,
	TAB_DEFECTS,
	TAB_DOWNTIME_MAILING,
	TAB_DOWNTIME_TYPES,
	TAB_EMAIL_LIST,
	TAB_INTEGRATIONS,
	TAB_RESPONSIBLE,
	TAB_SETTINGS,
} from "@/store/modules/control-points/controlPoints"
import { accentBackground } from "@/constans/colors.js"
import { isValidEmail } from "@/utils/email"

const TABS = Object.freeze({
	downtimeTypes: TAB_DOWNTIME_TYPES,
	responsible: TAB_RESPONSIBLE,
	defects: TAB_DEFECTS,
	emailList: TAB_EMAIL_LIST,
	downtimeMailing: TAB_DOWNTIME_MAILING,
	integrations: TAB_INTEGRATIONS,
	settings: TAB_SETTINGS,
})

// Вкладки карточки точки в порядке иконок (заморожены: Vue не обходит статический список).
// Подпись под иконкой по умолчанию равна title.
const CARD_TABS = Object.freeze([
	{ tab: TAB_DOWNTIME_TYPES, title: "Типы простоев", icon: "mdi-list-box", iconColor: "black" },
	{ tab: TAB_RESPONSIBLE, title: "Ответственный", icon: "mdi-account-box", iconColor: "black" },
	{ tab: TAB_DEFECTS, title: "Типы дефектов", icon: "mdi-alert-box", iconColor: "black" },
	{ tab: TAB_EMAIL_LIST, title: "Рассылка отчета", icon: "mdi-email-plus", iconColor: "#2d2d2d" },
	{ tab: TAB_DOWNTIME_MAILING, title: "Рассылка простоев", icon: "mdi-email-alert", iconColor: "#2d2d2d" },
	{
		tab: TAB_INTEGRATIONS,
		title: "Связка участка со сторонними системами",
		caption: "Сторонние системы",
		icon: "mdi-transit-connection-variant",
		iconColor: "#2d2d2d",
	},
	{ tab: TAB_SETTINGS, title: "Настройки участка: потоки и SBS", caption: "Настройки", icon: "mdi-cog", iconColor: "#2d2d2d" },
])

export default {
	name: "ControlPoints",
	components: {
		AreaIntegrationsPanel,
		AreaSettingsPanel,
		DefectsCard,
		MessageSnackbar,
		AddButton,
		DialogAddIdlePoint,
		draggable,
		DialogAddResponsible,
		ContolPointsHeader,
		DataState,
		BaseDialog,
	},
	data() {
		return {
			accentBackground,
			cardTabs: CARD_TABS,
			tabs: TABS,
			// «Показать выключенные» в шапке: по умолчанию видны только включённые точки
			showInactivePoints: false,

			isDeleteDialogOpen: false,
			pointToDelete: { id: null, title: "" },

			// диалог «простой из справочника»
			dialogAddIdlePoint: false,

			// диалог «ответственные»
			dialogAddResponsible: false,
			responsibleProblemId: null,
			selectedUsers: [],

			// вкладка «Рассылка отчета»
			dialogAddEmail: false,
			emailValue: "",

			// вкладка «Рассылка простоев»
			dialogAddDowntimeMailing: false,
			downtimeMailingEmail: "",
			downtimeMailingNotifyStart: true,
			downtimeMailingNotifyEnd: true,
			downtimeMailingProblemId: null,

			showSnackbar: false,
			backgroundSnackbarMessage: "",
			textSnackbarMessage: "",

			headersResponsibles: [
				{
					text: "Тип простоя",
					value: "title",
				},
				{
					text: "Ответственный",
					value: "responsible",
				},
				{
					text: "Добавить ответственного",
					value: "actions",
					align: "end",
				},
			],
			headersEmails: [
				{
					text: "email",
					value: "mail_url",
				},
				{
					text: "Действия",
					value: "actions",
					align: "end",
				},
			],
			headersDowntimeMailing: [
				{ text: "Тип простоя", value: "title" },
				{ text: "Email рассылка", value: "emails" },
				{ text: "Добавить", value: "actions", align: "end" },
			],
			emailRules: [
				value => !!value || "Поле email обязательно для заполнения",
				value => isValidEmail(value) || "Введите корректный email@mail.ru",
			],
		}
	},

	computed: {
		...mapState("controlPoints", [
			"layout",
			"points",
			"isPointsLoading",
			"togglingPointId",
			"appUsers",
			"activeTab",
			"activePointId",
			"isTabLoading",
			"problems",
			"responsibles",
			"emails",
			"downtimeMailing",
			"isDowntimeMailingLoadFailed",
			"downtimes",
			"isDowntimesLoading",
		]),
		...mapGetters("controlPoints", ["usedDowntimeIds"]),

		// vuedraggable меняет порядок через v-model, запись идёт в store
		problemsModel: {
			get() {
				return this.problems
			},
			set(problems) {
				this.setProblems(problems)
			},
		},
		filteredPoints() {
			return this.showInactivePoints
				? this.points
				: this.points.filter(this.isPointActive)
		},
		isAddButtonDisabled() {
			return !isValidEmail(this.emailValue)
		},
		isDowntimeMailingEmailInvalid() {
			return !isValidEmail(this.downtimeMailingEmail)
		},
	},

	watch: {
		isDowntimeMailingLoadFailed(isFailed) {
			if (isFailed) this.$toast.error("Ошибка загрузки рассылки простоев")
		},
	},

	created() {
		this.init(this.$route.params.id)
	},

	beforeDestroy() {
		this.resetScreen()
	},

	methods: {
		...mapActions("controlPoints", [
			"init",
			"resetScreen",
			"fetchPoints",
			"togglePointStatus",
			"deletePoint",
			"openTab",
			"openAddDowntimeDialog",
			"fetchDowntimeDirectory",
			"addDowntimeType",
			"deleteDowntimeType",
			"setProblems",
			"reorderDowntimeTypes",
			"saveResponsibles",
			"addEmail",
			"deleteEmail",
			"addDowntimeMailing",
			"deleteDowntimeMailing",
		]),

		showSnackbarMessage(color, text) {
			this.showSnackbar = true
			this.backgroundSnackbarMessage = color
			this.textSnackbarMessage = text
		},

		truncateTitle(title, maxLength = 15) {
			if (title.length <= maxLength) return title
			return title.substring(0, maxLength) + "..."
		},

		// Показывает успех или ошибку снэкбаром. Ошибку не пробрасывает: экран продолжает работать.
		async runWithSnackbar(request, successText, errorText) {
			try {
				await request()
				this.showSnackbarMessage("success", successText)
			} catch (error) {
				this.showSnackbarMessage("error", errorText)
			}
		},

		isPointActive(point) {
			return point.status === POINT_STATUS_ACTIVE
		},
		// Переключатель Vuetify переворачивается сразу по клику, пока запрос идёт: подпись и положение
		// показывают состояние, в которое точка переключается. После ошибки вернётся статус точки.
		isSwitchOn(point) {
			return this.togglingPointId === point.id ? !this.isPointActive(point) : this.isPointActive(point)
		},
		isTabActive(tab, pointId) {
			return this.activeTab === tab && this.activePointId === pointId
		},

		// Точки

		async togglePoint(point) {
			try {
				const isDone = await this.togglePointStatus({
					pointId: point.id,
					currentStatus: point.status,
				})
				if (isDone) {
					this.showSnackbarMessage("success", "Статус контрольной точки успешно изменен")
				}
			} catch (error) {
				this.showSnackbarMessage("error", "Ошибка изменения статуса контрольной точки")
			}
		},
		confirmDelete(point) {
			this.pointToDelete = { id: point.id, title: point.area_title }
			this.isDeleteDialogOpen = true
		},
		closeDeleteDialog() {
			this.isDeleteDialogOpen = false
		},
		async deleteConfirmedPoint() {
			await this.runWithSnackbar(
				() => this.deletePoint(this.pointToDelete.id),
				"Контрольная точка успешно удалена",
				"Ошибка удаления"
			)
			this.isDeleteDialogOpen = false
		},

		// Типы простоев

		showDialogAddDowntime(pointId) {
			this.openAddDowntimeDialog(pointId)
			this.dialogAddIdlePoint = true
			this.loadDowntimes()
		},
		// справочник простоев - из него выбирается простой при добавлении в точку
		async loadDowntimes() {
			try {
				await this.fetchDowntimeDirectory()
			} catch (error) {
				this.$toast.error("Ошибка загрузки справочника простоев")
			}
		},
		// { id_downtime, users } - простой выбран из справочника, настройки задаются там
		async newIdlePoint({ id_downtime, users }) {
			try {
				await this.addDowntimeType({ downtimeId: id_downtime, userIds: users })
				this.showSnackbarMessage("success", "Простой добавлен в контрольную точку")
			} catch (error) {
				this.showSnackbarMessage(
					"error",
					error?.response?.data?.message || "Ошибка сохранения"
				)
			}
		},
		deleteProblem(problemId, pointId) {
			return this.runWithSnackbar(
				() => this.deleteDowntimeType({ problemId, pointId }),
				"Успешно удалено",
				"Ошибка удаления"
			)
		},
		onDowntimeTypesReorder(evt) {
			return this.runWithSnackbar(
				() => this.reorderDowntimeTypes({ position: evt.newIndex }),
				"Порядок типов простоя сохранён",
				"Не удалось сохранить порядок, список восстановлен"
			)
		},

		// Ответственные

		showDialogAddResponsible(problemId) {
			this.responsibleProblemId = problemId
			this.dialogAddResponsible = true
			this.selectedUsers = this.responsibles
				.filter(problem => problem.id == problemId)
				.flatMap(problem => problem.people.map(person => Number(person.id_users)))
		},
		saveResponsible(selectedUsers) {
			const problemId = this.responsibleProblemId
			this.selectedUsers = []
			return this.runWithSnackbar(
				() => this.saveResponsibles({ problemId, userIds: selectedUsers }),
				"Успешно сохранено",
				"Ошибка сохранения"
			)
		},

		// Рассылка отчёта

		openAddEmailDialog() {
			this.dialogAddEmail = true
		},
		closeAddEmailDialog() {
			this.dialogAddEmail = false
			this.emailValue = ""
		},
		async completeAddEmail() {
			this.dialogAddEmail = false
			const mail = this.emailValue.trim()
			try {
				await this.addEmail(mail)
				this.$toast.success(`Успешное сохранение ${this.emailValue} `)
			} catch (error) {
				this.$toast.error("Ошибка сохранения")
			} finally {
				this.emailValue = ""
			}
		},
		async removeEmail(item) {
			try {
				await this.deleteEmail(item.mailing_id)
				this.$toast.success(`Успешное сохранение ${item.mail_url} `)
			} catch (error) {
				this.$toast.error(`Ошибка удаления ${item.mail_url} `)
			}
		},

		// Рассылка простоев

		showDialogAddDowntimeMailing(problemId) {
			this.downtimeMailingProblemId = problemId
			this.downtimeMailingEmail = ""
			this.downtimeMailingNotifyStart = true
			this.downtimeMailingNotifyEnd = true
			this.dialogAddDowntimeMailing = true
		},
		async completeAddDowntimeMailing() {
			this.dialogAddDowntimeMailing = false
			try {
				await this.addDowntimeMailing({
					problemId: this.downtimeMailingProblemId,
					email: this.downtimeMailingEmail.trim(),
					notifyStart: this.downtimeMailingNotifyStart,
					notifyEnd: this.downtimeMailingNotifyEnd,
				})
				this.$toast.success(`Email ${this.downtimeMailingEmail} добавлен`)
			} catch (error) {
				this.$toast.error("Ошибка добавления email")
			}
		},
		async removeDowntimeMailing(mailingId) {
			try {
				await this.deleteDowntimeMailing(mailingId)
				this.$toast.success("Email удалён")
			} catch (error) {
				this.$toast.error("Ошибка удаления email")
			}
		},
	},
}
</script>

<style lang="scss" scoped>
.cursor-pointer {
	cursor: pointer;
}

.active-icon-background {
	border-radius: 50%;

	background-color: #e8eaf6;
}

.card {
	margin-bottom: 0.5rem;
}

.card-title__item {
	display: flex;
}

//scss
.card-row {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding-right: 20px;

	&__groop-btns {
		display: flex;
		gap: 20px;
	}

	&__title {
		color: #fff;
		height: 72px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 320px;
		clip-path: polygon(0 0, 100% 0, 90% 100%, 0 100%);
	}

	&__switch {
		display: flex;
		align-items: center;
		gap: 20px;
	}

	&__images {
		display: flex;
		gap: 20px;
	}
}

.downtime-card {
	width: 265px;
	display: grid;
	&__row {
		display: grid;
		grid-template-columns: repeat(auto-fill, 265px);
		gap: 5px;
		flex-wrap: wrap;
	}

	&__head {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		padding: 12px 12px 0 8px;
	}

	&__drag-handle {
		cursor: grab;
		color: #718896;
		flex: 0 0 auto;
		margin-top: 4px;
	}

	&__title {
		font-weight: 700;
		font-size: 14px;
		color: #2d2d2d;
		display: flex;
		align-items: flex-start;
		text-align: left;
		padding: 8px 8px 20px 0;
		flex: 1;
	}

	&__row-icon {
		display: flex;
		justify-content: flex-end;
		gap: 20px;
		width: 60%;
		margin-left: auto;
		padding: 10px;
		align-self: end;
	}

	&--ghost {
		opacity: 0.4;
	}

	&--drag {
		opacity: 1;
		box-shadow: 0 8px 18px rgba(45, 45, 45, 0.18);
	}
}

.switch-wrapper {
	position: relative;
	display: inline-flex;
	align-items: center;
}

.switch-wrapper--loading {
	pointer-events: none;
}

.switch-wrapper--loading .v-input--switch {
	opacity: 0.35;
}

.switch-loader {
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
}
</style>
