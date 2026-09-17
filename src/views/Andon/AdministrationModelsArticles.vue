<template>
	<div>
		<PageHeader title="Администрирование моделей и артиклей">
			<template #actions>
				<AddButton
					label="Добавить модель и артикль"
					@click="openAddDialog"
				/>
			</template>
		</PageHeader>

		<v-data-table
			:headers="locationHeadersTable"
			:items="items"
			:items-per-page="-1"
			hide-default-footer
			class="elevation-1"
			no-data-text="Данные отсутствуют"
		>
			<template v-slot:[`item.actions`]="{ item }">
				<v-icon small class="mr-2" @click="openEditDialog(item)"
					>mdi-pencil</v-icon
				>
				<v-icon small @click="deleteItem(item)">mdi-delete</v-icon>
			</template>
			<template v-slot:[`item.standard_tare`]="{ item }">
				{{ item.standard_tare ? "Да" : "—" }}
			</template>
			<template v-slot:[`item.non_standard_tare`]="{ item }">
				{{ formatNonStandardTare(item) }}
			</template>
		</v-data-table>

		<BaseDialog
			:value="editDialog"
			@input="val => (editDialog = val)"
			:width="500"
		>
			<template #header>
				<div>Редактирование данных</div>
			</template>

			<template #default>
				<v-form ref="editForm">
					<div class="text-left">
						<span>Модель</span>
						<v-text-field
							v-model="editedItem.model"
							label="Модель"
							solo
							dense
							required
						></v-text-field>
					</div>
					<div class="text-left">
						<span>{{ isLocation ? "Артикль" : "Парт номер" }}</span>
					</div>
					<v-text-field
						v-model="editedItem.article"
						solo
						dense
						required
					></v-text-field>

					<div class="text-left">
						<span v-if="!isLocation">Брак, %:</span>
						<v-text-field
							v-if="!isLocation"
							v-model="editedItem.defectRate"
							solo
							dense
							required
						></v-text-field>
					</div>
					<div class="text-left">
						<span v-if="!isLocation">Норма выработки, шт/ч:</span>
						<v-text-field
							v-if="!isLocation"
							v-model="editedItem.productionRate"
							solo
							dense
							required
						></v-text-field>

						<div class="text-left">
							<span v-if="!isLocation">Серия/Новый проект:</span>
						</div>

						<v-select
							:items="['Серия', 'Новый проект']"
							item-text="value"
							item-value="value"
							v-model="editedItem.typeArticle"
							outlined
							dense
						></v-select>

						<div v-if="!isLocation">
							<v-radio-group
								v-model="editedItem.tareType"
								hide-details
								class="mt-0 pt-0"
								@change="onTareTypeChange(editedItem)"
							>
								<v-radio
									label="Стандартная тара"
									value="standard"
								></v-radio>
								<v-radio
									label="Нестандартная тара"
									value="non_standard"
								></v-radio>
							</v-radio-group>
							<div
								v-if="editedItem.tareType === 'non_standard'"
								class="text-left"
							>
								<span>Количество:</span>
								<v-text-field
									v-model="editedItem.nonStandardTareQty"
									type="number"
									min="1"
									solo
									dense
									required
								></v-text-field>
							</div>
						</div>
					</div>
				</v-form>
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						class="white--text"
						style="background-color: #939393"
						@click="closeEditDialog"
						>Отмена</v-btn
					>
					<v-btn
						class="ml-2 white--text"
						style="background-color: #7c919e"
						@click="saveChanges"
						:disabled="isEditFormInvalid"
					>
						Сохранить
					</v-btn>
				</div>
			</template>
		</BaseDialog>

		<BaseDialog
			:value="addDialog"
			@input="val => (addDialog = val)"
			:width="600"
		>
			<template #header>
				<div>Добавление данных</div>
			</template>

			<template #default>
				<v-form ref="addForm">
					<div class="text-left">
						<span>Модель:</span>
					</div>
					<v-text-field
						v-model="newItem.model"
						solo
						dense
						required
					></v-text-field>
					<div class="text-left">
						<span>{{ isLocation ? "Артикль:" : "Парт номер" }}</span>
					</div>
					<v-text-field
						v-model="newItem.article"
						solo
						dense
						required
					></v-text-field>
					<div class="text-left">
						<span v-if="!isLocation">Брак, %:</span>
						<v-text-field
							v-if="!isLocation"
							v-model="newItem.defectRate"
							solo
							dense
							required
						></v-text-field>
					</div>
					<div class="text-left">
						<span v-if="!isLocation">Норма выработки, шт/ч:</span>
						<v-text-field
							v-if="!isLocation"
							v-model="newItem.productionRate"
							solo
							dense
							required
						></v-text-field>

						<div class="text-left">
							<span v-if="!isLocation">Серия/Новый проект:</span>
						</div>

						<v-select
							:items="['Серия', 'Новый проект']"
							item-text="value"
							item-value="value"
							v-model="newItem.typeArticle"
							outlined
							dense
						></v-select>

						<div v-if="!isLocation">
							<v-radio-group
								v-model="newItem.tareType"
								hide-details
								class="mt-0 pt-0"
								@change="onTareTypeChange(newItem)"
							>
								<v-radio
									label="Стандартная тара"
									value="standard"
								></v-radio>
								<v-radio
									label="Нестандартная тара"
									value="non_standard"
								></v-radio>
							</v-radio-group>
							<div
								v-if="newItem.tareType === 'non_standard'"
								class="text-left"
							>
								<span>Количество:</span>
								<v-text-field
									v-model="newItem.nonStandardTareQty"
									type="number"
									min="1"
									solo
									dense
									required
								></v-text-field>
							</div>
						</div>
					</div>
				</v-form>
			</template>

			<template #footer>
				<div class="d-flex justify-end pa-4">
					<v-btn
						class="white--text"
						style="background-color: #939393"
						@click="closeAddDialog"
						>Отмена</v-btn
					>
					<v-btn
						class="ml-2 white--text"
						style="background-color: #7c919e"
						@click="addItem"
						:disabled="isAddFormInvalid"
					>
						Добавить
					</v-btn>
				</div>
			</template>
		</BaseDialog>
	</div>
</template>

<script>
import { httpServer } from "@/api/httpClient"
import BaseDialog from "@/components/base-components/BaseDialog.vue"
import PageHeader from "@/components/general-ui/PageHeader.vue"
import AddButton from "@/components/general-ui/AddButton.vue"
import { BASE_LOCATION } from "@/config/appEnv"
import { parseDecimalInput } from "@/general-functions/parseDecimalInput"

export default {
	name: "AdministrationModelsArticles",
	components: {
		BaseDialog,
		PageHeader,
		AddButton,
	},
	data() {
		return {
			role: "",
			fullname: "",
			expiresIn: "",

			items: [],
			editDialog: false,
			addDialog: false,
			editedItem: {
				model: "",
				article: "",
				defectRate: "",
				productionRate: "",
				typeArticle: "",
				tareType: "",
				nonStandardTareQty: "",
			},
			newItem: {
				model: "",
				article: "",
				defectRate: "",
				productionRate: "",
				typeArticle: "",
				tareType: "",
				nonStandardTareQty: "",
			},
		}
	},
	computed: {
		isLocation() {
			return BASE_LOCATION === "Bor"
		},

		locationHeadersTable() {
			if (this.isLocation) {
				return [
					{ text: "Модель", value: "materialname" },
					{ text: "Артикль", value: "materialoldid" },
					{ text: "Действия", value: "actions", align: "end", sortable: false },
				]
			} else {
				return [
					{ text: "Модель", value: "materialname" },
					{ text: "Артикль", value: "materialoldid" },
					{ text: "Брак, %", value: "acceptable_marriage" },
					{ text: "Норма выработки, шт/ч", value: "production_rate" },
					{ text: "Серия/Новый проект", value: "type_article" },
					{ text: "Стандартная тара", value: "standard_tare" },
					{ text: "Нестандартная тара", value: "non_standard_tare" },
					{ text: "Действия", value: "actions", align: "end", sortable: false },
				]
			}
		},
		isEditFormInvalid() {
			if (!this.editedItem.model.trim() || !this.editedItem.article.trim()) {
				return true
			}
			if (!this.isLocation) {
				return (
					!this.editedItem.defectRate.trim() ||
					!this.editedItem.productionRate.trim() ||
					this.isNonStandardTareQtyMissing(this.editedItem)
				)
			}
			return false
		},

		isAddFormInvalid() {
			if (!this.newItem.model.trim() || !this.newItem.article.trim()) {
				return true
			}
			if (!this.isLocation) {
				return (
					!this.newItem.defectRate.trim() ||
					!this.newItem.productionRate.trim() ||
					this.isNonStandardTareQtyMissing(this.newItem)
				)
			}
			return false
		},
	},
	mounted() {
		this.fetchData()
	},
	methods: {
		async fetchData() {
			try {
				const response = await httpServer.post("/sap_ep6/ReadArticleModel")
				this.items = response.data.list
			} catch (error) {
				console.error("Ошибка при получении данных:", error)
			}
		},
		isNonStandardTareQtyMissing(formItem) {
			return (
				formItem.tareType === "non_standard" &&
				!String(formItem.nonStandardTareQty || "").trim()
			)
		},
		formatNonStandardTare(item) {
			if (!item.non_standard_tare) {
				return "—"
			}
			return item.non_standard_tare_qty || "Да"
		},
		onTareTypeChange(formItem) {
			if (formItem.tareType !== "non_standard") {
				formItem.nonStandardTareQty = ""
			}
		},
		resolveTareType(item) {
			if (item.non_standard_tare) {
				return "non_standard"
			}
			if (item.standard_tare) {
				return "standard"
			}
			return ""
		},
		emptyFormItem() {
			return {
				model: "",
				article: "",
				defectRate: "",
				productionRate: "",
				typeArticle: "",
				tareType: "",
				nonStandardTareQty: "",
			}
		},
		openEditDialog(item) {
			this.editedItem.model = item.materialname
			this.editedItem.article = item.materialoldid
			this.editedItem.defectRate = item.acceptable_marriage
			this.editedItem.productionRate = item.production_rate
			this.editedItem.typeArticle = item.type_article
			this.editedItem.tareType = this.resolveTareType(item)
			this.editedItem.nonStandardTareQty =
				item.non_standard_tare_qty != null
					? String(item.non_standard_tare_qty)
					: ""
			this.editDialog = true
		},
		closeEditDialog() {
			this.editDialog = false
		},
		async saveChanges() {
			try {
				const payload = {
					model: this.editedItem.model,
					article: this.editedItem.article,
					...(this.isLocation
						? {}
						: {
								acceptable_marriage: parseDecimalInput(
									this.editedItem.defectRate
								),
								production_rate: parseDecimalInput(
									this.editedItem.productionRate
								),
								type_article: this.editedItem.typeArticle,
						  }),
				}

				await httpServer.post("/sap_ep6/UpdateArticleModel", payload)

				this.closeEditDialog()
				this.fetchData()
				this.editedItem = this.emptyFormItem()
				this.$toast.success("Успешное изменение данных")
			} catch (error) {
				this.$toast.error("Ошибка изменения данных")
			}
		},
		openAddDialog() {
			this.addDialog = true
		},
		closeAddDialog() {
			this.addDialog = false
		},
		async addItem() {
			try {
				const payload = {
					model: this.newItem.model,
					article: this.newItem.article,
					...(this.isLocation
						? {}
						: {
								acceptable_marriage: parseDecimalInput(
									this.newItem.defectRate
								),
								production_rate: parseDecimalInput(
									this.newItem.productionRate
								),
								type_article: this.newItem.typeArticle,
						  }),
				}

				await httpServer.post("/sap_ep6/CreateArticleModel", payload)

				this.closeAddDialog()
				this.fetchData()
				this.newItem = this.emptyFormItem()
				this.$toast.success("Успешное добавление")
			} catch (error) {
				console.error("Ошибка при добавлении записи:", error)
				this.$toast.error("Ошибка добавления")
			}
		},
		async deleteItem(item) {
			const payload = {
				article: item.materialoldid,
			}
			try {
				await httpServer.post("/sap_ep6/DeleteArttilceModel", payload)
				this.fetchData()
				this.$toast.success("Успешное удаление")
			} catch (error) {
				this.$toast.error("Ошибка удаления")
			}
		},
	},
}
</script>
