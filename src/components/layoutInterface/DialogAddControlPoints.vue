<template>
	<div>
		<v-dialog v-model="local_dialog" width="40%" :retain-focus="false">
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-left white--text mb-10"
				>
					Добавление новой контрольной точки
				</v-card-title>

				<v-card-text>
					<v-row dense>
						<v-col> Название контрольной точки: </v-col>
						<v-col>
							<v-text-field
								outlined
								dense
								v-model="local_controlpoints_titile"
								label="Название контрольной точки"
								:hint="hasTitle ? '' : 'Обязательное поле'"
								persistent-hint
							></v-text-field>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col> Производство: </v-col>
						<v-col>
							<v-autocomplete
								:items="production_list"
								item-text="production_title"
								item-value="production_id"
								v-model="localProductionId"
								outlined
								dense
								label="Производство"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col> Линия: </v-col>
						<v-col>
							<v-autocomplete
								:items="production_lines_list"
								item-text="line_title"
								item-value="id"
								v-model="localLineId"
								outlined
								dense
								label="Линия"
							></v-autocomplete>
						</v-col>
					</v-row>
					<v-row dense>
						<v-col> Участок: </v-col>
						<v-col>
							<v-autocomplete
								:items="production_areas_list"
								item-text="title"
								item-value="id"
								v-model="localAreaId"
								outlined
								dense
								label="Участок"
							></v-autocomplete>
						</v-col>
					</v-row>
					<!-- <IconsRow :block_image="block_image" @choose_image="choose_image" /> -->
				</v-card-text>

				<v-divider></v-divider>

				<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: buttonCanselBackground }"
						@click="local_dialog = false"
					>
						ОТМЕНА
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						:disabled="!hasTitle || saving"
						:loading="saving"
						@click="confirm_complete()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from "@/constans/colors.js"

import IconsRow from "@/components/layoutInterface/IconsRow.vue"
export default {
	props: {
		block_image: {
			type: Array,
			default: () => [],
		},
		production_list: {
			type: Array,
			default: () => [],
		},
		production_lines_list: {
			type: Array,
			default: () => [],
		},
		production_areas_list: {
			type: Array,
			default: () => [],
		},
		dialog: {
			type: Boolean,
			required: true,
		},
		control_point_title: {
			type: String,
			required: false,
		},
		production_id: {
			type: Number,
			required: false,
		},
		line_id: {
			type: Number,
			required: false,
		},
		area_id: {
			type: Number,
			required: false,
		},
		// идёт сохранение: кнопка блокируется и показывает загрузку
		saving: {
			type: Boolean,
			default: false,
		},
	},
	computed: {
		// название обязательно: без него создавалась точка с пустой шапкой
		hasTitle() {
			return Boolean(
				this.local_controlpoints_titile &&
					String(this.local_controlpoints_titile).trim()
			)
		},
	},
	components: {
		IconsRow,
	},
	data() {
		return {
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			local_controlpoints_titile: this.control_point_title,
			local_dialog: this.dialog,

			isButtonDisabled: false,

			localProductionId: this.production_id,
			localLineId: this.line_id,
			localAreaId: this.area_id,
		}
	},
	watch: {
		dialog(newVal) {
			this.local_dialog = newVal
		},
		local_dialog(newVal) {
			this.$emit("update:dialog", newVal)
		},

		control_point_title(newVal) {
			this.local_controlpoints_titile = newVal
		},
		local_controlpoints_titile(newVal) {
			this.$emit("update:control_point_title", newVal)
		},

		production_id(newVal) {
			this.localProductionId = newVal
		},
		localProductionId(newVal) {
			this.$emit("update:production_id", newVal)
		},

		line_id(newVal) {
			this.localLineId = newVal
		},
		localLineId(newVal) {
			this.$emit("update:line_id", newVal)
		},

		area_id(newVal) {
			this.localAreaId = newVal
		},
		localAreaId(newVal) {
			this.$emit("update:area_id", newVal)
		},
	},
	methods: {
		confirm_complete() {
			if (!this.hasTitle || this.saving) return
			this.$emit(
				"confirm_complete",
				String(this.local_controlpoints_titile).trim(),
				this.localAreaId
			)
		},
		choose_image(image, index) {
			this.$emit("choose_image", image, index)
		},
	},
}
</script>
