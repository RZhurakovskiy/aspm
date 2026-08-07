<template>
	<div class="text-subtitle-2">
		<v-row dense>
			<v-col class="text-uppercase mt-2">
				<div class="pa-3">
					<PageHeader title="Перечень информационных табло" />

					<EmptyState message="Список пуст" v-if="!children.length" />

					<div class="cards-grid">
						<LayoutCard
							v-for="(item, index) in children"
							:key="index"
							:image-src="boardImageSrc(item.image)"
							:title="item.title"
							:actions="[
								{
									label: 'Информационное табло',
									visible: role != 'сотрудник',
									handler: () => goToLayout(item.id),
								},
								{
									label: 'точки контроля',
									visible: role != 'сотрудник' && role != 'наблюдатель',
									handler: () => goToControlPoints(item.id),
								},
								{
									label: 'Рабочее место',
									visible: role != 'наблюдатель',
									handler: () => goToWorkAreas(item.id),
								},
							]"
							@image-click="goToLayout(item.id)"
							@edit="editLayout(item.id, index)"
						/>
					</div>
				</div>
			</v-col>
		</v-row>

		<v-dialog v-model="edit_layout_dialog" width="600">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-3"
				>
					<v-row>
						<v-col> Редактирование лейаута: </v-col>
					</v-row>
				</v-card-title>
				<v-card-text class="mt-10">
					<v-row>
						<v-col cols="6" class="text-h7 font-weight-bold text-left">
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
							Изображение лэйаута:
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

				<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="edit_layout_dialog = false"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="completeEdirLayout()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
		<v-snackbar v-model="snackbar">
			{{ error_message }}

			<v-btn color="pink" text @click="snackbar = false"> Close </v-btn>
		</v-snackbar>
	</div>
</template>
W

<script>
import EmptyState from '@/components/general-ui/EmptyState.vue'
import LayoutCard from '@/components/general-ui/LayoutCard.vue'
import PageHeader from '@/components/general-ui/PageHeader.vue'

import { httpServer } from '@/api/httpClient'
import { baseUri } from '@/config/appEnv'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'

export default {
	components: {
		EmptyState,
		LayoutCard,
		PageHeader,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			isButtonDisabled: false,
			edit_layout_dialog: false,
			line_title: '',
			file: '',
			children: [],
			save_id: '',
			save_index: 0,
			layouts_list: [],
			interfaces: [],

			interface_number: 0,
			snackbar: false,
			error_message: '',

			interfaceNumber: 3,
		}
	},
	mounted() {
		this.getChildren_layouts()
	},

	methods: {
		boardImageSrc(image) {
			const baseUrl = baseUri
			if (image.startsWith('http')) {
				return image
			}

			let filename

			if (!image.includes('/')) {
				filename = image
			} else {
				filename = image.includes('/images/')
					? image.split('/images/')[1]
					: image
			}

			return `${baseUrl}/api/files/images/layouts/${filename}?size=medium`
		},
		editLayout(id, index) {
			this.save_id = id
			this.save_index = index
			this.edit_layout_dialog = true
			const layout = this.layouts_list.find(el => el.id === id)
			this.line_title = layout.title
		},
		handleFileUpload() {
			let reader = new FileReader()
			reader.addEventListener(
				'load',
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
		completeEdirLayout() {
			this.layouts_list.forEach((el, index) => {
				const preview = document.getElementById(`id${index}`)
				preview.innerHTML = ''
			})

			let formData = new FormData()
			formData.append('id', this.save_id)
			formData.append('title', this.line_title)
			formData.append('file', this.file)
			httpServer
				.post('/andon/updateNewLayout', formData, {
					headers: {
						Authorization: 'Bearer ' + localStorage.jwt,
					},
				})
				.then(() => {
					this.getLayoutList()
					this.edit_layout_dialog = false
					this.file = ''
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},

		getChildren_layouts() {
			httpServer
				.post(
					'/andon/getChildren_layouts',
					{ parent_id: this.$route.params.id },
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.children = response.data
					this.getImage()
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		// getImage() {
		//   console.log(this.children);
		//   this.children.forEach(async (layout, index) => {
		//     try {
		//       let sendImage = {
		//         value: layout.image,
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
		//         .layout-image-list {
		//           width: 100%;
		//           height: 200px;
		//         }
		//       `;
		//       document.head.appendChild(style);

		//       reader.addEventListener("load", (e) => {
		//         image.src = e.target.result;
		//         image.classList.add("layout-image-list");
		//         preview.append(image);
		//       });

		//       reader.readAsDataURL(blob);
		//     } catch (error) {
		//       console.error("Error:", error);
		//     }
		//   });
		// },
		// Проверка прав доступа к интерфейсу. Происходит сверка номера интерфейса и id пользователя
		// При успешной проверке прав переход на следующий интерфейс. Иначе всплывающее окно с ошибкой.

		goToControlPoints(id) {
			this.$router.push(`/LayoutsList/ControlPoints/${id}`)
		},
		goToLayout(id) {
			this.$router.push(`/LayoutsList/ChoosenLayout/${id}`)
		},
		goToWorkAreas(id) {
			this.$store.dispatch('updateCurrentId', id)
			this.$router.push(`/LayoutsList/WorkPlaceList/${id}`)
		},
	},

	computed: {
		getId() {
			return this.$route.params.id
		},
	},
}
</script>

<style>
.cursot-pointer {
	cursor: pointer;
}
</style>
