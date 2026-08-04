<template>
	<div>
		<div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap">
			<v-btn
				text
				@click="isShowDialogAddModel()"
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
			>
				Добавить модель
			</v-btn>
			<v-btn
				text
				v-if="canEditShiftData && getModelInfoLabelObject.status"
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="closedShift()"
				>закрыть смену</v-btn
			>
			<v-btn
				v-if="canEditShiftData"
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="sendReport()"
				>Отправить отчет</v-btn
			>
			<v-btn
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="openDialogTableSap"
				v-if="canEditShiftData && isLocation"
				>Данные для внесения в SAP</v-btn
			>
			<v-btn
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				@click="isOpenDialogSettings"
				v-if="canEditShiftData && getFlagManyArticleDowntime"
				>Настройки</v-btn
			>
			<v-btn
				text
				style="background-color: #d1d1d1"
				class="text-caption font-weight-bold"
				v-if="canAccessCircleChange"
				@click="openModalChangeCircle()"
			>
				Смена круга
			</v-btn>
			<div
				class="d-flex align-center flex-wrap"
				style="gap: 4px"
			>
				<div
					text
					style="font-size: 12px; padding: 9px; border-radius: 5px"
					v-if="displayUnallocatedMinutes != 0"
					:class="[
						'font-weight-bold white--text',
						{
							red: unallocatedIsAlarm,
							green: unallocatedIsOkGreen,
						},
					]"
					dark
				>
					{{ textLabel }}
				</div>

				<div
					text
					color="green"
					class="white--text"
					v-if="
						displayUnallocatedMinutes == 0 &&
						getModelInfoLabelObject.status
					"
				>
					Нераспределенное время отсутствует
				</div>
				<v-btn
					v-if="canAccessTimeDistribution"
					x-small
					text
					class="px-1"
					aria-label="Распределение времени"
					@click="$emit('openTimeDistribution')"
				>
					<v-icon small>mdi-pencil</v-icon>
				</v-btn>
			</div>
		</div>
	</div>
</template>

<script>
import { canBrl6OperatorExtendedShiftAccess } from '@/general-functions/brl6OperatorAccess'
import { BASE_LOCATION } from '@/config/appEnv'

export default {
	/**
	 * Если задан (например в ShiftInterfaceCopy) — плашка «нерспределённое время» =
	 * время смены минус итог «Время итого, мин» по «Итого: Серия»; иначе — `another2` из API.
	 */
	props: {
		unallocatedMinutesOverride: {
			type: Number,
			default: undefined,
		},
		/**
		 * Если true — «Закрыть смену» только при модуле «нерспределённое/переизбыток» меньше 1 мин.
		 * Используется в ShiftInterfaceCopy (согласовано с master_workplace/statusSwitchShift).
		 */
		enforceCloseWithinOneMinuteBalance: {
			type: Boolean,
			default: false,
		},
		/** Итого «Время итого, мин» по Серия (ShiftInterfaceCopy) — для согласования с backend при snapshot */
		seriyaFinalTimeTotalForClose: {
			type: Number,
			default: undefined,
		},

	// opeartor branch
		storeNamespace: {
			type: String,
			default: "getModelToShift",
		},
	},
	
	computed: {
		getModelInfoLabelObject() {
			return (
				this.$store.getters[`${this.storeNamespace}/getModelInfoLabelObject`] || {}
			)
		},
		getLoadingData() {
			return this.$store.getters[`${this.storeNamespace}/getLoadingData`] || false
		},
		getFlagManyArticleDowntime() {
			return (
				this.$store.getters[`${this.storeNamespace}/getFlagManyArticleDowntime`] ||
				false
			)
		},
		role() {
			return this.$store.state.auth?.role || ""
		},
		canEditShiftData() {
			return this.role !== "сотрудник"
		},
		brl6OperatorExtendedAccess() {
			return canBrl6OperatorExtendedShiftAccess({
				role: this.role,
				areaTitle: this.getModelInfoLabelObject?.area_title,
				flag18Way: this.getFlagManyArticleDowntime,
			})
		},
		canAccessCircleChange() {
			return (
				(this.canEditShiftData || this.brl6OperatorExtendedAccess) &&
				this.getFlagManyArticleDowntime
			)
		},
		canAccessTimeDistribution() {
			return (
				(this.canEditShiftData || this.brl6OperatorExtendedAccess) &&
				this.showTimeDistributionEdit
			)
		},
		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
		/** Минуты нерспределённого/переизбыточного времени: переопределение или поле `another2` */
		displayUnallocatedMinutes() {
			if (
				this.unallocatedMinutesOverride !== undefined &&
				this.unallocatedMinutesOverride !== null
			) {
				return Number(this.unallocatedMinutesOverride)
			}
			const a = this.getModelInfoLabelObject?.another2
			const n = Number(a)
			return Number.isFinite(n) ? n : 0
		},
		textLabel() {
			const v = this.displayUnallocatedMinutes
			return v > 0
				? "У ВАС ЕСТЬ НЕРАСПРЕДЕЛЕННОЕ ВРЕМЯ: " + v + " мин."
				: v < 0
				? "У ВАС ЕСТЬ ПЕРЕИЗБЫТОК ВРЕМЕНИ: " + Math.abs(v) + " мин."
				: ""
		},
		/** Кнопка «Распределение времени» — только многопоточный режим, как и плашка */
		showTimeDistributionEdit() {
			return this.getFlagManyArticleDowntime
		},
		/** < 1 мин — зелёный (незначимый остаток/переизбыток); иначе красный */
		unallocatedIsOkGreen() {
			const v = this.displayUnallocatedMinutes
			if (!Number.isFinite(v) || v === 0) {
				return false
			}
			return Math.abs(v) < 1
		},
		unallocatedIsAlarm() {
			const v = this.displayUnallocatedMinutes
			if (!Number.isFinite(v) || v === 0) {
				return false
			}
			return Math.abs(v) >= 1
		},
	},
	methods: {
		isShowDialogAddModel() {
			this.$emit("isShowDialogAddModel")
		},
		isOpenDialogSettings() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("isOpenDialogSettings")
		},
		openDialogTableSap() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("openDialogTableSap")
		},
		openModalChangeCircle() {
			if (!this.canAccessCircleChange) {
				return
			}

			this.$emit("openModalChangeCircle")
		},
		sendReport() {
			if (!this.canEditShiftData) {
				return
			}

			this.$emit("sendReport")
		},

		async closedShift() {
			if (!this.canEditShiftData) {
				return
			}

			if (this.enforceCloseWithinOneMinuteBalance) {
				const v = this.displayUnallocatedMinutes
				if (
					!Number.isFinite(v) ||
					Math.abs(Number(v)) >= 1
				) {
					this.$toast.error(
						"Закрыть смену можно только если нераспределённое время и переизбыток времени меньше 1 минуты. Скорректируйте распределение времени."
					)
					return
				}
			}
			try {
				const payload = {
					id: this.$route.params.id,
				}
				if (
					this.seriyaFinalTimeTotalForClose != null &&
					Number.isFinite(Number(this.seriyaFinalTimeTotalForClose))
				) {
					payload.seriyaFinalTimeTotal = Number(
						this.seriyaFinalTimeTotalForClose
					)
				}
				await this.$store.dispatch("closeShift/closedShift", payload)
				const prodId = localStorage.getItem("productionId")
				this.$router.push(
					"/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/" + prodId
				)
			} catch (error) {
				this.$toast.error(error.response.data.message)
			}
		},
	},
}
</script>
