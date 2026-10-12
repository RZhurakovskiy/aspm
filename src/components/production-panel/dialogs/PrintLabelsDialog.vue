<template>
	<BaseDialog :value="value" width="720px" @input="$emit('input', $event)">
		<template #header>
			<span>Печать этикеток — {{ tareTitle }}</span>
		</template>

		<div v-if="labels.length === 0" class="print-labels-dialog__empty">
			Нет модели в наработке
		</div>

		<template v-else>
			<div class="print-labels-dialog__models">
				<div
					v-for="label in labels"
					:key="label.key"
					class="print-labels-dialog__model"
				>
					<div class="print-labels-dialog__model-info">
						<div class="print-labels-dialog__model-name">
							{{ label.model || "Без названия" }}
						</div>
						<div class="print-labels-dialog__model-article">
							{{ label.article || "Нет артикула" }}
						</div>
					</div>

					<label
						v-if="tareType === 'non_standard'"
						class="print-labels-dialog__input"
					>
						<span>шт в таре</span>
						<input
							v-model="enteredQty[label.key]"
							type="number"
							min="1"
							step="1"
							inputmode="numeric"
							class="print-labels-dialog__qty"
							:disabled="isPrinting"
						/>
					</label>
					<div v-else-if="label.qty" class="print-labels-dialog__model-qty">
						{{ label.qty }} шт
					</div>
					<div v-else class="print-labels-dialog__missing">
						Стандартная тара не задана в справочнике артикулов
					</div>
				</div>
			</div>

			<div class="print-labels-dialog__printer">
				<v-select
					v-model="printerId"
					:items="printerOptions"
					:loading="isLoadingPrinters"
					:disabled="isPrinting"
					label="Принтер этого компьютера"
					:no-data-text="printersEmptyText"
					dense
					outlined
					hide-details
					@change="loadPrinterState"
				/>
				<v-btn
					icon
					title="Найти принтеры заново"
					:disabled="isLoadingPrinters || isPrinting"
					@click="loadPrinters"
				>
					<v-icon>mdi-refresh</v-icon>
				</v-btn>
			</div>
			<div
				class="print-labels-dialog__hint"
				:class="{
					'print-labels-dialog__hint--ok': printerState.ready === true,
					'print-labels-dialog__hint--error': printerState.ready === false,
				}"
			>
				{{ printerState.text }}
			</div>
		</template>

		<template #footer>
			<button
				type="button"
				class="pp-button pp-button--secondary"
				:disabled="isPrinting"
				@click="$emit('input', false)"
			>
				ЗАКРЫТЬ
			</button>
			<button
				type="button"
				class="pp-button pp-button--primary"
				:disabled="!canPrint"
				@click="printLabels"
			>
				{{ isPrinting ? "ПЕЧАТЬ…" : "ПЕЧАТЬ" }}
			</button>
		</template>
	</BaseDialog>
</template>

<script>
/**
 * Печать этикеток тары по моделям в наработке на принтере, подключённом к компьютеру оператора
 * (тот же макет и драйвер, что на странице /LabelPrint) — по этикетке на модель.
 *
 * Стандартная тара — штук в таре из справочника артикула (`standard_tare_qty`), нестандартная —
 * вводит оператор. На каждую этикетку: бэк заводит запись в журнале печати и отдаёт поля
 * (номер этикетки = id записи, артикул, название, завод, оператор), этикетка рисуется
 * в браузере и уходит в драйвер, итог печати записывается в журнал.
 */
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import { LABEL_DRIVER_URL } from "@/config/appEnv"
import {
	buildTareLabels,
	tareModelWorkId,
} from "@/general-functions/tareLabelCount"
import { productionPanelApi } from "@/store/services/api"
import { Mark3Driver } from "@/utils/mark3/mark3Driver"
import { Mark3Label } from "@/utils/mark3/mark3Label"

/** Текст ошибки запроса к бэку — message из ответа, если есть */
function errorMessage(error) {
	return error?.response?.data?.message || error?.message || String(error)
}

export default {
	name: "PrintLabelsDialog",
	components: { BaseDialog },

	props: {
		value: { type: Boolean, default: false },
		/** Модели в наработке */
		models: { type: Array, default: () => [] },
		/** @type {'standard'|'non_standard'} Какая кнопка открыла диалог */
		tareType: { type: String, default: "standard" },
	},

	data() {
		return {
			/** @type {Object<string, string>} Введённое количество нестандартной тары по ключу модели */
			enteredQty: {},
			printers: [],
			printerId: "",
			printersEmptyText: "К этому компьютеру принтер не подключён",
			printerState: { ready: null, text: "" },
			isLoadingPrinters: false,
			isPrinting: false,
		}
	},

	computed: {
		labels() {
			return buildTareLabels(this.models, this.tareType, this.enteredQty)
		},
		tareTitle() {
			return this.tareType === "non_standard"
				? "нестандартная тара"
				: "стандартная тара"
		},
		printerOptions() {
			return this.printers.map((printer, index) => {
				const usable = Boolean(printer.alive && printer.id)
				const title =
					(printer.name || printer.model || "принтер") +
					(printer.id ? " · " + printer.id : "") +
					(printer.alive ? "" : " (не отвечает)")
				return {
					text: title,
					value: usable ? printer.id : `unavailable-${index}`,
					disabled: !usable,
				}
			})
		},
		canPrint() {
			return (
				!this.isPrinting &&
				Boolean(this.printerId) &&
				this.labels.length > 0 &&
				this.labels.every(label => label.qty != null)
			)
		},
	},

	watch: {
		// каждое открытие — с чистыми полями ввода и свежим списком принтеров
		value: {
			immediate: true,
			handler(isOpen) {
				if (!isOpen) return
				this.enteredQty = {}
				this.loadPrinters()
			},
		},
	},

	// beforeCreate, а не created: watch value с immediate срабатывает раньше created
	beforeCreate() {
		this.driver = new Mark3Driver(LABEL_DRIVER_URL)
		// артикул заказчика пока прочерк — без штрихкода
		this.label = new Mark3Label({
			fontUrl: "/fonts/RobotoCondensed/RobotoCondensed.ttf",
			optionalBarcodes: ["customer_article"],
		})
	},

	methods: {
		async loadPrinters() {
			this.isLoadingPrinters = true
			this.printerId = ""
			this.printerState = { ready: null, text: "" }
			try {
				this.printers = await this.driver.printers()
				this.printersEmptyText = "К этому компьютеру принтер не подключён"
				const usable = this.printers.find(p => p.alive && p.id)
				if (usable) {
					this.printerId = usable.id
					await this.loadPrinterState()
				}
			} catch (error) {
				this.printers = []
				this.printersEmptyText = "Драйвер недоступен"
				this.printerState = { ready: false, text: error.message }
			} finally {
				this.isLoadingPrinters = false
			}
		},

		async loadPrinterState() {
			if (!this.printerId) {
				this.printerState = { ready: null, text: "" }
				return
			}
			try {
				const status = await this.driver.status(this.printerId)
				this.printerState = status.ready
					? { ready: true, text: "Готов к печати" }
					: {
							ready: false,
							text: "Не готов: " + (status.problems || []).join(", "),
					  }
			} catch (error) {
				this.printerState = { ready: false, text: error.message }
			}
		},

		/**
		 * Одна этикетка: номер в журнале → отрисовка → драйвер → итог в журнал.
		 * @returns {Promise<string>} номер напечатанной этикетки
		 */
		async printOne(model, label) {
			const modelWorkId = tareModelWorkId(model)
			if (!modelWorkId) {
				throw new Error(`${label.model || label.article}: не найден id модели в наработке`)
			}

			const { id, fields } = await productionPanelApi.createTareLabel({
				model_work_id: modelWorkId,
				tare_type: this.tareType,
				...(this.tareType === "non_standard" ? { quantity: label.qty } : {}),
				printer: this.printerId,
			})

			try {
				await this.label.ready()
				// на печать уходит чёрно-белая версия, как на /LabelPrint
				const canvas = this.label.toPrintCanvas(fields)
				await this.driver.print(this.printerId, canvas)
			} catch (error) {
				// номер не переиспользуется: в журнале остаётся отметка, что этикетка не вышла
				await productionPanelApi
					.finishTareLabel(id, { printed: false, error: error.message })
					.catch(() => {})
				throw new Error(`Этикетка № ${id}: ${error.message}`)
			}

			await productionPanelApi
				.finishTareLabel(id, { printed: true })
				.catch(() => {})
			return fields.label_number
		},

		async printLabels() {
			if (!this.canPrint) return
			this.isPrinting = true
			const printed = []
			try {
				for (const [index, label] of this.labels.entries()) {
					printed.push(await this.printOne(this.models[index], label))
				}
				this.$toast.success(
					printed.length === 1
						? `Этикетка № ${printed[0]} отправлена на принтер`
						: `Этикетки № ${printed.join(", ")} отправлены на принтер`
				)
				this.$emit("input", false)
			} catch (error) {
				const done = printed.length ? ` Уже напечатаны: № ${printed.join(", ")}.` : ""
				this.$toast.error(`Ошибка печати: ${errorMessage(error)}.${done}`)
			} finally {
				this.isPrinting = false
				// кончилась бумага / открыта головка видны только в статусе после печати
				this.loadPrinterState()
			}
		},
	},
}
</script>

<style scoped>
.print-labels-dialog__empty {
	margin: 0;
	color: #718896;
	font-size: 14px;
}

.print-labels-dialog__models {
	display: flex;
	flex-direction: column;
	gap: 8px;
	margin-bottom: 16px;
}

.print-labels-dialog__model {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 10px 12px;
	border: 1px solid #dfe6f1;
	border-radius: 8px;
	background: #ffffff;
}

.print-labels-dialog__model-name {
	color: #2d2d2d;
	font-size: 14px;
	font-weight: 700;
}

.print-labels-dialog__model-article {
	color: #718896;
	font-size: 12px;
}

.print-labels-dialog__model-qty {
	color: #2d2d2d;
	font-size: 16px;
	font-weight: 700;
	white-space: nowrap;
}

.print-labels-dialog__missing {
	max-width: 260px;
	color: #c62828;
	font-size: 12px;
	text-align: right;
}

.print-labels-dialog__input {
	display: flex;
	align-items: center;
	gap: 8px;
	color: #718896;
	font-size: 13px;
	white-space: nowrap;
}

.print-labels-dialog__qty {
	width: 110px;
	height: 36px;
	padding: 0 8px;
	border: 1px solid #dfe6f1;
	border-radius: 4px;
	font-size: 14px;
}

.print-labels-dialog__printer {
	display: flex;
	align-items: center;
	gap: 8px;
}

.print-labels-dialog__hint {
	min-height: 20px;
	margin: 6px 0 0;
	color: #718896;
	font-size: 13px;
}

.print-labels-dialog__hint--ok {
	color: #2e7d32;
}

.print-labels-dialog__hint--error {
	color: #c62828;
}

.pp-button {
	height: 36px;
	padding: 0 16px;
	border: none;
	border-radius: 4px;
	font-weight: 700;
	font-size: 12px;
	cursor: pointer;
	color: #ffffff;
}

.pp-button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}

.pp-button--secondary {
	background: #718896;
}

.pp-button--primary {
	background: #2d2d2d;
}
</style>
