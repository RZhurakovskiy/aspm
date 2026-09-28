<template>
	<div class="label-print">
		<PageHeader title="Печать этикеток" class="mt-5" />

		<div class="label-print__layout">
			<section class="label-print__card">
				<div class="label-print__card-title">Данные этикетки</div>

				<v-text-field
					v-model="fields.plant"
					label="Завод"
					dense
					outlined
					hide-details="auto"
					class="mb-3"
				/>
				<div class="label-print__row">
					<v-text-field
						v-model="fields.label_number"
						label="Номер этикетки (штрихкод)"
						dense
						outlined
						hide-details="auto"
						class="mb-3"
					/>
					<v-text-field
						v-model="fields.sap_number"
						label="SAP номер (штрихкод)"
						dense
						outlined
						hide-details="auto"
						class="mb-3"
					/>
				</div>
				<v-text-field
					v-model="fields.part_name"
					label="Название детали и комплектация"
					dense
					outlined
					hide-details="auto"
					class="mb-3"
				/>
				<v-text-field
					v-model="fields.customer_article"
					label="Артикул заказчика (штрихкод)"
					dense
					outlined
					hide-details="auto"
					class="mb-3"
				/>
				<div class="label-print__row">
					<v-text-field
						v-model="fields.quantity"
						label="Кол-во в упаковке"
						dense
						outlined
						hide-details="auto"
						class="mb-3"
					/>
					<v-text-field
						v-model="fields.package_count"
						label="Упаковка"
						dense
						outlined
						hide-details="auto"
						class="mb-3"
					/>
				</div>
				<v-text-field
					v-model="fields.package_type"
					label="Тип упаковки"
					dense
					outlined
					hide-details="auto"
					class="mb-3"
				/>
				<div class="label-print__row">
					<v-text-field
						v-model="fields.produced_at"
						label="Дата производства"
						dense
						outlined
						hide-details="auto"
						class="mb-3"
					/>
					<v-text-field
						v-model="fields.operator"
						label="Оператор"
						dense
						outlined
						hide-details="auto"
						class="mb-3"
					/>
				</div>
			</section>

			<section class="label-print__card">
				<div class="label-print__card-title">Превью</div>

				<!-- Сглаженное превью для экрана; на печать уходит его чёрно-белая копия (toPrintCanvas) -->
				<canvas
					ref="preview"
					class="label-print__preview"
					width="800"
					height="800"
				></canvas>
				<div
					class="label-print__hint"
					:class="{ 'label-print__hint--error': labelError }"
				>
					{{ labelError }}
				</div>

				<div class="label-print__actions">
					<v-select
						v-model="printerId"
						:items="printerOptions"
						:loading="isLoadingPrinters"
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
						:disabled="isLoadingPrinters"
						@click="loadPrinters"
					>
						<v-icon>mdi-refresh</v-icon>
					</v-btn>
					<v-btn
						class="white--text"
						:style="{ backgroundColor: accentBackgroundColor }"
						:disabled="!canPrint"
						:loading="isPrinting"
						@click="printLabel"
					>
						печатать
					</v-btn>
				</div>
				<div
					class="label-print__hint"
					:class="{
						'label-print__hint--ok': printerState.ready === true,
						'label-print__hint--error': printerState.ready === false,
					}"
				>
					{{ printerState.text }}
				</div>
			</section>
		</div>

		<MessageSnackbar
			:showSnackbar.sync="showSnackbar"
			:backgroundSnackbarMessage="backgroundSnackbarMessage"
			:textSnackbarMessage="textSnackbarMessage"
		/>
	</div>
</template>

<script>
/**
 * Печать этикеток на принтере, подключённом по USB к компьютеру оператора.
 * Этикетка 800×800 рисуется в canvas прямо в браузере (Mark3Label) и этот же canvas
 * отдаётся локальному драйверу (Mark3Driver, адрес — LABEL_DRIVER_URL). Серверной части нет.
 * Страница доступна только по прямой ссылке — в меню её нет.
 */
import PageHeader from "@/components/general-ui/PageHeader.vue"
import MessageSnackbar from "@/components/general-ui/message-ui/MessageSnackbar.vue"
import { LABEL_DRIVER_URL } from "@/config/appEnv"
import { accentBackgroundColor } from "@/constans/colors"
import { Mark3Driver } from "@/utils/mark3/mark3Driver"
import { Mark3Label } from "@/utils/mark3/mark3Label"

/** Прошивка не сообщает «напечатано» — статус перечитывается с этой задержкой после печати */
const STATUS_RECHECK_DELAY_MS = 1500

function nowStamp() {
	const d = new Date()
	const p = (n) => String(n).padStart(2, "0")
	return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(
		d.getFullYear()
	).slice(2)} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default {
	name: "LabelPrint",
	components: { PageHeader, MessageSnackbar },

	data() {
		return {
			accentBackgroundColor,
			fields: {
				plant: "MS Automotiv Nyzhniy Novgorod",
				label_number: "",
				sap_number: "",
				part_name: "",
				customer_article: "",
				quantity: "",
				package_count: "",
				package_type: "",
				produced_at: nowStamp(),
				operator: "",
			},
			/** На холсте корректная этикетка, которую видит оператор */
			isLabelReady: false,
			labelError: "",

			printers: [],
			printerId: "",
			printersEmptyText: "К этому компьютеру принтер не подключён",
			printerState: { ready: null, text: "" },
			isLoadingPrinters: false,
			isPrinting: false,

			showSnackbar: false,
			backgroundSnackbarMessage: "",
			textSnackbarMessage: "",
		}
	},

	computed: {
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
			return this.isLabelReady && Boolean(this.printerId) && !this.isPrinting
		},
	},

	watch: {
		fields: {
			deep: true,
			handler() {
				this.updatePreview()
			},
		},
	},

	created() {
		this.driver = new Mark3Driver(LABEL_DRIVER_URL)
		// шрифт отдаётся с того же сайта, что и страница — иначе браузер его не загрузит
		this.label = new Mark3Label({
			fontUrl: "/fonts/RobotoCondensed/RobotoCondensed.ttf",
		})
	},

	mounted() {
		this.updatePreview()
		this.loadPrinters()
	},

	beforeDestroy() {
		clearTimeout(this.statusTimer)
	},

	methods: {
		async updatePreview() {
			try {
				await this.label.ready()
				if (!this.$refs.preview) return
				this.label.render(this.$refs.preview, this.fields)
				this.isLabelReady = true
				this.labelError = ""
			} catch (error) {
				this.isLabelReady = false
				this.labelError = error.message
				// не оставлять на экране прошлую этикетку, которая уже не соответствует полям
				const canvas = this.$refs.preview
				if (canvas) {
					canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height)
				}
			}
		},

		async loadPrinters() {
			this.isLoadingPrinters = true
			this.printerId = ""
			this.printerState = { ready: null, text: "" }
			try {
				this.printers = await this.driver.printers()
				this.printersEmptyText = "К этому компьютеру принтер не подключён"
				const usable = this.printers.find((p) => p.alive && p.id)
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

		async printLabel() {
			this.isPrinting = true
			try {
				// на печать уходит чёрно-белая версия, а не сглаженный холст превью
				const printCanvas = this.label.toPrintCanvas(this.fields)
				await this.driver.print(this.printerId, printCanvas)
				this.notify("success", "Принтер принял задание")
				// кончилась бумага / открыта головка проявятся только в статусе после печати
				clearTimeout(this.statusTimer)
				this.statusTimer = setTimeout(
					this.loadPrinterState,
					STATUS_RECHECK_DELAY_MS
				)
			} catch (error) {
				this.notify("error", "Ошибка печати: " + error.message)
			} finally {
				this.isPrinting = false
			}
		},

		notify(background, text) {
			this.showSnackbar = true
			this.backgroundSnackbarMessage = background
			this.textSnackbarMessage = text
		},
	},
}
</script>

<style scoped>
.label-print {
	text-align: left;
}

.label-print__layout {
	display: grid;
	grid-template-columns: minmax(300px, 1fr) minmax(300px, 480px);
	gap: 20px;
	align-items: start;
}

@media (max-width: 900px) {
	.label-print__layout {
		grid-template-columns: 1fr;
	}
}

.label-print__card {
	padding: 16px;
	border: 1px solid #dfe6f1;
	border-radius: 8px;
	background: #ffffff;
}

.label-print__card-title {
	margin-bottom: 14px;
	color: #718896;
	font-size: 12px;
	font-weight: 700;
	letter-spacing: 0.04em;
	text-transform: uppercase;
}

.label-print__row {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;
}

.label-print__preview {
	display: block;
	width: 100%;
	aspect-ratio: 1;
	border: 1px solid #dfe6f1;
	border-radius: 4px;
	background: #ffffff;
}

.label-print__actions {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-top: 4px;
}

.label-print__hint {
	min-height: 20px;
	margin: 6px 0;
	color: #718896;
	font-size: 13px;
}

.label-print__hint--ok {
	color: #2e7d32;
}

.label-print__hint--error {
	color: #c62828;
}
</style>
