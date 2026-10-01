<template>
	<v-dialog
		v-model="dialogVisible"
		width="90%"
		content-class="production-output-dialog"
		scrollable
	>
		<v-card class="production-output-card">
			<div class="production-output-header">
				<div class="production-output-header__title">НАРАБОТКА</div>
				<v-btn icon class="production-output-header__close" @click="closeDialog">
					<v-icon>mdi-close</v-icon>
				</v-btn>
			</div>

			<v-card-text class="production-output-body pa-0">
				<div class="production-output-table">
					<div class="production-output-table__head">
						<div class="production-output-col production-output-col--model">
							Название модели
						</div>
						<!-- <div class="production-output-col production-output-col--metric">
							План, шт.
						</div> -->
						<div class="production-output-col production-output-col--metric">
							Произведено/Годное, шт.
						</div>
						<div class="production-output-col production-output-col--metric">
							Брак/Доработка, шт.
						</div>
						<div class="production-output-col production-output-col--actions">
							Действия
						</div>
						<div class="production-output-col production-output-col--status">
							Статус
						</div>
					</div>

					<div
						v-for="model in models"
						:key="model.id"
						class="production-output-table__row"
						:class="rowClass(model)"
					>
						<div class="production-output-col production-output-col--model">
							<div class="production-output-model-line">
								<span class="production-output-model-label">Модель:</span>
								{{ model.name }}
							</div>
							<div class="production-output-model-line">
								<span class="production-output-model-label">Партномер:</span>
								{{ model.partNumber }}
							</div>
						</div>

						<!-- <div class="production-output-col production-output-col--metric">
							{{ model.plan }}
						</div> -->

						<div class="production-output-col production-output-col--metric">
							<div
								v-if="!isQuantityEditing(model)"
								class="production-output-readonly"
								:class="{
									'production-output-readonly--empty': isQuantityEmpty(model),
									'production-output-readonly--invalid':
										hasRowValidationError(model),
								}"
							>
								{{ formatProducedGood(model) }}
							</div>
							<div v-else class="production-output-qty-group">
								<div class="production-output-qty-field">
									<v-text-field
										:value="model.quantities.produced"
										type="number"
										min="0"
										dense
										outlined
										hide-details
										placeholder="—"
										class="production-output-qty-input"
										:class="{
											'production-output-qty-input--error': hasFieldError(
												model.id,
												'produced'
											),
										}"
										@input="setProduced(model, $event)"
									/>
									<span class="production-output-qty-label">произведено</span>
								</div>
								<span class="production-output-qty-sep">/</span>
								<div class="production-output-qty-field">
									<div class="production-output-qty-computed">
										{{ computedGood(model) }}
									</div>
									<span class="production-output-qty-label">годное</span>
								</div>
							</div>
						</div>

						<div class="production-output-col production-output-col--metric">
							<div class="production-output-readonly">
								{{
									formatPair(model.quantities.scrap, model.quantities.rework)
								}}
							</div>
						</div>

						<div class="production-output-col production-output-col--actions">
							<div class="production-output-actions">
								<v-tooltip
									v-if="model.status !== 'completed'"
									bottom
									max-width="220"
								>
									<template #activator="{ on, attrs }">
										<button
											type="button"
											class="production-output-action-btn"
											:class="quantityButtonClass(model)"
											:disabled="isSubmitting"
											v-bind="attrs"
											v-on="on"
											@click="onQuantityButtonClick(model)"
										>
											{{ quantityButtonLabel(model) }}
										</button>
									</template>
									<span>{{ quantityButtonTooltip(model) }}</span>
								</v-tooltip>

								<button
									v-else
									type="button"
									class="production-output-action-btn production-output-action-btn--disabled"
									disabled
								>
									Ввести
								</button>

								<button
									v-if="isQuantityEditing(model)"
									type="button"
									class="production-output-action-btn production-output-action-btn--text"
									@click="onCancelEdit(model)"
								>
									Отмена
								</button>

								<button
									v-if="model.status === 'completed'"
									type="button"
									class="production-output-action-btn production-output-action-btn--disabled"
									disabled
								>
									Возобновить
								</button>

								<button
									v-else-if="model.status === 'planned'"
									type="button"
									class="production-output-action-btn production-output-action-btn--green"
									:disabled="isSubmitting"
									@click="onStartModel(model)"
								>
									Начать
								</button>

								<button
									v-else-if="model.status === 'paused'"
									type="button"
									class="production-output-action-btn production-output-action-btn--outline"
									:disabled="isSubmitting"
									@click="onResumeModel(model)"
								>
									Возобновить
								</button>

								<button
									v-else-if="model.status === 'active'"
									type="button"
									class="production-output-action-btn production-output-action-btn--green"
									:disabled="isSubmitting"
									@click="onFinishModel(model)"
								>
									Завершить
								</button>
							</div>
						</div>

						<div class="production-output-col production-output-col--status">
							<span
								class="production-output-status"
								:class="statusClass(model.status)"
							>
								{{ statusLabel(model.status) }}
							</span>
						</div>
					</div>
				</div>
			</v-card-text>

			<transition name="production-output-hint-fade">
				<div
					v-if="hasValidationErrors"
					class="production-output-alert"
					role="alert"
				>
					{{ validationAlertMessage }}
				</div>
			</transition>

			<v-card-actions class="production-output-footer">
				<button
					type="button"
					class="production-output-footer-btn"
					:disabled="isSubmitting"
					@click="onFinishAllAndCloseShift"
				>
					ЗАВЕРШИТЬ ВСЕ И ЗАКРЫТЬ СМЕНУ
				</button>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { mapGetters } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"

const REQUIRED_QTY_FIELD = "produced"
const MGC_LOCATION = "Jss"
const BACKEND_STATUS_TO_DIALOG_STATUS = {
	closed: "completed",
	В_работе: "active",
	paused: "paused",
	Запланированно: "planned",
}

const INITIAL_MODELS = [
	{
		id: 1,
		name: "РК Lada Aura кожа (пенозалитное обрезанное)",
		partNumber: "600004660",
		plan: 100,
		status: "completed",
		quantities: { produced: 76, good: 60, scrap: 6, rework: 10 },
	},
	{
		id: 2,
		name: "Подсборка Lada Vesta Ph.2 R10 PU",
		partNumber: "31201151D1J",
		plan: 65,
		status: "paused",
		quantities: { produced: null, good: null, scrap: 5, rework: 3 },
	},
	{
		id: 3,
		name: "Подсборка Lada Vesta Ph.2 R13 PU",
		partNumber: "31201151X27",
		plan: 120,
		status: "active",
		quantities: { produced: null, good: null, scrap: 2, rework: 4 },
	},
]

function cloneModel(model) {
	return {
		...model,
		isEditing: false,
		quantities: { ...model.quantities },
	}
}

function toNumberOrNull(value) {
	if (value === null || value === undefined || value === "") {
		return null
	}
	const parsed = Number(value)
	return Number.isFinite(parsed) ? parsed : null
}

function toNumberOrZero(value) {
	const parsed = Number(value)
	return Number.isFinite(parsed) ? parsed : 0
}

export default {
	name: "DialogProductionOutput",
	props: {
		value: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			models: INITIAL_MODELS.map(cloneModel),
			fieldErrors: {},
			isSubmitting: false,
		}
	},
	computed: {
		...mapGetters("getModelWorkToFixWorkBatchStatus", [
			"getAllModelListData",
		]),
		useLiveMgcApi() {
			return BASE_LOCATION === MGC_LOCATION
		},
		hasValidationErrors() {
			return Object.keys(this.fieldErrors).length > 0
		},
		invalidModelsCount() {
			const modelIds = new Set()
			Object.keys(this.fieldErrors).forEach((key) => {
				modelIds.add(key.split(":")[0])
			})
			return modelIds.size
		},
		validationAlertMessage() {
			const count = this.invalidModelsCount
			if (count === 1) {
				return "Укажите произведённое количество у незаполненной модели"
			}
			return `Укажите произведённое количество у ${count} незаполненных моделей`
		},
		dialogVisible: {
			get() {
				return this.value
			},
			set(nextValue) {
				this.$emit("input", nextValue)
			},
		},
	},
	watch: {
		value(isOpen) {
			if (isOpen) {
				this.openDialog()
			}
		},
		getAllModelListData() {
			if (this.dialogVisible && this.useLiveMgcApi) {
				this.resetModels()
			}
		},
	},
	methods: {
		async openDialog() {
			if (this.useLiveMgcApi) {
				await this.refreshWorkBatchModels()
			}
			this.resetModels()
		},
		async refreshWorkBatchModels() {
			await this.$store.dispatch(
				"getModelWorkToFixWorkBatchStatus/fetchModelWorkToFixWorkBatchStatus",
				{
					areaId: this.$route.params.id,
				}
			)
		},
		resetModels() {
			const previousModels = this.models
			const sourceModels = this.useLiveMgcApi
				? this.getAllModelListData.map(this.mapWorkBatchModel)
				: INITIAL_MODELS
			this.models = sourceModels
				.map(cloneModel)
				.map((model) => this.mergeLocalEdits(model, previousModels))
			this.clearValidation()
		},
		// Обновление списка моделей (после действий по другим строкам, повторное
		// открытие диалога) не должно стирать ещё не отправленный на backend
		// ввод "произведено" — переносим его, если статус строки не изменился.
		mergeLocalEdits(model, previousModels) {
			const previous = previousModels.find((item) => item.id === model.id)
			if (!previous || model.status === "completed") {
				return model
			}
			return {
				...model,
				isEditing: previous.isEditing,
				draftQuantities: previous.draftQuantities
					? { ...previous.draftQuantities }
					: undefined,
				quantities: {
					...model.quantities,
					produced: previous.quantities.produced,
				},
			}
		},
		mapWorkBatchModel(item) {
			const dataModel = item?.data_model || {}
			const produced = toNumberOrNull(item?.data_in)
			const good = toNumberOrNull(item?.data_out)

			return {
				id: item.id,
				areaModelWorkId: item.id,
				modelWorkId: item.model_work_id,
				name: dataModel.model || "",
				partNumber: dataModel.article || "",
				plan: toNumberOrNull(dataModel.out_series) || 0,
				status:
					BACKEND_STATUS_TO_DIALOG_STATUS[item.status] || "planned",
				quantities: {
					produced,
					good,
					scrap: toNumberOrZero(item.scrap || item.scrap_count),
					rework: toNumberOrZero(item.rework || item.nrft || item.nrft_count),
				},
				source: item,
			}
		},
		clearValidation() {
			this.fieldErrors = {}
		},
		closeDialog() {
			this.dialogVisible = false
		},
		formatPair(left, right) {
			const formatValue = (value) =>
				this.isQuantityFilled(value) ? value : "—"
			return `${formatValue(left)}/${formatValue(right)}`
		},
		formatProducedGood(model) {
			return this.formatPair(
				model.quantities.produced,
				this.getGoodValue(model)
			)
		},
		getQuantityValue(value) {
			return this.isQuantityFilled(value) ? Number(value) : 0
		},
		getGoodValue(model) {
			if (this.isQuantityFilled(model.quantities.good)) {
				return Number(model.quantities.good)
			}
			return null
		},
		getModelQuantities(model) {
			return {
				produced: model.quantities.produced,
				good: this.computedGood(model),
				scrap: this.getQuantityValue(model.quantities.scrap),
				rework: this.getQuantityValue(model.quantities.rework),
			}
		},
		computedGood(model) {
			const produced = this.getQuantityValue(model.quantities.produced)
			const scrap = this.getQuantityValue(model.quantities.scrap)
			const rework = this.getQuantityValue(model.quantities.rework)
			return Math.max(0, produced - scrap - rework)
		},
		isQuantityFilled(value) {
			return value !== null && value !== "" && !Number.isNaN(Number(value))
		},
		normalizeQuantityInput(value) {
			if (value === "" || value === null || value === undefined) {
				return null
			}
			const parsed = Number(value)
			if (!Number.isFinite(parsed) || parsed < 0) {
				return null
			}
			return parsed
		},
		setProduced(model, value) {
			this.$set(
				model.quantities,
				"produced",
				this.normalizeQuantityInput(value)
			)
			this.clearFieldErrorsForModel(model)
		},
		fieldErrorKey(modelId, field) {
			return `${modelId}:${field}`
		},
		hasFieldError(modelId, field) {
			return Boolean(this.fieldErrors[this.fieldErrorKey(modelId, field)])
		},
		clearFieldError(modelId, field) {
			const key = this.fieldErrorKey(modelId, field)
			if (!this.fieldErrors[key]) {
				return
			}
			const nextErrors = { ...this.fieldErrors }
			delete nextErrors[key]
			this.fieldErrors = nextErrors
		},
		clearFieldErrorsForModel(model) {
			this.clearFieldError(model.id, REQUIRED_QTY_FIELD)
		},
		isProducedMissing(model) {
			return !this.isQuantityFilled(model.quantities.produced)
		},
		getMissingFields(model) {
			const missing = []
			if (this.isProducedMissing(model)) {
				missing.push(REQUIRED_QTY_FIELD)
			}
			return missing
		},
		applyValidationErrors(models) {
			const nextErrors = {}
			models.forEach((model) => {
				model.isEditing = true
				this.getMissingFields(model).forEach((field) => {
					nextErrors[this.fieldErrorKey(model.id, field)] = true
				})
			})
			this.fieldErrors = nextErrors
		},
		validateModels(models) {
			const invalidModels = models.filter(
				(model) => this.getMissingFields(model).length > 0
			)
			if (!invalidModels.length) {
				this.clearValidation()
				return true
			}
			this.applyValidationErrors(invalidModels)
			return false
		},
		hasRowValidationError(model) {
			return this.getMissingFields(model).some((field) =>
				this.hasFieldError(model.id, field)
			)
		},
		isQuantityEmpty(model) {
			return this.isProducedMissing(model)
		},
		rowClass(model) {
			return {
				"production-output-table__row--active": model.status === "active",
			}
		},
		isQuantityEditing(model) {
			return model.isEditing && model.status !== "completed"
		},
		quantityButtonLabel(model) {
			return model.isEditing ? "Сохранить" : "Ввести"
		},
		quantityButtonTooltip(model) {
			if (model.isEditing) {
				return "Сохранить произведённое количество"
			}
			return "Ввести произведённое количество, шт."
		},
		quantityButtonClass(model) {
			if (model.isEditing) {
				return "production-output-action-btn--save"
			}
			if (model.status === "active") {
				return "production-output-action-btn--green"
			}
			return "production-output-action-btn--gray"
		},
		statusClass(status) {
			return {
				"production-output-status--completed": status === "completed",
				"production-output-status--paused": status === "paused",
				"production-output-status--active": status === "active",
				"production-output-status--planned": status === "planned",
			}
		},
		statusLabel(status) {
			if (status === "completed") {
				return "Завершена"
			}
			if (status === "paused") {
				return "Пауза"
			}
			if (status === "planned") {
				return "Запланирована"
			}
			return "Активно"
		},
		getWorkBatchPayload(model) {
			return {
				area_id: this.$route.params.id,
				area_model_work_id: model.areaModelWorkId || model.id,
			}
		},
		async runLiveAction(actionName, payload, successMessage) {
			this.isSubmitting = true
			try {
				await this.$store.dispatch(
					`operatorWorkplaceActions/${actionName}`,
					payload
				)
				if (successMessage) {
					this.$toast.success(successMessage)
				}
				await this.refreshWorkBatchModels()
				this.resetModels()
				// родительский экран (панель оператора) обновляет свой статус наработки и шапку смены
				this.$emit("changed")
				return true
			} catch (error) {
				this.$toast.error(
					error?.response?.data?.message || "Ошибка обновления наработки"
				)
				return false
			} finally {
				this.isSubmitting = false
			}
		},
		setActiveModel(modelId) {
			this.models.forEach((item) => {
				if (item.id === modelId) {
					item.status = "active"
					return
				}
				if (item.status === "active") {
					item.status = "paused"
				}
			})
		},
		async onStartModel(model) {
			if (model.status !== "planned") {
				return
			}
			if (this.useLiveMgcApi) {
				await this.runLiveAction(
					"startWorkBatchModel",
					this.getWorkBatchPayload(model),
					"Наработка запущена"
				)
				return
			}
			this.setActiveModel(model.id)
		},
		onQuantityButtonClick(model) {
			if (model.status === "completed") {
				return
			}
			if (model.isEditing) {
				if (!this.validateModels([model])) {
					return
				}
				model.isEditing = false
				delete model.draftQuantities
				this.$emit("save-quantities", {
					...model,
					quantities: this.getModelQuantities(model),
				})
				return
			}
			this.models.forEach((item) => {
				if (item.isEditing && item.draftQuantities) {
					item.quantities = { ...item.draftQuantities }
					delete item.draftQuantities
				}
				item.isEditing = false
			})
			model.draftQuantities = { ...model.quantities }
			model.isEditing = true
			this.clearFieldErrorsForModel(model)
			this.$emit("edit-quantities", model)
		},
		onCancelEdit(model) {
			if (!model.isEditing) {
				return
			}
			if (model.draftQuantities) {
				model.quantities = { ...model.draftQuantities }
				delete model.draftQuantities
			}
			model.isEditing = false
			this.clearFieldErrorsForModel(model)
		},
		async onFinishModel(model) {
			if (model.status !== "active") {
				return
			}
			if (!this.validateModels([model])) {
				return
			}
			if (this.useLiveMgcApi) {
				const quantities = this.getModelQuantities(model)
				await this.runLiveAction(
					"finishWorkBatchModel",
					{
						...this.getWorkBatchPayload(model),
						produced: quantities.produced,
					},
					"Наработка завершена"
				)
				return
			}
			model.isEditing = false
			model.status = "completed"
			this.$emit("finish-model", {
				...model,
				quantities: this.getModelQuantities(model),
			})
		},
		async onResumeModel(model) {
			if (model.status !== "paused") {
				return
			}
			if (this.useLiveMgcApi) {
				await this.runLiveAction(
					"resumeWorkBatchModel",
					this.getWorkBatchPayload(model),
					"Наработка возобновлена"
				)
				return
			}
			this.setActiveModel(model.id)
			this.$emit("resume-model", model)
		},
		async onFinishAllAndCloseShift() {
			const modelsToValidate = this.models.filter(
				(model) => model.status === "active" || model.status === "paused"
			)
			if (!this.validateModels(modelsToValidate)) {
				return
			}
			if (this.useLiveMgcApi) {
				this.isSubmitting = true
				try {
					for (const model of modelsToValidate) {
						const quantities = this.getModelQuantities(model)
						await this.$store.dispatch(
							"operatorWorkplaceActions/finishWorkBatchModel",
							{
								...this.getWorkBatchPayload(model),
								produced: quantities.produced,
							}
						)
					}
					this.$toast.success("Наработки завершены")
					await this.refreshWorkBatchModels()
					this.resetModels()
					this.$emit("changed")
					this.closeDialog()
				} catch (error) {
					this.$toast.error(
						error?.response?.data?.message || "Ошибка завершения наработок"
					)
				} finally {
					this.isSubmitting = false
				}
				return
			}
			modelsToValidate.forEach((model) => {
				model.isEditing = false
			})
			this.models.forEach((model) => {
				if (model.status === "active" || model.status === "paused") {
					model.status = "completed"
				}
			})
			this.$emit(
				"finish-all-and-close-shift",
				this.models.map((model) => ({
					...model,
					quantities: this.getModelQuantities(model),
				}))
			)
			this.closeDialog()
		},
	},
}
</script>

<style scoped>
.production-output-card {
	border-radius: 8px;
	overflow: hidden;
}

.production-output-header {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 20px 48px 16px;
}

.production-output-header__title {
	font-size: 20px;
	font-weight: 700;
	color: #1e1e1e;
	letter-spacing: 0.2px;
	text-transform: uppercase;
}

.production-output-header__close {
	position: absolute;
	top: 10px;
	right: 10px;
}

.production-output-body {
	background: #fff;
}

.production-output-alert {
	width: 100%;
	padding: 11px 20px;
	border-radius: 0;
	background: rgba(183, 28, 28, 0.08);
	border-top: 1px solid rgba(183, 28, 28, 0.16);
	border-bottom: 1px solid rgba(183, 28, 28, 0.16);
	color: #9a3b3b;
	font-size: 13px;
	font-weight: 500;
	line-height: 1.35;
	text-align: center;
}

.production-output-readonly--empty {
	color: #bdbdbd;
}

.production-output-readonly--invalid {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 72px;
	padding: 6px 12px;
	border-radius: 0;
	border: 1px dashed rgba(183, 28, 28, 0.28);
	background: rgba(183, 28, 28, 0.05);
	color: #9a3b3b;
}

.production-output-hint-fade-enter-active,
.production-output-hint-fade-leave-active {
	transition: opacity 0.2s ease, transform 0.2s ease;
}

.production-output-hint-fade-enter,
.production-output-hint-fade-leave-to {
	opacity: 0;
	transform: translateY(-4px);
}

.production-output-table {
	width: 100%;
}

.production-output-table__head,
.production-output-table__row {
	display: grid;
	grid-template-columns: minmax(300px, 1.9fr) 1.1fr 1.1fr 1.35fr 0.75fr;
	/* с колонкой «План, шт.»: minmax(300px, 1.9fr) 0.65fr 0.85fr 0.95fr 1.35fr 0.75fr; */
	align-items: center;
	min-height: 96px;
}

.production-output-table__head {
	background: linear-gradient(180deg, #f7f7f7 0%, #efefef 100%);
	border-top: 1px solid #e3e3e3;
	border-bottom: 1px solid #dcdcdc;
	min-height: 48px;
}

.production-output-table__head .production-output-col {
	font-size: 14px;
	font-weight: 700;
	color: #2d2d2d;
}

.production-output-table__row {
	border-bottom: 1px solid #e8e8e8;
	background: #fff;
}

.production-output-table__row--active {
	background: #d4edda;
}

.production-output-col {
	padding: 12px 14px;
	font-size: 14px;
	color: #1e1e1e;
	/* Строки — независимые grid-контейнеры (общий grid-template-columns, но без
	   subgrid), поэтому браузер по умолчанию учитывает min-content каждой ячейки
	   при распределении fr — при разном контенте (2 vs 3 кнопки в "Действия")
	   колонки в разных строках расходились по ширине ("плывущая" вёрстка).
	   min-width: 0 отключает это и держит колонки одной ширины во всех строках. */
	min-width: 0;
}

.production-output-col--model {
	text-align: left;
}

.production-output-col--metric,
.production-output-col--actions,
.production-output-col--status {
	text-align: center;
	display: flex;
	align-items: center;
	justify-content: center;
}

.production-output-readonly {
	font-size: 15px;
	font-weight: 600;
}

.production-output-qty-group {
	display: flex;
	align-items: flex-start;
	justify-content: center;
	gap: 6px;
	width: 100%;
	max-width: 220px;
}

.production-output-qty-field {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 4px;
	flex: 1 1 0;
	min-width: 0;
}

.production-output-qty-sep {
	padding-top: 8px;
	font-size: 16px;
	font-weight: 700;
	color: #757575;
}

.production-output-qty-label {
	font-size: 11px;
	font-weight: 600;
	color: #757575;
	text-transform: lowercase;
}

.production-output-qty-input {
	width: 100%;
}

.production-output-qty-input >>> .v-input__control {
	min-height: 36px !important;
}

.production-output-qty-input >>> .v-text-field__slot input {
	text-align: center;
	font-size: 14px;
	font-weight: 600;
	padding-top: 0;
	padding-bottom: 0;
}

.production-output-qty-input >>> fieldset {
	border-color: #cfcfcf;
}

.production-output-qty-input--error >>> fieldset {
	border-color: rgba(183, 28, 28, 0.4) !important;
	border-width: 1px;
	background: rgba(183, 28, 28, 0.04);
	border-radius: 0;
}

.production-output-qty-computed {
	width: 100%;
	min-height: 36px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 14px;
	font-weight: 600;
	color: #1e1e1e;
}

.production-output-model-line {
	line-height: 1.4;
}

.production-output-model-line + .production-output-model-line {
	margin-top: 6px;
}

.production-output-model-label {
	font-weight: 700;
}

.production-output-actions {
	display: flex;
	flex-direction: row;
	flex-wrap: wrap;
	align-items: stretch;
	justify-content: center;
	gap: 8px;
	width: 100%;
	max-width: 340px;
	margin: 0 auto;
}

.production-output-action-btn {
	/* Кнопки без пробелов ("Завершить", "Возобновить") не могут перенестись по
	   словам — на узкой колонке flex сжимал бокс кнопки, но текст не помещался
	   и вылезал за её границы, наезжая на соседние колонки. flex-wrap на
	   контейнере переносит саму кнопку на новую строку, а min-width + word-break
	   не дают тексту вылезти, если перенос всё же не хватил места. */
	flex: 1 1 76px;
	min-width: 76px;
	overflow-wrap: break-word;
	word-break: break-word;
	border: 1px solid transparent;
	border-radius: 8px;
	padding: 9px 10px;
	font-size: 13px;
	font-weight: 600;
	line-height: 1.25;
	cursor: pointer;
	white-space: normal;
}

.production-output-action-btn--green {
	background: #8aab82;
	border-color: #8aab82;
	color: #fff;
}

.production-output-action-btn--green:hover {
	background: #7d9b75;
	border-color: #7d9b75;
}

.production-output-action-btn--gray {
	background: #e8e8e8;
	border-color: #e8e8e8;
	color: #333;
}

.production-output-action-btn--gray:hover {
	background: #e2e2e2;
}

.production-output-action-btn--outline {
	background: #fff;
	border-color: #bdbdbd;
	color: #333;
}

.production-output-action-btn--outline:hover {
	background: #fafafa;
}

.production-output-action-btn--save {
	background: #fff;
	border-color: #5a8f5c;
	color: #3d6b40;
}

.production-output-action-btn--save:hover {
	background: #f1f8f2;
}

.production-output-action-btn--text {
	background: transparent;
	border-color: transparent;
	color: #757575;
	flex: 0 0 auto;
	padding: 9px 8px;
	font-size: 12px;
}

.production-output-action-btn--text:hover {
	color: #424242;
	background: #f5f5f5;
}

.production-output-action-btn--disabled {
	background: #f3f3f3;
	border-color: #f3f3f3;
	color: #bdbdbd;
	cursor: not-allowed;
}

.production-output-status {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	/* Раньше был жёсткий min-width: 118px — на узкой колонке "Статус" плашка не
	   сжималась и вылезала за её границы с обеих сторон. min(118px, 100%) даёт
	   ей ту же ширину там, где место есть, и ужимает без переполнения там, где
	   его не хватает. */
	width: min(118px, 100%);
	box-sizing: border-box;
	padding: 8px 12px;
	border-radius: 8px;
	font-size: 14px;
	font-weight: 600;
	line-height: 1.2;
	text-align: center;
	border: 1px solid transparent;
}

.production-output-status--completed {
	background: #d8e2f8;
	border-color: #6b7fc7;
	color: #4a5fad;
}

.production-output-status--paused {
	background: #f5f5f5;
	border-color: #9e9e9e;
	color: #424242;
}

.production-output-status--active {
	background: #e8f5e9;
	border-color: #5a8f5c;
	color: #3d6b40;
}

.production-output-status--planned {
	background: #fff8e1;
	border-color: #d6a62d;
	color: #765a12;
}

.production-output-footer {
	display: flex;
	justify-content: center;
	padding: 24px 24px 32px !important;
}

.production-output-footer-btn {
	background: #f3f3f3;
	border: 1px solid #bdbdbd;
	border-radius: 8px;
	color: #1e1e1e;
	cursor: pointer;
	font-size: 14px;
	font-weight: 700;
	letter-spacing: 0.2px;
	min-width: 360px;
	padding: 14px 28px;
	text-transform: uppercase;
}

.production-output-footer-btn:hover {
	background: #ececec;
}
</style>
