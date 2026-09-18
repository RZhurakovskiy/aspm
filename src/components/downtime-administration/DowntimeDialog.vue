<template>
	<BaseDialog :value="value" :width="640" @input="onDialogInput">
		<template #header>
			<div>{{ isEdit ? "Редактирование простоя" : "Добавление простоя" }}</div>
		</template>

		<template #default>
			<v-form ref="form" class="text-left" @submit.prevent>
				<span class="text-caption font-weight-bold">Название простоя:</span>
				<v-text-field
					v-model="form.title"
					outlined
					dense
					hide-details="auto"
					class="mb-4"
					data-test="downtime-title"
				/>

				<span class="text-caption font-weight-bold">Код простоя:</span>
				<v-text-field
					v-model="form.code"
					outlined
					dense
					maxlength="50"
					hide-details="auto"
					class="mb-4"
					data-test="downtime-code"
				/>

				<v-row dense>
					<v-col cols="12" sm="7">
						<span class="text-caption font-weight-bold"
							>Классификация простоя:</span
						>
						<v-autocomplete
							v-model="form.classification_downtime"
							:items="typesDownTime"
							item-text="title"
							item-value="value"
							dense
							outlined
							hide-details="auto"
						/>
					</v-col>
					<v-col cols="12" sm="5">
						<span class="text-caption font-weight-bold"
							>Звук через, мин:</span
						>
						<v-text-field
							v-model="form.sound_delay_minutes"
							type="number"
							min="0"
							outlined
							dense
							hide-details="auto"
							data-test="downtime-sound-delay"
						/>
					</v-col>
				</v-row>

				<v-checkbox
					v-model="form.call_duty"
					label="Заказ наряд"
					color="#2d2d2d"
					hide-details
					class="mt-3"
				/>
				<template v-if="form.call_duty">
					<v-autocomplete
						v-model="form.id_duty_sip_external"
						:items="duties"
						item-text="comment"
						item-value="id"
						label="Дежурный"
						dense
						outlined
						clearable
						hide-details="auto"
						class="mt-2"
					/>
					<div v-if="dutiesError" class="text-caption error--text mt-1">
						Не удалось получить список дежурных - сервис телефонии недоступен
					</div>
				</template>

				<div class="text-caption font-weight-bold mt-4">Звук простоя:</div>
				<v-radio-group v-model="form.melody" hide-details class="mt-1">
					<v-radio value="" label="Без звука" color="#2d2d2d" />
					<v-radio
						v-for="sound in sounds"
						:key="sound.name"
						:value="sound.name"
						color="#2d2d2d"
					>
						<template #label>
							<div class="d-flex align-center" style="gap: 8px">
								<span>{{ sound.name }}</span>
								<v-btn icon x-small @click.stop="playSound(sound.src)">
									<v-icon small>mdi-play</v-icon>
								</v-btn>
							</div>
						</template>
					</v-radio>
				</v-radio-group>

				<v-alert
					v-if="isEdit && pointsCount > 0"
					dense
					text
					type="info"
					class="mt-4 mb-0"
				>
					Простой добавлен в контрольные точки ({{ pointsCount }}) - изменения
					сразу подействуют во всех.
				</v-alert>
			</v-form>
		</template>

		<template #footer>
			<div class="d-flex justify-end pa-4">
				<v-btn
					class="white--text"
					style="background-color: #939393"
					:disabled="saving"
					@click="close"
					>Отмена</v-btn
				>
				<v-btn
					class="ml-2 white--text"
					style="background-color: #7c919e"
					:disabled="isInvalid"
					:loading="saving"
					data-test="downtime-save"
					@click="save"
				>
					{{ isEdit ? "Сохранить" : "Добавить" }}
				</v-btn>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * Форма корневого простоя (справочник простоев): код, название, классификация, звук и вызов
 * дежурного. Ответственные сюда не входят - они задаются в контрольной точке.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { DOWNTIME_TYPES } from "@/constants/downTimeTypes"
import { DOWNTIME_SOUNDS } from "@/constants/downtimeSounds"

const DEFAULT_SOUND_DELAY_MINUTES = 10

const emptyForm = () => ({
	code: "",
	title: "",
	classification_downtime: "Прочее",
	sound_delay_minutes: DEFAULT_SOUND_DELAY_MINUTES,
	melody: "",
	call_duty: false,
	id_duty_sip_external: null,
})

export default {
	name: "DowntimeDialog",
	components: { BaseDialog },
	props: {
		value: { type: Boolean, default: false },
		// редактируемая запись справочника, null - создание
		downtime: { type: Object, default: null },
		duties: { type: Array, default: () => [] },
		dutiesError: { type: Boolean, default: false },
		saving: { type: Boolean, default: false },
	},
	data() {
		return {
			form: emptyForm(),
			currentAudio: null,
			typesDownTime: DOWNTIME_TYPES,
			sounds: DOWNTIME_SOUNDS,
		}
	},
	computed: {
		isEdit() {
			return Boolean(this.downtime?.id)
		},
		pointsCount() {
			return this.downtime?.points?.length || 0
		},
		soundDelay() {
			return Number(this.form.sound_delay_minutes)
		},
		isInvalid() {
			return (
				!String(this.form.title || "").trim() ||
				String(this.form.sound_delay_minutes ?? "").trim() === "" ||
				!Number.isInteger(this.soundDelay) ||
				this.soundDelay < 0
			)
		},
	},
	watch: {
		value: {
			immediate: true,
			handler(isOpen) {
				if (isOpen) {
					this.fillForm()
				} else {
					this.stopSound()
				}
			},
		},
	},
	beforeDestroy() {
		this.stopSound()
	},
	methods: {
		fillForm() {
			const source = this.downtime
			this.form = source
				? {
						code: source.code || "",
						title: source.title || "",
						classification_downtime: source.classification_downtime || "Прочее",
						sound_delay_minutes:
							source.sound_delay_minutes ?? DEFAULT_SOUND_DELAY_MINUTES,
						melody: source.melody || "",
						call_duty: source.call_duty === true,
						id_duty_sip_external: source.id_duty_sip_external ?? null,
				  }
				: emptyForm()
		},
		save() {
			if (this.isInvalid) return
			const payload = {
				code: String(this.form.code || "").trim(),
				title: String(this.form.title).trim(),
				classification_downtime: this.form.classification_downtime || "Прочее",
				sound_delay_minutes: this.soundDelay,
				melody: this.form.melody || "",
				call_duty: this.form.call_duty === true,
				id_duty_sip_external: this.form.call_duty
					? this.form.id_duty_sip_external ?? null
					: null,
			}
			if (this.isEdit) payload.id = this.downtime.id
			this.$emit("save", payload)
		},
		close() {
			this.$emit("input", false)
		},
		onDialogInput(isOpen) {
			if (!isOpen && this.saving) return
			this.$emit("input", isOpen)
		},
		playSound(src) {
			this.stopSound()
			this.currentAudio = new Audio(src)
			this.currentAudio.play()
		},
		stopSound() {
			if (this.currentAudio) {
				this.currentAudio.pause()
				this.currentAudio = null
			}
		},
	},
}
</script>
