<template>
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
			<v-card-actions>
				<v-spacer></v-spacer>
				<v-btn color="red" text @click="edit_layout_dialog = false">
					Отмена
				</v-btn>
				<v-btn
					:disabled="isButtonValid"
					color="primary"
					text
					@click="completeEdirLayout()"
				>
					Сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
export default {
	data() {
		return {}
	},
}
</script>
