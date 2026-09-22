<template>
	<v-dialog width="760" v-model="isLocalDialogVisible" scrollable>
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-left white--text"
			>
				Добавление простоя в контрольную точку
			</v-card-title>
			<v-card-text class="pt-6 idle-point-form">
				<span class="text-caption font-weight-bold"
					>Выберите простой из справочника:</span
				>
				<v-autocomplete
					v-model="localDowntimeId"
					:items="downtimeItems"
					item-text="title"
					item-value="id"
					item-disabled="disabled"
					:filter="filterDowntime"
					:loading="downtimesLoading"
					background-color="grey lighten-5"
					outlined
					dense
					clearable
					hide-details="auto"
					no-data-text="В справочнике нет простоев"
					class="mb-2"
				>
					<template #item="{ item }">
						<v-list-item-content>
							<v-list-item-title
								><span v-if="item.code" class="grey--text">{{ item.code }} · </span
								>{{ item.title }}</v-list-item-title
							>
							<v-list-item-subtitle v-if="item.disabled">
								уже добавлен в эту точку
							</v-list-item-subtitle>
						</v-list-item-content>
					</template>
				</v-autocomplete>
				<div class="text-caption mb-4">
					Нет нужного простоя?
					<router-link to="/DowntimeAdministration/"
						>Добавьте его в справочник простоев</router-link
					>
					(Настройки → Администрирование простоев).
				</div>

				<v-card v-if="selectedDowntime" outlined class="pa-3 mb-4">
					<div class="text-caption grey--text mb-1">
						Настройки простоя (меняются в справочнике):
					</div>
					<div v-if="selectedDowntime.code">
						Код:
						<strong>{{ selectedDowntime.code }}</strong>
					</div>
					<div>
						Классификация:
						<strong>{{ classificationTitle }}</strong>
					</div>
					<div>
						Звук:
						<strong>{{ selectedDowntime.melody || "без звука" }}</strong
						><span v-if="selectedDowntime.melody"
							>, через {{ selectedDowntime.sound_delay_minutes }} мин</span
						>
					</div>
					<div>
						Заказ наряд:
						<strong>{{ selectedDowntime.call_duty ? "да" : "нет" }}</strong>
					</div>
				</v-card>

				<span class="text-caption font-weight-bold"
					>Ответственные (необязательно):</span
				>
				<v-autocomplete
					v-model="localSelectedUsers"
					:items="users"
					item-text="fullname"
					item-value="id"
					dense
					chips
					small-chips
					label="Ответственный"
					multiple
					solo
					hide-details="auto"
					class="mb-1"
				>
					<template v-slot:selection="{ item, index }">
						<v-chip>
							{{ item.fullname }}
							<v-icon small @click="removeUser(index)">mdi-close</v-icon>
						</v-chip>
					</template>
				</v-autocomplete>
				<div class="text-caption grey--text mb-4">
					Получают уведомления о простое в Telegram. Можно добавить позже на
					вкладке «Ответственный».
				</div>
			</v-card-text>

			<v-divider />

			<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeDialogSimple()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					:disabled="isButtonDisabled"
					@click="newIdlePoint()"
				>
					добавить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
/**
 * Добавление простоя в контрольную точку. Простой выбирается из справочника
 * ("Настройки -> Администрирование простоев") - название, классификация, звук и вызов
 * дежурного задаются там. Здесь - только выбор простоя и, по желанию, ответственных
 * (получатели уведомлений в Telegram).
 */
import {
	accentBackground,
	buttonCanselBackground,
	cardBackground,
} from "@/constans/colors.js"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"

export default {
	name: "DialogAddIdlePoint",
	props: {
		dialogAddIdlePoint: {
			type: Boolean,
			required: true,
		},
		// справочник простоев (fetchDowntimes)
		downtimes: {
			type: Array,
			default: () => [],
		},
		downtimesLoading: {
			type: Boolean,
			default: false,
		},
		// id_downtime простоев, уже добавленных в эту точку
		usedDowntimeIds: {
			type: Array,
			default: () => [],
		},
		users: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogAddIdlePoint,
			localDowntimeId: null,
			localSelectedUsers: [],
			accentBackground,
			cardBackground,
			buttonCanselBackground,
		}
	},
	watch: {
		dialogAddIdlePoint(newVal) {
			this.isLocalDialogVisible = newVal
			if (newVal) {
				this.resetForm()
			}
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:dialogAddIdlePoint", newVal)
		},
	},
	computed: {
		downtimeItems() {
			const used = new Set(this.usedDowntimeIds.map(Number))
			return this.downtimes.map((downtime) => ({
				...downtime,
				disabled: used.has(Number(downtime.id)),
			}))
		},
		selectedDowntime() {
			return (
				this.downtimes.find(
					(downtime) => Number(downtime.id) === Number(this.localDowntimeId)
				) || null
			)
		},
		classificationTitle() {
			const value = this.selectedDowntime?.classification_downtime
			return DOWNTIME_TYPES.find((type) => type.value === value)?.title || value
		},
		// ответственные необязательны: они нужны только для уведомлений в Telegram
		isButtonDisabled() {
			return !this.selectedDowntime
		},
	},
	methods: {
		// поиск и по названию, и по коду простоя
		filterDowntime(item, queryText) {
			const term = String(queryText || "").trim().toLowerCase()
			return [item.title, item.code].some((value) =>
				String(value || "").toLowerCase().includes(term)
			)
		},
		resetForm() {
			this.localDowntimeId = null
			this.localSelectedUsers = []
		},
		newIdlePoint() {
			if (this.isButtonDisabled) return
			this.$emit("newIdlePoint", {
				id_downtime: this.selectedDowntime.id,
				users: this.localSelectedUsers.slice(),
			})
			this.isLocalDialogVisible = false
			this.resetForm()
		},
		closeDialogSimple() {
			this.isLocalDialogVisible = false
			this.resetForm()
		},
		removeUser(index) {
			this.localSelectedUsers.splice(index, 1)
		},
	},
}
</script>

<style scoped>
.idle-point-form {
	max-height: 70vh;
}
</style>
