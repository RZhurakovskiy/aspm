<template>
	<div>
		<PageHeader title="Администрирование простоев">
			<template #actions>
				<AddButton
					v-if="canEdit"
					label="Добавить простой"
					@click="openCreate"
				/>
			</template>
		</PageHeader>

		<v-text-field
			v-model="search"
			label="Поиск по коду или названию"
			prepend-inner-icon="mdi-magnify"
			solo
			dense
			clearable
			hide-details
			class="mb-3"
			style="max-width: 420px"
		/>

		<v-data-table
			:headers="headers"
			:items="filteredDowntimes"
			:loading="loading"
			:items-per-page="-1"
			hide-default-footer
			class="elevation-1"
			loading-text="Загрузка..."
			no-data-text="Справочник простоев пуст"
		>
			<template v-slot:[`item.classification_downtime`]="{ item }">
				{{ classificationTitle(item.classification_downtime) }}
			</template>
			<template v-slot:[`item.code`]="{ item }">
				{{ item.code || "—" }}
			</template>
			<template v-slot:[`item.melody`]="{ item }">
				{{ item.melody || "—" }}
			</template>
			<template v-slot:[`item.call_duty`]="{ item }">
				<span v-if="item.call_duty">{{ dutyTitle(item) }}</span>
				<span v-else>—</span>
			</template>
			<template v-slot:[`item.points`]="{ item }">
				<v-tooltip v-if="item.points.length" bottom max-width="420">
					<template #activator="{ on, attrs }">
						<v-chip small v-bind="attrs" v-on="on">{{ item.points.length }}</v-chip>
					</template>
					<div v-for="point in item.points" :key="point.problem_id">
						{{ pointTitle(point) }}
					</div>
				</v-tooltip>
				<span v-else>—</span>
			</template>
			<template v-slot:[`item.actions`]="{ item }">
				<template v-if="canEdit">
					<v-icon small class="mr-2" title="Редактировать" @click="openEdit(item)"
						>mdi-pencil</v-icon
					>
					<v-icon small title="Удалить" @click="openDelete(item)"
						>mdi-delete</v-icon
					>
				</template>
			</template>
		</v-data-table>

		<DowntimeDialog
			v-model="dialog"
			:downtime="editedDowntime"
			:duties="duties"
			:duties-error="dutiesError"
			:saving="saving"
			@save="saveDowntime"
		/>

		<BaseDialog v-model="deleteDialog" :width="560">
			<template #header>
				<div>Удаление простоя</div>
			</template>
			<template #default>
				<div v-if="deletedDowntime" class="text-center pa-2">
					<v-icon color="error" size="56" class="mb-2">mdi-alert-circle</v-icon>
					<div class="text-body-1">Удалить простой из справочника?</div>
					<div class="mt-3">
						<span
							class="text-subtitle-1 font-weight-bold error--text text--darken-1 px-3 py-1 rounded"
							style="background-color: #ffebee; display: inline-block"
						>
							{{ deletedDowntime.title }}
						</span>
					</div>
					<v-alert
						v-if="deletedDowntime.points.length"
						dense
						text
						type="warning"
						class="mt-4 mb-0 text-left"
					>
						Простой будет удалён и из контрольных точек ({{
							deletedDowntime.points.length
						}}):
						<div v-for="point in deletedDowntime.points" :key="point.problem_id">
							— {{ pointTitle(point) }}
						</div>
					</v-alert>
				</div>
			</template>
			<template #footer>
				<div class="pa-4 d-flex justify-end">
					<v-btn
						color="#2d2d2d"
						class="mr-2"
						dark
						:disabled="deleting"
						@click="deleteDialog = false"
						>Отменить</v-btn
					>
					<v-btn
						color="#7C919E"
						dark
						:loading="deleting"
						data-test="downtime-delete-confirm"
						@click="confirmDelete"
						>Удалить</v-btn
					>
				</div>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
/**
 * Справочник простоев ("корневые простои"): название, классификация, звук и вызов дежурного
 * задаются здесь один раз, а в контрольные точки простой выбирается из справочника
 * (ControlPoints.vue -> DialogAddIdlePoint). Изменение записи сразу действует во всех точках,
 * удаление убирает простой из всех точек. Править может только администратор.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import DowntimeDialog from "@/components/downtime-administration/DowntimeDialog.vue"
import AddButton from "@/components/general-ui/AddButton.vue"
import PageHeader from "@/components/general-ui/PageHeader.vue"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"
import {
	createDowntime,
	deleteDowntime,
	fetchDowntimes,
	fetchDutyList,
	updateDowntime,
} from "@/api/downtime-directory/downtimeDirectoryService"
import { mapGetters } from "vuex"

const EDIT_ALLOWED_ROLE = "администратор"

export default {
	name: "DowntimeAdministration",
	components: { BaseDialog, DowntimeDialog, AddButton, PageHeader },
	data() {
		return {
			downtimes: [],
			duties: [],
			dutiesError: false,
			loading: false,
			search: "",

			dialog: false,
			editedDowntime: null,
			saving: false,

			deleteDialog: false,
			deletedDowntime: null,
			deleting: false,
		}
	},
	computed: {
		...mapGetters("auth", ["role"]),
		canEdit() {
			return this.role === EDIT_ALLOWED_ROLE
		},
		headers() {
			return [
				{ text: "Название", value: "title" },
				{ text: "Классификация", value: "classification_downtime" },
				{ text: "Звук через, мин", value: "sound_delay_minutes" },
				{ text: "Звук", value: "melody" },
				{ text: "Заказ наряд", value: "call_duty" },
				{ text: "Код", value: "code" },
				{ text: "Точки", value: "points", sortable: false },
				{ text: "Действия", value: "actions", align: "end", sortable: false },
			]
		},
		filteredDowntimes() {
			const term = String(this.search || "").trim().toLowerCase()
			if (!term) return this.downtimes
			return this.downtimes.filter((downtime) =>
				[downtime.title, downtime.code].some((value) =>
					String(value || "").toLowerCase().includes(term)
				)
			)
		},
	},
	mounted() {
		this.loadDowntimes()
		this.loadDuties()
	},
	methods: {
		async loadDowntimes() {
			this.loading = true
			try {
				this.downtimes = await fetchDowntimes()
			} catch (error) {
				this.$toast.error("Ошибка загрузки справочника простоев")
			} finally {
				this.loading = false
			}
		},
		// Сервис телефонии доступен не на всех площадках - справочник работает и без него.
		async loadDuties() {
			try {
				this.duties = await fetchDutyList()
				this.dutiesError = false
			} catch (error) {
				this.duties = []
				this.dutiesError = true
			}
		},
		classificationTitle(value) {
			return DOWNTIME_TYPES.find((type) => type.value === value)?.title || value
		},
		// Имя дежурного, если оно известно. Список дежурных приходит из сервиса телефонии и
		// может быть недоступен - тогда просто "Да" (технический id пользователю не показываем).
		dutyTitle(item) {
			if (item.id_duty_sip_external == null) return "Да, дежурный не выбран"
			const duty = this.duties.find(
				(entry) => Number(entry.id) === Number(item.id_duty_sip_external)
			)
			return duty?.comment ? `Да, ${duty.comment}` : "Да"
		},
		pointTitle(point) {
			const area = point.area_title || `точка ${point.point_id}`
			return point.layout_title ? `${point.layout_title} / ${area}` : area
		},
		openCreate() {
			this.editedDowntime = null
			this.dialog = true
		},
		openEdit(item) {
			this.editedDowntime = item
			this.dialog = true
		},
		async saveDowntime(payload) {
			this.saving = true
			try {
				if (payload.id) {
					await updateDowntime(payload)
					this.$toast.success("Простой сохранён")
				} else {
					await createDowntime(payload)
					this.$toast.success("Простой добавлен в справочник")
				}
				this.dialog = false
				await this.loadDowntimes()
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка сохранения простоя"
				)
			} finally {
				this.saving = false
			}
		},
		openDelete(item) {
			this.deletedDowntime = item
			this.deleteDialog = true
		},
		async confirmDelete() {
			if (!this.deletedDowntime) return
			this.deleting = true
			try {
				await deleteDowntime(this.deletedDowntime.id)
				this.$toast.success("Простой удалён")
				this.deleteDialog = false
				await this.loadDowntimes()
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка удаления простоя"
				)
			} finally {
				this.deleting = false
			}
		},
	},
}
</script>
