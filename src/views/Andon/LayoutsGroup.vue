<template>
	<div class="text-subtitle-2">
		<v-card rounded="lg" class="pa-3">
			<PageHeader title="Перечень информационных табло" :show-back="false">
				<template #actions>
					<AddButton
						label="Создать группу информационных табло"
						@click="dialogCreatingGroupIT = true"
					/>
				</template>
			</PageHeader>
			<div class="cards-grid">
				<LayoutCard
					v-for="(item, index) in parent_layouts"
					:key="index"
					:image-src="boardImageSrc(item.path)"
					:title="item.title"
					:actions="[
						{
							label: 'Просмотр',
							visible: role != 'сотрудник',
							handler: () => goToLayout(item.id),
						},
						{
							label: 'Перечень ИТ',
							visible: role != 'сотрудник' && role != 'наблюдатель',
							handler: () => goToControlPoints(item.id),
						},
						{
							label: 'Настройка ИТ',
							visible: role != 'наблюдатель',
							handler: () => goToSettingInformation(item.id),
						},
						{
							label: 'Аудит подтверждений',
							visible: role != 'сотрудник' && role != 'наблюдатель',
							handler: () => goToControlPointAudit(item.id),
						},
					]"
					@image-click="goToLayout(item.id)"
					@edit="editLayout(item.id, index)"
				/>
			</div>
		</v-card>

		<DialogCreatingGroupIT
			:dialogCreatingGroupIT.sync="dialogCreatingGroupIT"
			:imageUrl="imageUrl"
			:children="children"
			:file="file"
			:title="title"
			:layouts_list="layouts_list"
			:saving="savingParentLayout"
			@saveParentLayout="saveParentLayout"
		/>

		<!-- imageUrl children file title -- props -->
		<v-dialog v-model="edit_layout_dialog" width="800">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: cardBackground }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					<v-col cols="6"> Редактирование лейаута: </v-col>
				</v-card-title>
				<v-card-text class="mt-10">
					<v-row>
						<v-col
							cols="6"
							outlined
							dense
							class="text-h7 font-weight-bold text-left"
						>
							Название линии:
						</v-col>
						<v-col>
							<v-text-field
								v-model="line_title"
								class="mt-3"
								background-color="grey lighten-5"
								dense
								outlined
							></v-text-field>
						</v-col>
					</v-row>
					<v-row>
						<v-col class="text-h7 font-weight-bold text-left">
							Изображение лейаута:
						</v-col>
						<v-col>
							<v-file-input
								v-model="file"
								outlined
								dense
								background-color="grey lighten-5"
								accept="image/*"
								@change="handleFileUpload()"
							/>
						</v-col>
					</v-row>
				</v-card-text>
				<v-divider></v-divider>
				<v-card-actions>
					<v-spacer></v-spacer>
					<v-btn color="red" text @click="edit_layout_dialog = false">
						Отмена
					</v-btn>
					<v-btn color="primary" text @click="completeEdirLayout()">
						Сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>

		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:successSnackbar="successSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>

<script>
import DialogCreatingGroupIT from "@/components/layoutsGroup/DialogCreatingGroupIT.vue"
import MessageSnackbar from "@/components/message/MessageSnackbar.vue"
import LayoutCard from "@/components/general-ui/LayoutCard.vue"
import PageHeader from "@/components/general-ui/PageHeader.vue"
import AddButton from "@/components/general-ui/AddButton.vue"
import {
	accentBackground,
	buttonBackground,
	cardBackground,
} from "@/constans/colors.js"
import { mapState } from "vuex"
import { baseUri } from "@/config/appEnv"

import { httpServer } from "@/api/httpClient"

export default {
	components: {
		MessageSnackbar,
		DialogCreatingGroupIT,
		LayoutCard,
		PageHeader,
		AddButton,
	},
	mixins: [],
	props: {},
	data() {
		return {
			messageSnackbar: "",
			successSnackbar: false,
			errorSnackbar: false,
			edit_layout_dialog: false,
			cardBackground,
			accentBackground,

			children_layouts: [],

			line_title: "",
			parent_layouts: [],
			save_id: "",
			save_index: 0,
			fullname: "",
			interface_number: 0,
			snackbar: false,
			image_name: "",
			error_message: "",
			buttonBackground, // переменная импортированна из constans/colors.js

			// переменные передаваемые props в компонент DialogCreatingGroupIT
			dialogCreatingGroupIT: false,
			savingParentLayout: false,
			layouts_list: [],
			children: [],
			title: "", // v-model переменная текстового поля названия лейаута
			file: null, // v-model переменная загрузки изображения лейаута
			imageUrl: "", // v-model переменная для установки URL изображения после его загрузки

			interfaceNumber: 3,
		}
	},
	computed: {
		...mapState("auth", ["role"]),
	},
	watch: {},
	mounted() {
		this.getParent_layouts()
		this.getLayoutList()
	},
	methods: {
		boardImageSrc(image) {
			const baseUrl = baseUri
			if (image.startsWith("http")) {
				return image
			}

			let filename

			if (!image.includes("/")) {
				filename = image
			} else {
				filename = image.includes("/images/")
					? image.split("/images/")[1]
					: image
			}

			return `${baseUrl}/api/files/images/layouts/${filename}?size=medium`
		},
		editLayout(id, index) {
			this.save_id = id
			this.save_index = index
			this.edit_layout_dialog = true
			const layout = this.parent_layouts.find(el => el.id === id)
			this.line_title = layout.title
		},

		saveParentLayout(file, title, children) {
			// this.parent_layouts.forEach((el, index) => {
			//   const preview = document.getElementById(`id${index}`);
			//   preview.innerHTML = "";
			// });

			if (this.savingParentLayout) return
			this.savingParentLayout = true

			let formData = new FormData()
			formData.append("file", file)

			httpServer
				.post("/andon/saveImageLayout", formData, {
					headers: {
						"Content-Type": "multipart/form-data",
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(res => {
					let image_name = res.data.file
					let dataTemp = {
						title: title,
						image: image_name,
						children_id: children,
					}

					return httpServer.post("/andon/SaveParentLayout", dataTemp, {
						headers: {
							Authorization: "Bearer " + localStorage.jwt,
						},
					})
				})
				.then(() => {
					this.getParent_layouts()

					// успех: очищаем поля и закрываем диалог
					this.title = ""
					this.file = ""
					this.imageUrl = ""
					this.children = []
					this.dialogCreatingGroupIT = false
					this.showMessage("Группа лейаутов сохранена", "success")
				})
				.catch(error => {
					// ошибка: диалог и введённые данные остаются, можно исправить и повторить
					const status = error.response && error.response.status
					const serverMessage = error.response && error.response.data && error.response.data.message
					this.showMessage(
						status === 400 && serverMessage
							? serverMessage
							: "Не удалось сохранить группу лейаутов. Попробуйте ещё раз",
						"error"
					)
					if (status === 400) this.getParent_layouts()
				})
				.finally(() => {
					this.savingParentLayout = false
				})
		},

		showMessage(text, type) {
			this.messageSnackbar = text
			this.successSnackbar = type === "success"
			this.errorSnackbar = type === "error"
			this.$nextTick(() => this.$refs.messageSnackbar.showMessageSnackbar())
		},

		completeEdirLayout() {
			// this.parent_layouts.forEach((el, index) => {
			//   const preview = document.getElementById(`id${index}`);
			//   preview.innerHTML = "";
			// });
			let formData = new FormData()
			formData.append("id", this.save_id)
			formData.append("title", this.line_title)
			formData.append("file", this.file)
			httpServer
				.post("/andon/updateParentLayout", formData, {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(() => {
					this.edit_layout_dialog = false
					this.file = ""
					this.getParent_layouts()
				})
				.catch(function () {
					console.log("FAILURE!!")
				})
		},
		handleFileUpload() {
			let reader = new FileReader()
			reader.addEventListener(
				"load",
				function () {
					this.imageUrl = reader.result
				}.bind(this),
				false
			)
			if (this.file) {
				if (/\.(jpe?g|png|gif)$/i.test(this.file.name)) {
					reader.readAsDataURL(this.file)
				}
			}
		},
		// getImage() {
		//   this.parent_layouts.forEach(async (layout, index) => {
		//     try {
		//       let sendImage = {
		//         value: layout.path,
		//       };

		//       const response = await httpServer.post("/andon/getImage", sendImage, {
		//         responseType: "arraybuffer",
		//       });

		//       const buffer = response.data;
		//       const bytes = new Uint8Array(buffer);
		//       const blob = new Blob([bytes.buffer]);
		//       const image = document.createElement("img");
		//       const reader = new FileReader();

		//       const preview = document.getElementById(`id${index}`);
		//       const style = document.createElement("style");
		//       style.innerHTML = `
		//           .layout-image-list1 {
		//             width: 100%;
		//             height: 200px;
		//           }
		//         `;
		//       document.head.appendChild(style);
		//       reader.addEventListener("load", (e) => {
		//         image.src = e.target.result;
		//         image.classList.add("layout-image-list1");
		//         preview.append(image);
		//       });

		//       reader.readAsDataURL(blob);
		//     } catch (error) {
		//       console.error("Error:", error);
		//     }
		//   });
		// },

		getLayoutList() {
			httpServer
				.get("/andon/getLayoutList", {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(response => {
					this.layouts_list = response.data
				})
				.catch(function () {
					console.log("FAILURE!!")
				})
		},
		getParent_layouts() {
			httpServer
				.get("/andon/getParent_layouts", {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(response => {
					this.parent_layouts = response.data
					// this.getImage();
				})
				.catch(function () {
					console.log("FAILURE!!")
				})
		},
		getChildren_layouts() {
			httpServer
				.post("/andon/getChildren_layouts", {
					headers: {
						Authorization: "Bearer " + localStorage.jwt,
					},
				})
				.then(response => {
					this.children_layouts = response.data
				})
				.catch(function () {
					console.log("FAILURE!!")
				})
		},
		goToLayout(id) {
			this.$router.push(`/LayoutsGroup/CustomChoosenLayout/${id}`)
		},
		goToControlPoints(id) {
			this.$router.push(`/LayoutsGroup/LayoutsGroupToList/${id}`)
		},
		goToSettingInformation(id) {
			this.$router.push(`/LayoutsGroup/SettingUpInformation/${id}`)
		},
		goToControlPointAudit(id) {
			this.$router.push(`/LayoutsGroup/ControlPointAudit/${id}`)
		},
	},
}
</script>

<style>
.preview-img {
	width: 1000px;
	height: 300px;
}

.hover-class:hover {
	cursor: pointer;
}

.hover-class {
	z-index: 2;
}

#layout {
	width: 100%;
	height: 100%;
}

.layout-image-main {
	position: absolute;
	width: 100%;
	height: 100%;
}

.cursot-pointer {
	cursor: pointer;
}
</style>
