<template>
	<div class="text-subtitle-2">
		<v-row dense>
			<v-col class="text-uppercase mt-2">
				<div class="pa-3">
					<v-row dense>
						<v-col cols="1">
							<v-btn class="text-caption" text @click="$router.go(-1)">
								&lt; &lt; вернуться</v-btn
							>
						</v-col>
						<v-col cols="11" class="text-left pl-10 pt-2">
							<v-sheet
								class="white--text elevation-2 pl-2 mb-5"
								color="#2D2D2D"
								rounded="lg"
							>
								<h4>Перечень информационных табло</h4>
							</v-sheet>
						</v-col>
					</v-row>

					<v-btn
						v-if="role != 'сотрудник' && role != 'наблюдатель'"
						@click="isAddLayoutDialogOpen = true"
						text
						class="d-flex align-content-space-around ml-auto mb-5"
					>
						<span>Добавить лейаут</span>
						<v-img
							src="../../../public/icon-project/add-downtime-icon.svg"
							width="25"
							class="ml-5"
						></v-img>
					</v-btn>

					<PageMessage
						message="Список пуст"
						class="red--text font-weight-bold"
						v-if="!children.length"
					/>

					<div
						style="
							display: grid;
							grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
							gap: 10px;
							justify-content: center;
						"
					>
						<v-card
							width="265"
							rounded="lg"
							class="mb-3 ma-2"
							v-for="(item, index) in children"
							:key="index"
						>
							<v-sheet color="#D5CABB" class="pa-2 pb-0 elevation-2">
								<v-img
									:src="boardImageSrc(item.image)"
									style="border-radius: 20px; height: 200px"
									:id="'id' + index"
									class="text-left"
									@click="goToLayout(item.id)"
								></v-img>
							</v-sheet>

							<v-sheet
								height="40"
								class="font-weight-bold pt-4 text-subtitle-1 d-flex align-center pr-3 pl-5 pb-5"
							>
								<div
									class="d-flex flex-grow-1 justify-space-between align-center"
								>
									<span class="mx-auto">{{ item.title }}</span>

									<div>
										<v-img
											class="cursot-pointer"
											width="25"
											height="25"
											@click="editLayout(item.id, index)"
											src="../../../public/mgc/icons/square-edit-outline.png"
										></v-img>
									</div>
								</div>
							</v-sheet>

							<v-card
								:id="'id' + index"
								class="text-left"
								@click="goToLayout(item.id)"
							>
							</v-card>
							<v-row dense v-if="role != 'сотрудник'">
								<v-col class="px-4">
									<v-btn
										small
										width="100%"
										color="#718896"
										class="white--text mb-1"
										@click="goToLayout(item.id)"
										>Информационное табло</v-btn
									>
								</v-col>
							</v-row>
							<v-row dense v-if="role != 'сотрудник' && role != 'наблюдатель'">
								<v-col class="px-4">
									<v-btn
										v-if="role != 'сотрудник' && role != 'наблюдатель'"
										small
										width="100%"
										color="#718896"
										class="white--text mb-1"
										@click="goToControlPoints(item.id)"
										>точки контроля</v-btn
									>
								</v-col>
							</v-row>
							<v-row dense v-if="role != 'наблюдатель'" class="pb-3">
								<v-col class="px-4">
									<v-btn
										v-if="role != 'наблюдатель'"
										small
										width="100%"
										color="#718896"
										class="white--text"
										@click="goToWorkAreas(item.id)"
										>Рабочее место</v-btn
									>
								</v-col>
							</v-row>
						</v-card>
					</div>
				</div>
			</v-col>
		</v-row>

		<AddLayoutToGroupDialog
			:dialogVisible.sync="isAddLayoutDialogOpen"
			:parentLayoutId="$route.params.id"
			:availableLayouts="availableLayouts"
			@attached="getChildren_layouts"
		/>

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
import PageMessage from '@/components/general-ui/PageMessage.vue'
import AddLayoutToGroupDialog from '@/components/layoutsGroup/AddLayoutToGroupDialog.vue'

import { httpServer } from '@/api/httpClient'
import { baseUri } from '@/config/appEnv'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
import { mapState } from 'vuex'

export default {
	components: {
		PageMessage,
		AddLayoutToGroupDialog,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			isButtonDisabled: false,
			edit_layout_dialog: false,
			isAddLayoutDialogOpen: false,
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
		this.getLayoutList()
	},
	methods: {
		/**
		 * Подгружает все обычные лейауты в системе - источник для автокомплита «выбрать
		 * существующий» в AddLayoutToGroupDialog.vue. Заодно чинит уже существовавший баг:
		 * editLayout() ниже читает this.layouts_list, но раньше этот массив никогда не
		 * заполнялся.
		 * @returns {void}
		 */
		getLayoutList() {
			httpServer
				.get('/andon/getLayoutList')
				.then(response => {
					this.layouts_list = response.data
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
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
		...mapState('auth', ['role']),

		getId() {
			return this.$route.params.id
		},

		/**
		 * Обычные лейауты, ещё не привязанные к этой группе - варианты для выбора в
		 * AddLayoutToGroupDialog.vue.
		 * @returns {Array<Object>}
		 */
		availableLayouts() {
			const attachedIds = new Set(this.children.map(child => child.id))
			return this.layouts_list.filter(layout => !attachedIds.has(layout.id))
		},
	},
}
</script>

<style>
.cursot-pointer {
	cursor: pointer;
}
</style>
