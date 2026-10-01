<template>
	<v-dialog v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-3 d-flex justify-space-between"
			>
				<span>Создание групп информационных табло:</span>
				<div>
					<v-img
						src="../../../public/icon-project/close-box-custom.png"
						@click="isLocalDialogVisible = false"
						width="30"
						class="cursor-pointer"
					></v-img>
				</div>
			</v-card-title>

			<v-card-text class="mt-10">
				<v-card rounded="lg" class="pa-5">
					<v-sheet
						class="white--text elevation-2 pl-3 mb-5 text-left"
						color="#718896"
						rounded="lg"
						width="300"
					>
						<h4>Превью изображения</h4>
					</v-sheet>

					<v-row class="d-flex align-center" dense>
						<v-col cols="12" sm="10" md="8" lg="7">
							<v-card
								width="600"
								height="400"
								class="d-flex align-center justify-center"
								v-if="!localImageUrl"
							>
								<span
									style="width: 370px; text-align: center"
									class="text-caption"
								>
									**ВЫБЕРИТЕ ИЗОБРАЖЕНИЕ НАЖАТИЕМ НА ПОЛЕ ВВОДА, А ЗАТЕМ НАЖМИТЕ
									КНОПКУ ДОБАВИТЬ ИЗОБРАЖЕНИЕ**
								</span>
							</v-card>
							<v-img
								v-else
								:src="localImageUrl"
								width="600"
								height="400"
								:contain="true"
							></v-img>
						</v-col>
						<v-spacer></v-spacer>
						<v-col cols="12" sm="10" md="8" lg="5">
							<v-row dense>
								<v-col cols="10" class="text-left">
									<span class="font-weight-bold"
										>Введите название лейаута:</span
									>
									<v-text-field
										class="mt-2"
										v-model="localTitle"
										background-color="grey lighten-5"
										dense
										outlined
									></v-text-field>
								</v-col>
							</v-row>
							<v-row dense>
								<v-col cols="10">
									<span class="font-weight-bold"
										>Выберите дочерний лейаут:</span
									>
									<v-autocomplete
										:items="layouts_list"
										item-text="title"
										item-value="id"
										v-model="localChildren"
										outlined
										dense
										multiple
									></v-autocomplete>
								</v-col>
							</v-row>
							<v-row dense>
								<v-col cols="10" class="text-left">
									<span class="font-weight-bold">Выберите изображение:</span>
									<v-file-input
										class="mt-2"
										v-model="localFile"
										outlined
										dense
										background-color="grey lighten-5"
										accept="image/*"
										@change="handleFileUpload"
									>
									</v-file-input>
								</v-col>
							</v-row>
						</v-col>
					</v-row>
					<div class="d-flex align-center justify-center mt-10">
						<v-btn
							:disabled="!isFormValid || saving"
							:loading="saving"
							:style="{ backgroundColor: accentBackgroundColor }"
							large
							@click="saveParentLayout()"
							color="white--text"
							>Сохранить Лейаут</v-btn
						>
					</div>
				</v-card>
			</v-card-text>
			<v-card-actions></v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { accentBackgroundColor } from "@/constans/colors.js"
export default {
	props: {
		dialogCreatingGroupIT: {
			type: Boolean,
			required: true,
		},
		imageUrl: {
			type: String,
			required: false,
			default: "",
		},
		layouts_list: {
			type: Array,
			default: () => [],
		},
		children: {
			type: Array,
			default: () => [],
		},
		file: {
			type: String,
			required: false,
		},
		title: {
			type: String,
			required: false,
		},
		// идёт сохранение: кнопка блокируется и показывает загрузку
		saving: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogCreatingGroupIT,
			localImageUrl: this.imageUrl,
			localChildren: this.children,
			localFile: this.file,
			localTitle: this.title,

			accentBackgroundColor,
		}
	},
	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		dialogCreatingGroupIT(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit("update:dialogCreatingGroupIT", newVal)
		},

		// обновление состояния v-model переменных полей добавления нового пользователя передаваемых из props
		imageUrl(newVal) {
			this.localImageUrl = newVal
		},
		localImageUrl(newVal) {
			this.$emit("update:imageUrl", newVal)
		},
		children(newVal) {
			this.localChildren = newVal
		},
		localChildren(newVal) {
			this.$emit("update:children", newVal)
		},
		file(newVal) {
			this.localFile = newVal
		},
		localFile(newVal) {
			this.$emit("update:file", newVal)
		},
		title(newVal) {
			this.localTitle = newVal
		},

		localTitle(newVal) {
			this.$emit("update:title", newVal)
		},
	},
	methods: {
		handleFileUpload() {
			let reader = new FileReader()

			reader.addEventListener(
				"load",
				function () {
					this.localImageUrl = reader.result
				}.bind(this),
				false
			)

			if (this.localFile) {
				if (/\.(jpe?g|png|gif)$/i.test(this.localFile.name)) {
					reader.readAsDataURL(this.localFile)
				}
			}
		},
		saveParentLayout() {
			this.$emit(
				"saveParentLayout",
				this.localFile,
				this.localTitle,
				this.localChildren
			)
			// диалог закрывает и очищает родитель после успешного сохранения: при ошибке
			// введённые данные остаются, и можно сразу повторить
		},
	},
	computed: {
		isFormValid() {
			return this.localTitle !== "" && this.localFile !== null
		},
	},
}
</script>

<style scoped>
.preview-img {
	max-width: 100%;
	height: auto;
}
</style>
