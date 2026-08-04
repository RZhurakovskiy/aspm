<template>
	<v-dialog v-model="localIsShowDialog" max-width="500">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-10 d-flex justify-center"
			>
				Пересмотр записи: {{ selectedItem }}
			</v-card-title>
			<v-card-text>
				<v-form class="mt-10">
					<v-row>
						<v-spacer></v-spacer>
						<v-col cols="4">
							<span>Кол-во продукции:</span>
						</v-col>
						<v-col cols="5">
							<v-text-field
								v-model="localQntGlass"
								type="number"
								outlined
								dense
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row>
						<v-spacer></v-spacer>
						<v-col cols="4">
							<span>Кол-во брака:</span>
						</v-col>
						<v-col cols="5">
							<v-text-field
								v-model="localQntDefects"
								type="number"
								outlined
								dense
							></v-text-field>
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
					<v-row>
						<v-spacer></v-spacer>
						<v-col cols="4">
							<span>Дата пересмотра:</span>
						</v-col>
						<v-col cols="5">
							<CalendarLine v-model="localDate" />
						</v-col>
						<v-spacer></v-spacer>
					</v-row>
				</v-form>
			</v-card-text>
			<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeDialog()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import CalendarLine from "@/components/CalendarLine.vue"
export default {
	components: {
		CalendarLine,
	},
	props: {
		isShowDialog: {
			type: Boolean,
			required: true,
		},
		selectedItem: {
			type: String,
		},
		accentBackground: {
			type: String,
		},
		buttonCanselBackground: {
			type: String,
		},
		accentBackgroundColor: {
			type: String,
		},
		date: {
			type: Object,
		},
		qntGlass: {
			type: Number,
		},
		qntDefects: {
			type: Number,
		},
	},
	data() {
		return {
			localIsShowDialog: this.isShowDialog,
			localQntGlass: this.qntGlass,
			localQntDefects: this.qntDefects,
			localDate: this.date,
		}
	},
	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		isShowDialog(newVal) {
			this.localIsShowDialog = newVal
		},
		localIsShowDialog(newVal) {
			this.$emit("update:isShowDialog", newVal)
		},

		localQntGlass(newVal) {
			this.$emit("update:qntGlass", newVal)
		},
		localQntDefects(newVal) {
			this.$emit("update:qntDefects", newVal)
		},
		localDate(newVal) {
			this.$emit("update:localDate", newVal)
		},
	},
	methods: {
		closeDialog() {
			this.$emit("closeDialog")
		},
	},
}
</script>
