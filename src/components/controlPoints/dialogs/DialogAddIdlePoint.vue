<template>
	<v-dialog width="760" v-model="isLocalDialogVisible" scrollable>
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-left white--text"
			>
				Добавление нового типа простоя
			</v-card-title>
			<v-card-text class="pt-6 idle-point-form">
				<span class="text-caption font-weight-bold"
					>Введите причину простоя:</span
				>
				<v-text-field
					v-model="localReasonDowntimeTitle"
					background-color="grey lighten-5"
					outlined
					dense
					hide-details="auto"
					class="mb-4"
				/>

				<span class="text-caption font-weight-bold"
					>Выберите ответственных:</span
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
					class="mb-4"
				>
					<template v-slot:selection="{ item, index }">
						<v-chip>
							{{ item.fullname }}
							<v-icon small @click="removeUser(index)">mdi-close</v-icon>
						</v-chip>
					</template>
				</v-autocomplete>

				<v-row dense>
					<v-col cols="12" sm="6">
						<span class="text-caption font-weight-bold"
							>Классификация простоя:</span
						>
						<v-autocomplete
							v-model="localTypeDowntime"
							:items="typesDownTime"
							item-text="title"
							item-value="value"
							dense
							outlined
							hide-details="auto"
							clearable
						/>
					</v-col>
					<v-col cols="12" sm="6">
						<span class="text-caption font-weight-bold"
							>Интервал проигрывания звука, сек:</span
						>
						<v-text-field
							v-model="localIntervalTime"
							type="number"
							min="0"
							outlined
							dense
							hide-details="auto"
						/>
					</v-col>
				</v-row>

				<v-checkbox
					v-model="localCallDuty"
					label="Вызов дежурного"
					color="#2d2d2d"
					hide-details
					class="mt-1"
				/>
				<v-autocomplete
					v-if="localCallDuty"
					v-model="localDutyId"
					:items="skipExternal"
					item-text="comment"
					item-value="id"
					label="Дежурный"
					dense
					outlined
					hide-details="auto"
					class="mb-4"
				/>

				<span class="text-caption font-weight-bold">Настройки типа:</span>
				<div class="d-flex align-center mb-2" style="gap: 8px">
					<v-text-field
						v-model="newOptionTitle"
						outlined
						dense
						hide-details
						placeholder="Название настройки"
						@keyup.enter="addOption"
					/>
					<v-btn small color="#2d2d2d" dark @click="addOption">
						Добавить
					</v-btn>
				</div>
				<div class="d-flex flex-wrap mb-4" style="gap: 6px">
					<v-chip
						v-for="(option, index) in localOptions"
						:key="`${option}-${index}`"
						small
						close
						@click:close="removeOption(index)"
					>
						{{ option }}
					</v-chip>
					<span
						v-if="!localOptions.length"
						class="text-caption grey--text"
					>
						Список настроек пуст
					</span>
				</div>

				<span class="text-caption font-weight-bold">Аудиофайл:</span>
				<v-radio-group v-model="localAudioName" hide-details class="mt-1">
					<v-radio
						v-for="audio in audios"
						:key="audio.name"
						:value="audio.name"
						color="#2d2d2d"
					>
						<template #label>
							<div class="d-flex align-center" style="gap: 8px">
								<span>{{ audio.name }}</span>
								<v-btn icon x-small @click.stop="playAudio(audio.src)">
									<v-icon small>mdi-play</v-icon>
								</v-btn>
							</div>
						</template>
					</v-radio>
				</v-radio-group>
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
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import {
	accentBackground,
	buttonCanselBackground,
	cardBackground,
} from "@/constans/colors.js"

export default {
	name: "DialogAddIdlePoint",
	props: {
		dialogAddIdlePoint: {
			type: Boolean,
			required: true,
		},
		reason_downtime_title: {
			type: String,
			required: true,
		},
		users: {
			type: Array,
			default: () => [],
		},
		selectedUsers: {
			type: Array,
			default: () => [],
		},
		intervalTime: Number,
		typesDownTime: {
			type: Array,
			default: () => [],
		},
		skipExternal: {
			type: Array,
			default: () => [],
		},
		audios: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogAddIdlePoint,
			localReasonDowntimeTitle: this.reason_downtime_title,
			localSelectedUsers: [...this.selectedUsers],
			localIntervalTime: this.intervalTime,
			localTypeDowntime: "",
			localCallDuty: false,
			localDutyId: null,
			localOptions: [],
			newOptionTitle: "",
			localAudioName: "",
			currentAudio: null,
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
			if (!newVal) {
				this.stopAudio()
			}
		},
		reason_downtime_title(newVal) {
			this.localReasonDowntimeTitle = newVal
		},
		selectedUsers(newVal) {
			this.localSelectedUsers = [...newVal]
		},
	},
	beforeDestroy() {
		this.stopAudio()
	},
	computed: {
		isButtonDisabled() {
			return (
				!String(this.localReasonDowntimeTitle || "").trim() ||
				!this.localSelectedUsers.length
			)
		},
	},
	methods: {
		resetForm() {
			this.localReasonDowntimeTitle = this.reason_downtime_title || ""
			this.localSelectedUsers = [...(this.selectedUsers || [])]
			this.localIntervalTime = this.intervalTime
			this.localTypeDowntime = ""
			this.localCallDuty = false
			this.localDutyId = null
			this.localOptions = []
			this.newOptionTitle = ""
			this.localAudioName = ""
			this.stopAudio()
		},
		newIdlePoint() {
			this.$emit(
				"newIdlePoint",
				this.localReasonDowntimeTitle,
				this.localSelectedUsers,
				this.localIntervalTime,
				{
					classification: this.localTypeDowntime || "",
					callDuty: this.localCallDuty,
					dutyId: this.localDutyId,
					options: this.localOptions.slice(),
					audioName: this.localAudioName || "",
				}
			)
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
		addOption() {
			const title = String(this.newOptionTitle || "").trim()
			if (!title || this.localOptions.includes(title)) {
				return
			}
			this.localOptions.push(title)
			this.newOptionTitle = ""
		},
		removeOption(index) {
			this.localOptions.splice(index, 1)
		},
		playAudio(src) {
			this.stopAudio()
			this.currentAudio = new Audio(src)
			this.currentAudio.play()
		},
		stopAudio() {
			if (this.currentAudio) {
				this.currentAudio.pause()
				this.currentAudio = null
			}
		},
	},
}
</script>

<style scoped>
.idle-point-form {
	max-height: 70vh;
}
</style>
