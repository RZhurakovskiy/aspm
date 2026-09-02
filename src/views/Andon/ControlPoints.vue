<template>
	<div>
		<ContolPointsHeader :layout="layout" :switch_value.sync="switch_value" />
		<v-spacer></v-spacer>

		<v-card class="pa-2 rounded-lg">
			<div v-if="controlPointsLoading" class="text-center pa-6">
				<v-progress-circular indeterminate color="#2d2d2d" />
			</div>
			<EmptyState message="Список пуст" v-else-if="!filteredPoints.length" />
			<v-card
				class="card mt-5 logo"
				v-for="(point, index) in filteredPoints"
				:key="point.id"
				:class="{
					'not-active-card':
						point.flag !== true && point.clickIndicator === false,
				}"
			>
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
							<span class="text-caption" v-if="point.switch_value === true"
								>ВКЛ.</span
							>
							<span class="text-caption" v-if="point.switch_value == false"
								>ВЫКЛ.</span
							>
							<div
								class="switch-wrapper"
								:class="{ 'switch-wrapper--loading': togglingPointId === point.id }"
							>
								<v-switch
									color="#A79B64"
									:disabled="togglingPointId === point.id"
									@click="switchValueToggle(point.id, point.status)"
									v-model="point.switch_value"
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
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							@click="showProblemListByArea(point.id, index)"
							title="Типы простоев"
						>
							<v-icon
								color="black"
								class="pa-1"
								:class="{
									'active-icon-background':
										activeTab === 'type-downtime' &&
										activePointId === point.id,
								}"
								>mdi-list-box</v-icon
							>
							<span class="caption mt-1 font-weight-bold">Типы простоев</span>
						</div>

						<div
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							@click="showProblemByAreaList(point.id, index)"
							title="Ответственный"
						>
							<v-icon
								color="black"
								class="pa-1"
								:class="{
									'active-icon-background':
										activeTab === 'responsible' && activePointId === point.id,
								}"
								>mdi-account-box</v-icon
							>
							<span class="caption mt-1 font-weight-bold">Ответственный</span>
						</div>

						<div
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							@click="showDefectsListByArea(point.id, index)"
							title="Типы дефектов"
						>
							<v-icon
								color="black"
								class="pa-1"
								:class="{
									'active-icon-background':
										activeTab === 'types-downtime' &&
										activePointId === point.id,
								}"
								>mdi-alert-box</v-icon
							>
							<span class="caption mt-1 font-weight-bold">Типы дефектов</span>
						</div>

						<div
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							@click="showAdminEmailList(point.id, index)"
							title="Рассылка"
						>
							<v-icon
								color="#2d2d2d"
								class="pa-1"
								:class="{
									'active-icon-background':
										activeTab === 'email-list' && activePointId === point.id,
								}"
								>mdi-email-plus</v-icon
							>
							<span class="caption mt-1 font-weight-bold">Рассылка</span>
						</div>

						<div
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							@click="showDowntimeMailingList(point.id, index)"
							title="Рассылка простоев"
						>
							<v-icon
								color="#2d2d2d"
								class="pa-1"
								:class="{
									'active-icon-background':
										activeTab === 'downtime-mailing' &&
										activePointId === point.id,
								}"
								>mdi-email-alert</v-icon
							>
							<span class="caption mt-1 font-weight-bold">Рассылка простоев</span>
						</div>

						<div
							class="d-flex flex-column align-center justify-center"
							style="min-width: auto; padding: 4px; cursor: pointer"
							@click="showShiftWorkingHoursPanel(point.id, index)"
							title="Время смены"
						>
							<v-icon
								color="#2d2d2d"
								class="pa-1"
								:class="{
									'active-icon-background':
										activeTab === 'shift-working-hours' &&
										activePointId === point.id,
								}"
								>mdi-clock-outline</v-icon
							>
							<span class="caption mt-1 font-weight-bold">Время смены</span>
						</div>
					</div>

					<div class="card-row__groop-btns">
						<v-btn
							@click="editStructure(point.id)"
							color="#2D2D2D"
							class="white--text"
							>Настройки</v-btn
						>
						<v-btn
							@click="confrimDelete(point.id, point.area_title)"
							color="#2D2D2D"
							class="white--text"
							>Удалить</v-btn
						>
					</div>
				</div>

				<v-alert v-if="activeTab === 'responsible' && activePointId === point.id">
					<v-data-table
						:headers="headers"
						:items="problems_data"
						:loading="tabContentLoading"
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
					:is-active="activeTab === 'types-downtime' && activePointId === point.id"
					:activePointId="activePointId"
				/>

				<v-alert
					class="pa-5 ml-3 mb-2"
					v-if="activeTab === 'type-downtime' && activePointId === point.id"
				>
					<div class="d-flex justify-end mb-5">
						<AddButton
							label="Новый тип простоев"
							@click="showDialogSimple(point.id, index)"
						/>
					</div>
					<div v-if="tabContentLoading" class="text-center pa-4">
						<v-progress-circular indeterminate color="#2d2d2d" />
					</div>
					<draggable
						v-else-if="problems_area.length"
						v-model="problems_area"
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
							v-for="(problem, ind) in problems_area"
							:key="problem.id"
							color="#FFF"
						>
							<div class="downtime-card__head">
								<v-icon
									class="downtime-card__drag-handle"
									title="Переместить"
								>
									mdi-drag-vertical
								</v-icon>
								<div class="downtime-card__title">{{ problem.title }}</div>
							</div>

							<div class="downtime-card__row-icon">
								<v-img
									width="20"
									class="cursor-pointer no-drag"
									src="../../../public/icon-project/add-settings-icon.svg"
									@click="
										openDialogAddOptions(
											problem.id,
											ind,
											point.id,
											problem.kd_melodu
										)
									"
									title="Добавить настройку"
								></v-img>

								<v-img
									width="20"
									class="cursor-pointer no-drag"
									src="../../../public/icon-project/music_added.png"
									@click="addMelody(problem.id, ind, point.id)"
									title="Прикрепить аудиофайл к типу простоя"
									v-if="problem.melodu != ''"
								></v-img>
								<v-img
									width="20"
									class="cursor-pointer no-drag"
									src="../../../public/icon-project/music_add.png"
									@click="addMelody(problem.id, ind, point.id)"
									title="Прикрепить аудиофайл к типу простоя"
									v-else
								></v-img>
								<v-img
									width="20"
									class="cursor-pointer no-drag"
									src="../../../public/icon-project/delete-downtime-icon.svg"
									@click="deleteProblem(problem.id, point.id, index)"
									title="Удалить тип простоя"
								></v-img>
							</div>
						</v-card>
					</draggable>
					<div v-else>
						<span
							v-if="problems_area.length == 0"
							class="text-caption font-weight-bold"
							>Список простоев пуст</span
						>
					</div>
				</v-alert>

				<v-alert v-if="activeTab === 'email-list' && activePointId === point.id">
					<div class="d-flex align-center justify-end">
						<AddButton label="Добавить email" @click="isShowDialogAddEmail()" />
					</div>

					<v-data-table
						:headers="headersEmailAdministration"
						:items="emailList"
						:loading="tabContentLoading"
						loading-text="Загрузка..."
						class="elevation-1 text-subtitle-2 ma-5 align-start"
						no-data-text="Данные отсутствуют"
						hide-default-footer
					>
						<template v-slot:[`item.actions`]="{ item }">
							<v-icon @click="deleteEmail(item)">mdi-delete</v-icon>
						</template>
					</v-data-table>
				</v-alert>

				<v-alert v-if="activeTab === 'downtime-mailing' && activePointId === point.id">
					<v-data-table
						:headers="headersDowntimeMailing"
						:items="downtime_mailing_data"
						:loading="tabContentLoading"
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
									@click:close="deleteDowntimeMailing(m.id)"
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
					v-if="activeTab === 'shift-working-hours' && activePointId === point.id"
					class="pa-5 ml-3 mb-2"
				>
					<div
						v-if="hasSavedShiftWorkingHours && !shiftWorkingHoursEditing"
						class="d-flex align-center flex-wrap"
					>
						<span class="text-subtitle-2 mr-3">
							Время смены:
							<strong>{{ displayedShiftWorkingHours }}</strong> мин
						</span>
						<v-btn
							icon
							small
							title="Редактировать"
							@click="startEditShiftWorkingHours()"
						>
							<v-icon small>mdi-pencil</v-icon>
						</v-btn>
						<v-btn
							icon
							small
							title="Удалить"
							:loading="shiftWorkingHoursSaving"
							@click="deleteShiftWorkingHours()"
						>
							<v-icon small>mdi-delete</v-icon>
						</v-btn>
					</div>
					<div v-else class="d-flex align-center flex-wrap">
						<v-text-field
							v-model="shiftWorkingHoursValue"
							label="Время смены"
							solo
							dense
							class="mr-4"
							style="max-width: 320px"
							hide-details
						></v-text-field>
						<v-btn
							color="#7C919E"
							class="white--text mr-2"
							:loading="shiftWorkingHoursSaving"
							@click="saveShiftWorkingHours()"
						>
							Сохранить
						</v-btn>
						<v-btn
							v-if="hasSavedShiftWorkingHours"
							text
							:disabled="shiftWorkingHoursSaving"
							@click="cancelEditShiftWorkingHours()"
						>
							Отмена
						</v-btn>
					</div>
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
					<v-form ref="addForm">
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
					<v-form ref="downtimeMailingForm">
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
						:disabled="!downtimeMailingEmail || !downtimeMailingEmail.includes('@')"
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
			:users="users"
			@saveResponsible="saveResponsible"
		/>

		<!-- окно добавления опций -->
		<DialogAddOptions
			:dialogAddOptions.sync="dialogAddOptions"
			:skipExternal="skipExternal"
			:checkbox_actions="checkbox_actions"
			:headers_options="headers_options"
			:options_list="options_list"
			:maitanenceSipExternalName="maitanenceSipExternalName"
			:typesDownTime="typesDownTime"
			:typeDownTime.sync="typeDownTime"
			:saveIntervalTime="saveIntervalTime"
			@changeClassification="changeClassification"
			@editProblemStatusMaitanence="editProblemStatusMaitanence"
			@completeAddOptions="completeAddOptions"
			@closeDialogAddOptions="closeDialogAddOptions"
			@setIntervalTime="setIntervalTime"
			@saveResponsibleId="saveResponsibleId"
		/>

		<!-- окно добавления нового дефекта -->
		<DialogAddDefectLevelOne
			:dialog-add-defect-level-one.sync="dialogAddDefectLevelOne"
			:defect-value.sync="defectValue"
			:defects-list-one-level="defectsListOneLevel"
			@save-defect-one-level="saveDefectOneLevel"
		/>

		<DialogAddDefectLevelTwo
			:defect-value.sync="defectValue"
			:defects_name="defects_name"
			:defects-list-one-level-replace="defectsListOneLevelReplace"
			:dialog-add-defect-level-two.sync="dialogAddDefectLevelTwo"
			@save-defect-two-level="saveDefectTwoLevel"
		/>

		<!-- окно добавления новой точки простоя -->
		<DialogAddIdlePoint
			:dialogAddIdlePoint.sync="dialogAddIdlePoint"
			:reason_downtime_title="reason_downtime_title"
			:users="users"
			:selectedUsers="selectedUsers"
			:intervalTime="intervalTime"
			:typesDownTime="typesDownTime"
			:skipExternal="skipExternal"
			:audios="audios"
			@newIdlePoint="newIdlePoint"
		/>

		<!-- окно редактирования структуры -->
		<DialogEditingStructure
			:dialogEditStructure.sync="dialogEditStructure"
			:flagSbs="flagSbs"
			:production_list="production_list"
			:production_lines_list="production_lines_list"
			:production_areas_list="production_areas_list"
			:production_id.sync="production_id"
			:line_id.sync="line_id"
			:area_id.sync="area_id"
			:area_point_id="save_id_area"
			:streams="streams"
			:streamValue="streamValue"
			@confirm_complete="confirm_complete"
		/>
		<!-- окно добавления мелоди к простою-->
		<DialogAddMelodySelection
			:dialogMelodySelection.sync="dialogMelodySelection"
			:audios="audios"
			@addAudio="addAudio"
		/>

		<BaseDialog v-model="confrimDeleteDialog" width="50%">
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
							{{ saveTitleCP }}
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
					<v-btn
						color="#2d2d2d"
						class="mr-2"
						dark
						@click="closeConfrimDeleteDialog"
					>
						Отменить
					</v-btn>
					<v-btn color="#7C919E" dark @click="deleteControlPoints">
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

		<v-snackbar v-model="alert">
			{{ alert_message }}
			<template>
				<v-btn small color="pink" text @click="alert = false"> Закрыть </v-btn>
			</template>
		</v-snackbar>
		<v-snackbar v-model="snackbar">
			{{ error_message }}
			<v-btn color="pink" text @click="snackbar = false"> Close </v-btn>
		</v-snackbar>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import MessageSnackbar from "@/components/general-ui/message-ui/MessageSnackbar.vue"
import AddButton from "@/components/general-ui/AddButton.vue"
import draggable from "vuedraggable"

import DialogAddIdlePoint from "@/components/controlPoints/dialogs/DialogAddIdlePoint.vue"
import DialogAddMelodySelection from "@/components/controlPoints/dialogs/DialogAddMelodySelection.vue"
import DialogAddOptions from "@/components/controlPoints/dialogs/DialogAddOptions.vue"
import DialogAddResponsible from "@/components/controlPoints/dialogs/DialogAddResponsible.vue"
import DialogEditingStructure from "@/components/controlPoints/dialogs/DialogEditingStructure.vue"
import EmptyState from "@/components/general-ui/EmptyState.vue"

import BaseDialog from "@/components/base-components/BaseDialog.vue"
import DefectsCard from "@/components/controlPoints/DefectsCard.vue"
import DialogAddDefectLevelOne from "@/components/controlPoints/dialogs/DialogAddDefectLevelOne.vue"
import DialogAddDefectLevelTwo from "@/components/controlPoints/dialogs/DialogAddDefectLevelTwo.vue"
import ContolPointsHeader from "@/components/controlPoints/header/ContolPointsHeader.vue"

import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
	switchBackground,
} from "@/constans/colors.js"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"

export default {
	name: "ControlPoints",
	components: {
		DefectsCard,
		MessageSnackbar,
		AddButton,
		DialogAddDefectLevelOne,
		DialogAddIdlePoint,
		draggable,
		DialogEditingStructure,
		DialogAddMelodySelection,
		DialogAddOptions,
		DialogAddResponsible,
		ContolPointsHeader,
		EmptyState,
		DialogAddDefectLevelTwo,
		BaseDialog,
	},
	data() {
		return {
			controlPointsLoading: true,
			togglingPointId: null,
			confrimDeleteDialog: false,
			saveIdCP: null,
			saveTitleCP: "",
			allQntDefect: 16,

			selectedDefects: [],
			maxSelectedDefects: 16,
			expiresIn: "",
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			switchBackground,
			activePointId: null,
			isButtonDisabled: false,
			activeTab: "",
			save_id: 0,
			save_id_problem: 0,

			value: null,
			switch_value: false,
			headers: [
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
			successSnackbar: false,
			errorSnackbar: false,

			problems_data: [],
			options_list: [],
			layout: {},
			control_points: [],
			tabContentLoading: false,

			alert_message: "",
			alert: false,
			problems_area: [],

			snackbar: false,
			error_message: "",

			interface_number: 0,

			save_index: 0,
			defects_list_area: [],

			defectsListLevelOne: [],
			defectsListLevelTwo: [],

			save_point_id: 0,
			responsible_defects_id: null,
			title_control_points: "",
			save_id_area: 0,
			save_maitanence_id: 0,

			save_id_problem: 0,
			options_obj: {},

			// props в компонент DialogAddDefectLevelOne
			dialogAddDefectLevelOne: false,
			defects_name: "",

			dialogAddDefectLevelTwo: false,

			// props в компонент DialogNewIdlePoint
			dialogAddIdlePoint: false,
			reason_downtime_title: "",
			// props в компонент DialogNewIdlePoint, DialogAddResponsible
			users: [],
			selectedUsers: [],

			// props в компонент DialogEditingStructure
			dialogEditStructure: false,
			production_list: [],
			production_lines_list: [],
			production_areas_list: [],
			production_id: 0,
			line_id: 0,
			area_id: 0,

			// props в компонент DialogAddMelodySelection
			dialogMelodySelection: false,

			showSnackbar: false,
			backgroundSnackbarMessage: "",
			textSnackbarMessage: "",
			audios: [
				{
					name: "Аудио 1",
					src: require("../../../public/sound-project/sound1.mp3"),
					add_status: false,
				},
				{
					name: "Аудио 2",
					src: require("../../../public/sound-project/sound2.mp3"),
					add_status: false,
				},
				{
					name: "Аудио 3",
					src: require("../../../public/sound-project/sound3.mp3"),
					add_status: false,
				},
				{
					name: "Аудио 4",
					src: require("../../../public/sound-project/sound4.mp3"),
					add_status: false,
				},
				{
					name: "Аудио 5",
					src: require("../../../public/sound-project/sound5.mp3"),
					add_status: false,
				},
			],

			// props в компонент DialogAddOptions
			dialogAddOptions: false,
			checkbox_actions: false,
			headers_options: [
				{
					text: "Название настройки",
					value: "title",
				},
			],
			options_list: [],
			maitanenceSipExternalName: null,
			// props в компонент DialogAddResponsible
			dialogAddResponsible: false,

			interfaceNumber: 3,
			addMedolyicon: require("../../../public/icon-project/add-melody-icon.svg"),
			addedMelodyIcon: require("../../../public/icon-project/add-melody-icon.svg"),
			typeDownTime: "",

			intervalTime: null,
			saveIntervalTime: null,

			defectValue: null,

			defectsListOneLevel: [],

			loadingStates: [], // Для отслеживания состояния загрузки каждой карточки

			defectsListOneLevelReplace: [],

			streams: [
				{
					title: "1 поток",
					value: "1",
				},
				{
					title: "2 потока",
					value: "2",
				},
				{
					title: "Многопоточные",
					value: "18",
				},
			],

			headersEmailAdministration: [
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
			emailList: [],
			shiftWorkingHoursValue: "",
			shiftWorkingHoursEditing: false,
			shiftWorkingHoursSaving: false,
			emailValue: "",
			dialogAddEmail: false,
			dialogAddDowntimeMailing: false,
			downtimeMailingEmail: "",
			downtimeMailingNotifyStart: true,
			downtimeMailingNotifyEnd: true,
			downtimeMailingSaveProblemId: null,
			downtime_mailing_data: [],
			headersDowntimeMailing: [
				{ text: "Тип простоя", value: "title" },
				{ text: "Email рассылка", value: "emails" },
				{ text: "Добавить", value: "actions", align: "end" },
			],
			emailRules: [
				value => !!value || "Поле email обязательно для заполнения",
				value => {
					const emailPattern =
						/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
					return emailPattern.test(value) || "Введите корректный email@mail.ru"
				},
			],

			skipExternal: [],

			streamValue: "",

			flagSbs: false,
		}
	},

	watch: {
		production_id() {
			this.getProductionLinesMaitanence()
		},
		line_id() {
			this.getProductionAreasMaitanence()
		},
	},
	created() {
		this.getAppsUsers()
		this.getLayoutById()
		this.getControlPoints()
	},

	methods: {
		truncateTitle(title, maxLength = 15) {
			if (title.length <= maxLength) return title
			return title.substring(0, maxLength) + "..."
		},
		async setStatusFirstVisibleDefects(id) {
			const payload = {
				array_id_defects: this.selectedDefects,
				area_id: id,
			}
			try {
				const response = await httpServer.post(
					"/ControlList/set_status_first_visible_defects",
					payload
				)

				this.$toast.success(response.data.message)
			} catch (error) {
				this.$toast.error("Ошибка")
			} finally {
				this.showDefectsListByArea(id, this.save_index)
			}
		},

		isDefectDisabled(defectId) {
			return (
				!this.isDefectSelected(defectId) &&
				this.selectedDefects.length >= this.maxSelectedDefects
			)
		},
		toggleDefectSelection(defectId) {
			const index = this.selectedDefects.indexOf(defectId)
			if (index > -1) {
				this.selectedDefects.splice(index, 1)
			} else {
				if (this.selectedDefects.length < this.maxSelectedDefects) {
					this.selectedDefects.push(defectId)
				}
				if (this.selectedDefects.length == this.maxSelectedDefects) {
					this.$toast.success("Выбрано максимальное количество дефектов")
					return
				}
			}
		},
		isDefectSelected(defectId) {
			return this.selectedDefects.includes(defectId)
		},
		async saveResponsibleId(selectedResponsibleId) {
			const payload = {
				id: this.save_id,
				id_sip: selectedResponsibleId,
			}
			try {
				const response = await httpServer.post(
					"/maitanence/set_sip_external",
					payload
				)
				this.getSkipExternal()
				this.getOptions()
				this.$toast.success(response.data.message)
			} catch (err) {}
		},
		async getSkipExternal() {
			try {
				const response = await httpServer.post("/maitanence/get_sip_external")

				this.skipExternal = response.data.data
			} catch (err) {
				console.log(err)
			}
		},
		getDefectsListOneLevel(pointId) {
			httpServer
				.post(
					"/ControlList/defects_1lvl_get_area_free2add",
					{
						area_id: pointId,
					},

					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.defectsListOneLevel = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		getDefectsListOneLevelReplace(pointId) {
			httpServer
				.post(
					"/ControlList/defects_1lvl_get_area",
					{
						area_id: pointId,
					},

					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.defectsListOneLevelReplace = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		closeDialogAddOptions() {
			httpServer
				.post(
					"/andon/getProblemListByArea",
					{
						point_id: this.save_point_id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.problems_area = res.data
					this.dialogAddOptions = false
				})
				.catch(error => {
					console.log(error)
				})
		},
		// редактирвоние статуса ремонта
		editProblemStatusMaitanence(checkbox_actions) {
			httpServer
				.post(
					"/maitanence/edit_problem_status_maitanence ",
					{
						id: this.save_id,
						flag: checkbox_actions,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.getOptions()
				})
				.finally(() => {
					if (checkbox_actions) {
						this.getSkipExternal()
					}
				})
		},
		editStructure(id) {
			this.getProductionListMaitanence()
			this.dialogEditStructure = true
			this.save_id_area = id

			const targetPoint = this.filteredPoints.find(point => point.id === id)
			if (targetPoint && targetPoint.structure) {
				this.production_id = targetPoint.structure.production_id
				this.line_id = targetPoint.structure.prod_line_id
				this.area_id = targetPoint.structure.id_area
				this.streamValue = targetPoint.way
				this.flagSbs = targetPoint.flag_sbs
			}
		},

		getProductionListMaitanence() {
			const headers = { Authorization: `Bearer ${localStorage.jwt}` }

			httpServer
				.post("/maitanence/get_productions_maitanence", {}, { headers })
				.then(response => {
					this.production_list = response.data
				})
				.catch(error => {
					console.error("Error fetching production list:", error)
				})
		},

		getProductionLinesMaitanence() {
			const headers = { Authorization: `Bearer ${localStorage.jwt}` }
			const data = { id: this.production_id }

			httpServer
				.post("/maitanence/get_production_lines_maitanence", data, { headers })
				.then(response => {
					this.production_lines_list = response.data
				})
				.catch(error => {
					console.error("Error fetching production lines list:", error)
				})
		},

		getProductionAreasMaitanence() {
			httpServer
				.post(
					"/maitanence/get_production_areas_maitanence",
					{
						id: this.line_id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.production_areas_list = response.data
				})
		},
		openDialogAddOptions(id, index, point_id, kd_melodu) {
			this.save_id = id
			this.saveIntervalTime = Number(kd_melodu)

			this.save_index = index
			this.save_point_id = point_id
			this.dialogAddOptions = true
			this.getOptions()
			let arrayPost = this.problems_area
				.filter(model => model.id === id)
				.map(object => object)
			this.typeDownTime = arrayPost[0].classification_downtime
			httpServer
				.post(
					"/andon/classification_downtime_edit",
					{
						id: arrayPost[0].id,
						title: arrayPost[0].classification_downtime,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async () => {})
				.catch(() => {})
		},

		async getOptions() {
			try {
				const response = await httpServer.post(
					"/andon/pr_get_id",
					{ id: this.save_id },
					{
						headers: {
							Authorization: `Bearer ${localStorage.jwt}`,
						},
					}
				)

				const { pr, maitanence_status } = response.data
				this.options_list = pr
				this.maitanenceSipExternalName =
					response.data.id_maitanence_sip_external_title
				this.options_obj = response.data

				const activeControlPoint = this.control_points.find(
					el => el.id === this.activePointId
				)

				if (activeControlPoint) {
					this.checkbox_actions = JSON.parse(maitanence_status)
				}
			} catch (error) {
				console.error("Error fetching options:", error)
			}
		},

		async deleteDefect(id_defect) {
			try {
				await httpServer.post(
					"/ControlList/del_defects",
					{ id: id_defect },
					{
						headers: {
							Authorization: `Bearer ${localStorage.jwt}`,
						},
					}
				)

				this.showDefectsListByArea(this.activePointId, this.save_index)

				this.showSnackbar = true
				this.backgroundSnackbarMessage = "success"
				this.textSnackbarMessage = "Успешно удалено"
			} catch (error) {
				this.showSnackbar = true
				this.backgroundSnackbarMessage = "error"
				this.textSnackbarMessage = "Ошибка удаления"
			}
		},

		getLayoutById() {
			httpServer
				.post(
					"/andon/getLayoutById",
					{
						id: this.$route.params.id,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async res => {
					this.layout = res.data
				})
				.catch(error => {
					console.log(error)
				})
		},
		getResponsibleArea() {
			httpServer
				.post(
					"/andon/responsibleArea",
					{
						point_id: this.save_id,
					},

					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(res => {
					this.problems_data = res.data
				})
				.catch(error => {
					console.log(error)
				})
				.finally(() => {
					this.tabContentLoading = false
				})
		},
		async getControlPoints({ silent = false } = {}) {
			if (!silent) this.controlPointsLoading = true
			try {
				const response = await httpServer.post(
					"/andon/getControlPoinsByLayoutId",
					{ id: this.$route.params.id },
					{
						headers: {
							Authorization: `Bearer ${localStorage.jwt}`,
						},
					}
				)

				this.control_points = response.data
				this.initializeControlPoints(this.control_points)
			} catch (error) {
				console.error("Error fetching control points:", error)
			} finally {
				this.controlPointsLoading = false
			}
		},

		initializeControlPoints(controlPoints) {
			controlPoints.forEach(element => {
				element.switch_value = element.status === "active"
			})
		},
		getAppsUsers() {
			httpServer
				.post("/Auth/getAppsUsers", {
					app_id: 1,
				})
				.then(response => {
					this.users = response.data
				})
				.catch(error => {
					console.log(error)
				})
		},

		showProblemListByArea(id, index) {
			this.activeTab = "type-downtime"
			this.activePointId = id
			this.save_index = index
			this.problems_area = []
			this.tabContentLoading = true

			httpServer
				.post("/andon/getProblemListByArea", { point_id: id })
				.then(res => {
					this.problems_area = res.data
				})
				.catch(error => console.log(error))
				.finally(() => {
					this.tabContentLoading = false
				})
		},
		showAdminEmailList(id, index) {
			this.activeTab = "email-list"
			this.activePointId = id
			this.save_index = index
			this.emailList = []
			this.fetchEmailList(id)
		},

		showShiftWorkingHoursPanel(id, index) {
			this.activeTab = "shift-working-hours"
			const point = this.control_points.find(point => point.id === id)
			this.shiftWorkingHoursValue =
				point?.shift_working_hours != null ? String(point.shift_working_hours) : ""
			this.shiftWorkingHoursEditing = false
			this.activePointId = id
			this.save_index = index
		},

		startEditShiftWorkingHours() {
			this.shiftWorkingHoursEditing = true
		},

		cancelEditShiftWorkingHours() {
			const point = this.control_points.find(
				point => point.id === this.activePointId
			)
			this.shiftWorkingHoursValue =
				point?.shift_working_hours != null ? String(point.shift_working_hours) : ""
			this.shiftWorkingHoursEditing = false
		},

		async saveShiftWorkingHours() {
			this.shiftWorkingHoursSaving = true
			const payload = {
				id_area: this.activePointId,
				shift_working_hours: this.shiftWorkingHoursValue,
			}
			try {
				const response = await httpServer.post(
					"/andon/update_shift_working_hours",
					payload
				)
				const point = this.control_points.find(
					point => point.id === this.activePointId
				)
				if (point) {
					point.shift_working_hours = response.data.shift_working_hours
				}
				this.shiftWorkingHoursValue =
					response.data.shift_working_hours != null
						? String(response.data.shift_working_hours)
						: ""
				this.shiftWorkingHoursEditing = false
				this.$toast.success("Время смены успешно сохранено")
			} catch (err) {
				this.$toast.error("Ошибка сохранения времени смены")
			} finally {
				this.shiftWorkingHoursSaving = false
			}
		},

		async deleteShiftWorkingHours() {
			this.shiftWorkingHoursSaving = true
			const payload = {
				id_area: this.activePointId,
				shift_working_hours: "",
			}
			try {
				await httpServer.post("/andon/update_shift_working_hours", payload)
				const point = this.control_points.find(
					point => point.id === this.activePointId
				)
				if (point) {
					point.shift_working_hours = null
				}
				this.shiftWorkingHoursValue = ""
				this.shiftWorkingHoursEditing = false
				this.$toast.success("Время смены удалено")
			} catch (err) {
				this.$toast.error("Ошибка удаления времени смены")
			} finally {
				this.shiftWorkingHoursSaving = false
			}
		},

		updateSelectedDefectsFromApi(defects) {
			const visibleDefects = defects.flatMap(item => {
				if (item.status_first_visible === true) {
					return item.id
				}
				return []
			})
			this.selectedDefects = [...new Set(visibleDefects)]
		},
		showDefectsListByArea(id, index) {
			this.activeTab = "types-downtime"
			this.activePointId = id
			this.save_index = index

			this.$store.dispatch("getDefectsArea/fetchDefectsArea", id)
		},

		showProblemByAreaList(id, index) {
			this.activeTab = "responsible"
			this.activePointId = id
			this.save_id = id
			this.save_index = index
			this.problems_data = []
			this.tabContentLoading = true

			httpServer
				.post("/andon/getProblemListByArea", { point_id: id })
				.then(res => {
					this.problems_area = res.data
					this.getResponsibleArea()
				})
				.catch(error => {
					console.log(error)
					this.tabContentLoading = false
				})
		},

		showDialogSimple(id, index) {
			this.activeTab = "new-type-downtime"
			this.activePointId = id

			this.dialogAddIdlePoint = true
			this.save_id = id

			this.save_index = index
			this.getSkipExternal()
		},

		showDefectsOneLevelAddDialog(point_id, index) {
			this.activeTab = "new-defects"
			this.activePointId = point_id
			this.dialogAddDefectLevelOne = true
			this.save_point_id = point_id
			this.save_index = index
			this.getDefectsListOneLevel(point_id)
		},
		showDefectsTwoLevelAddDialog(point_id, index) {
			this.activeTab = "new-defects"
			this.activePointId = point_id
			this.dialogAddDefectLevelTwo = true
			this.save_point_id = point_id
			this.save_index = index
			this.getDefectsListOneLevelReplace(point_id)
		},

		deleteProblem(id, point_id, index) {
			httpServer
				.post("/andon/deleteProblem", {
					id: id,
				})
				.then(() => {
					this.showProblemListByArea(point_id, index)
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Успешно удалено"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка удаления"
				})
		},
		changePointStatus(id, status) {
			httpServer
				.post("/andon/changePointStatus", {
					id: id,
					status: status,
				})
				.then(() => {
					this.getControlPoints({ silent: true })

					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Статус успешно изменен"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка изменения статуса"
				})
		},

		showDialogAddResponsible(id) {
			this.save_id_problem = id
			this.dialogAddResponsible = true
			this.selectedUsers = []
			this.problems_data.forEach(problem => {
				problem.people.forEach(people => {
					if (problem.id == id) {
						this.selectedUsers.push(Number(people.id_users))
					}
				})
			})
		},
		saveResponsible(selectedUsers) {
			httpServer
				.post("/andon/changeResponsibleArea", {
					id: this.save_id_problem,
					users: selectedUsers,
				})
				.then(() => {
					this.getResponsibleArea()
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Успешно сохранено"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка сохранения"
				})

			this.dialog = false
			this.selectedUsers = []
		},
		switchValueToggle(id, currentStatus) {
			if (this.togglingPointId === id) return // запрос уже в процессе — игнорируем повторный клик

			const newStatus = currentStatus === "active" ? "not_active" : "active"
			this.togglingPointId = id

			httpServer
				.post("/andon/changePointStatus", {
					id: id,
					status: newStatus,
				})
				.then(() => {
					this.getControlPoints({ silent: true })
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Статус контрольной точки успешно изменен"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage =
						"Ошибка изменения статуса контрольной точки"
				})
				.finally(() => {
					this.togglingPointId = null
				})
		},
		confrimDelete(id, title) {
			this.confrimDeleteDialog = true
			this.saveIdCP = id
			this.saveTitleCP = title
		},
		closeConfrimDeleteDialog() {
			this.confrimDeleteDialog = false
		},
		deleteControlPoints() {
			httpServer
				.post("/andon/changePointStatus", {
					id: this.saveIdCP,
					status: "delete",
				})
				.then(() => {
					this.getControlPoints({ silent: true })

					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Контрольная точка успешно удалена"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка удаления"
				})
				.finally(() => {
					this.confrimDeleteDialog = false
				})
		},

		addMelody(id, index, point_id) {
			this.save_id_problem = id
			this.save_point_id = point_id
			this.save_index = index
			this.dialogMelodySelection = true

			const problemItem = this.problems_area.find(item => item.id === id)
			if (problemItem) {
				this.updateAudioStatus(problemItem.id)
			}
		},

		updateAudioStatus(id) {
			const item = this.problems_area.find(item => item.id === id)
			if (item) {
				this.audios.forEach(el => {
					el.add_status = el.name === item.melodu
				})
			}
		},

		backInterface() {
			this.$router.push("/LayoutsList")
		},

		// emits компонента DialogAddIdlePoint

		newIdlePoint(
			reason_downtime_title,
			selectedUsers,
			intervalTime,
			extras = {}
		) {
			httpServer
				.post(
					"/andon/newProblemByArea",
					{
						point_id: this.save_id,
						title: reason_downtime_title,
						users: selectedUsers,
						kd: intervalTime,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					await this.showProblemListByArea(this.save_id, this.save_index)
					const created = this.findCreatedDowntimeType(reason_downtime_title)
					if (created?.id) {
						await this.applyIdlePointCreateExtras(created.id, extras)
						await this.showProblemListByArea(this.save_id, this.save_index)
					}

					this.new_problem_title = ""
					this.selectedUsers = []

					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Успешно сохранено"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка сохранения"
				})
			this.dialog1 = false
		},
		findCreatedDowntimeType(title) {
			const matches = (this.problems_area || []).filter(
				(item) => item.title === title
			)
			return matches[matches.length - 1] || null
		},
		/**
		 * Доп. поля с единого экрана создания. Контракт newProblemByArea не меняем —
		 * остальное вешаем существующими ручками, пока бэкенд не соберёт один payload.
		 */
		async applyIdlePointCreateExtras(problemId, extras) {
			if (!problemId || !extras || typeof extras !== "object") {
				return
			}
			const auth = {
				headers: { Authorization: "Bearer " + localStorage.jwt },
			}
			try {
				if (extras.classification) {
					await httpServer.post(
						"/andon/classification_downtime_edit",
						{ id: problemId, title: extras.classification },
						auth
					)
				}
				if (extras.callDuty) {
					await httpServer.post(
						"/maitanence/edit_problem_status_maitanence ",
						{ id: problemId, flag: true },
						auth
					)
					if (extras.dutyId) {
						await httpServer.post("/maitanence/set_sip_external", {
							id: problemId,
							id_sip: extras.dutyId,
						})
					}
				}
				for (const optionTitle of extras.options || []) {
					await httpServer.post(
						"/andon/pr_save",
						{ operation_id: problemId, title: optionTitle },
						auth
					)
				}
				if (extras.audioName) {
					await httpServer.post("/andon/saveMusicAlerts", {
						operation_id: problemId,
						melodu: extras.audioName,
					})
				}
			} catch (error) {
				console.error("ControlPoints: applyIdlePointCreateExtras", error)
			}
		},
		async onDowntimeTypesReorder(evt) {
			const moved = this.problems_area[evt.newIndex]
			try {
				await httpServer.post("/andon/moveProblem", {
					id: moved.id,
					position: evt.newIndex,
				})
				this.showSnackbar = true
				this.backgroundSnackbarMessage = "success"
				this.textSnackbarMessage = "Порядок типов простоя сохранён"
			} catch (e) {
				console.log(e)
				this.showSnackbar = true
				this.backgroundSnackbarMessage = "error"
				this.textSnackbarMessage = "Не удалось сохранить порядок, список восстановлен"
				this.showProblemListByArea(this.activePointId, this.save_index)
			}
		},

		// emit события из компонента DialogAddDefect
		saveDefectOneLevel(defectValue) {
			httpServer
				.post(
					"/ControlList/add_defects_lvl1",
					{
						prod_area_id: this.save_point_id,
						id_lvl1: defectValue,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					this.showDefectsListByArea(this.activePointId, this.save_index)
					this.$toast.success("Дефект 1 уровня успешно сохранен!")
				})
				.catch(() => {
					this.$toast.error("Ошибка сохранения дефекта!")
				})
		},
		saveDefectTwoLevel(defectsName, defectValue) {
			httpServer
				.post(
					"/ControlList/add_defects_lvl2",
					{
						prod_area_id: this.save_point_id,
						defects_name: defectsName,
						id_lvl1: defectValue,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					this.showDefectsListByArea(this.activePointId, this.save_index)
					this.$toast.success("Дефект 2 уровня успешно сохранен!")
				})
				.catch(() => {
					this.$toast.error("Ошибка сохранения дефекта!")
				})
		},
		// emit события из компонента DialogEditingStructure
		async confirm_complete(area_id, streamValue) {
			const payload = {
				id: this.save_id_area,
				maitanence_id: area_id,
			}

			try {
				await httpServer.post(
					"/andon/add_id_maitanence_to_areasAndon",
					payload,
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)

				this.$toast.success("Успешное изменение")
				this.getControlPoints({ silent: true })
			} catch (error) {
				this.$toast.error("Ошибка изменения")
			} finally {
				this.dialogEditStructure = false
			}

			try {
				await httpServer.post(
					"/andon/set_logical_way",
					{
						id_area: this.save_id_area,
						way: streamValue,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)

				this.$toast.success("Успешное изменение количества потоков")
				this.getControlPoints({ silent: true })
			} catch (error) {
				this.$toast.error("Ошибка изменения количества потоков")
			} finally {
				this.dialogEditStructure = false
			}
		},
		// emit события из компонента DialogAddMelodySelection
		addAudio(nameMelody) {
			httpServer
				.post("/andon/saveMusicAlerts", {
					operation_id: this.save_id_problem,
					melodu: nameMelody,
				})
				.then(() => {
					this.dialogMelodySelection = false

					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Аудиофайл успешно применен к типу простоя"
					httpServer
						.post(
							"/andon/getProblemListByArea",
							{
								point_id: this.save_point_id,
							},
							{
								headers: {
									Authorization: "Bearer " + localStorage.jwt,
								},
							}
						)
						.then(async res => {
							this.problems_area = res.data
						})
						.catch(error => {
							console.log(error)
						})
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка применения аудиофайла"
				})
		},
		// emit события из компонента DialogCompleteAddOptions -> DialogAddOptions -> родительский копононент
		completeAddOptions(nameOptions) {
			httpServer
				.post(
					"/andon/pr_save",
					{
						operation_id: this.save_id,
						title: nameOptions,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					this.getOptions()
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Успешно сохранено"

					this.name_options = ""
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка сохранения"
				})
		},
		changeClassification(classificationDownTime) {
			httpServer
				.post(
					"/andon/classification_downtime_edit",
					{
						id: this.save_id,
						title: classificationDownTime,
					},
					{
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					}
				)
				.then(async () => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage = "Классификация простоя успешно изменена"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage = "Ошибка изменения классификации простоя"
				})
		},
		setIntervalTime(intervalTime) {
			httpServer
				.post("/andon/set_time_kd_melodu", {
					problem_id: this.save_id,
					kd: intervalTime,
				})
				.then(async () => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "success"
					this.textSnackbarMessage =
						"Время интервала воспроизведения звукового сигнала простоя успешно обновлено"
				})
				.catch(() => {
					this.showSnackbar = true
					this.backgroundSnackbarMessage = "error"
					this.textSnackbarMessage =
						"Ошибка обновления времени воспроизведения звукового сигнала простоя"
				})
		},
		async fetchEmailList(id) {
			const payload = {
				area_id: id,
			}
			this.tabContentLoading = true
			try {
				const response = await httpServer.post(
					"/andon/mailing_MW_get2area",
					payload
				)
				this.emailList = response.data.mailing_list
			} catch (err) {
				console.log(err)
			} finally {
				this.tabContentLoading = false
			}
		},
		isShowDialogAddEmail() {
			this.dialogAddEmail = true
		},

		closeAddEmailDialog() {
			this.dialogAddEmail = false
			this.emailValue = ""
		},
		async completeAddEmail() {
			this.dialogAddEmail = false

			const payload = {
				area_id: this.activePointId,
				mail: this.emailValue,
			}
			try {
				await httpServer.post("/andon/mailing_MW_insert", payload)
				this.fetchEmailList(this.activePointId)
				this.$toast.success(`Успешное сохранение ${this.emailValue} `)
			} catch (err) {
				this.$toast.error("Ошибка сохранения")
			} finally {
				this.emailValue = ""
			}
		},

		async deleteEmail(item) {
			const payload = {
				id: item.mailing_id,
			}
			try {
				await httpServer.post("/andon/mailing_MW_delete", payload)
				this.fetchEmailList(this.activePointId)
				this.$toast.success(`Успешное сохранение ${item.mail_url} `)
			} catch (err) {
				this.$toast.error(`Ошибка удаления ${item.mail_url} `)
			}
		},
		showDowntimeMailingList(id, index) {
			this.activeTab = "downtime-mailing"
			this.activePointId = id
			this.save_index = index
			this.downtime_mailing_data = []
			this.fetchDowntimeMailingByArea(id)
		},
		async fetchDowntimeMailingByArea(areaId) {
			this.tabContentLoading = true
			try {
				const response = await httpServer.post("/andon/downtimeMailingGetByArea", { area_id: areaId })
				this.downtime_mailing_data = response.data
			} catch (err) {
				this.$toast.error("Ошибка загрузки рассылки простоев")
			} finally {
				this.tabContentLoading = false
			}
		},
		showDialogAddDowntimeMailing(problemId) {
			this.downtimeMailingSaveProblemId = problemId
			this.downtimeMailingEmail = ""
			this.downtimeMailingNotifyStart = true
			this.downtimeMailingNotifyEnd = true
			this.dialogAddDowntimeMailing = true
		},
		async completeAddDowntimeMailing() {
			this.dialogAddDowntimeMailing = false
			try {
				await httpServer.post("/andon/downtimeMailingAdd", {
					problem_id: this.downtimeMailingSaveProblemId,
					email: this.downtimeMailingEmail,
					notify_start: this.downtimeMailingNotifyStart,
					notify_end: this.downtimeMailingNotifyEnd,
				})
				this.fetchDowntimeMailingByArea(this.activePointId)
				this.$toast.success(`Email ${this.downtimeMailingEmail} добавлен`)
			} catch (err) {
				this.$toast.error("Ошибка добавления email")
			}
		},
		hasNotifyStart(item) {
			return item.mailings && item.mailings.some(m => m.notify_start)
		},
		hasNotifyEnd(item) {
			return item.mailings && item.mailings.some(m => m.notify_end)
		},
		async deleteDowntimeMailing(id) {
			try {
				await httpServer.post("/andon/downtimeMailingDelete", { id })
				this.fetchDowntimeMailingByArea(this.activePointId)
				this.$toast.success("Email удалён")
			} catch (err) {
				this.$toast.error("Ошибка удаления email")
			}
		},
		truncatedTitle(title) {
			const maxLength = 30
			if (title.length > maxLength) {
				return title.substring(0, maxLength) + "..."
			}
			return title
		},
		isDefectSelected(defectId) {
			return this.selectedDefects.includes(defectId)
		},
	},
	computed: {
		typesDownTime() {
			return DOWNTIME_TYPES
		},
		qntDefect() {
			return this.selectedDefects.length
		},

		isAddButtonDisabled() {
			return (
				!this.emailValue ||
				!this.emailValue.includes("@") ||
				!this.emailValue.includes(".")
			)
		},
		hasSavedShiftWorkingHours() {
			const point = this.control_points.find(
				point => point.id === this.activePointId
			)
			return (
				point?.shift_working_hours != null && point?.shift_working_hours !== ""
			)
		},
		displayedShiftWorkingHours() {
			const point = this.control_points.find(
				point => point.id === this.activePointId
			)
			return point?.shift_working_hours ?? this.shiftWorkingHoursValue
		},
		filteredPoints() {
			return this.switch_value
				? this.control_points
				: this.control_points.filter(point => point.status === "active")
		},

		change_num() {
			return this.interface_properties.interface_number
		},

		isButtonValid() {
			return this.new_problem_title.length > 0 && this.selectedUsers.length > 0
		},

		isButtonValid1() {
			return this.defects_name.length > 0
		},
	},
}
</script>

<style lang="scss" scoped>
.test-bg {
	background: #fff;
	z-index: 9999;
	width: 100%;
	height: 100%;
}

.container {
	max-width: 1760px;
	padding: 0 15px;
	margin: 0 auto;
}

.cursor-pointer {
	cursor: pointer;
}

.d-none {
	display: none;
}

.flat-chip {
	border-radius: 0 !important;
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

.area-cards {
	margin: 0;
	color: #fff;
	padding: 20px 0;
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

.defects-card {
	&__title {
		font-weight: 700;
		font-size: 14px;
		color: #2d2d2d;
		text-align: left;
		max-width: 150px;
		white-space: nowrap;
	}
	&__subtitle {
		font-weight: 700;
		font-size: 12px;
		color: #2d2d2dc0;
	}
}

.defect-button {
	display: flex;
	width: 205px;
	gap: 20px;
	align-items: center;
	margin-top: 20px;
	margin-left: auto;
	cursor: pointer;
}

.not-active-card {
	opacity: 0.6;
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
