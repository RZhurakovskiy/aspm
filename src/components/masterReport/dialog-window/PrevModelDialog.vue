<template>
	<v-dialog v-model="dialogModel" max-width="800px">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-center white--text mb-5"
				>У вас есть модели из предыдущей смены</v-card-title
			>
			<v-card-text>
				<v-container
					v-if="previosModelShift && previosModelShift.length > 0"
					class="pa-0"
				>
					<!-- Заголовок с информацией о выбранных моделях -->
					<v-row class="mb-3">
						<v-col cols="12">
							<div class="text-center">
								<v-chip
									color="#718896"
									class="white--text mr-2"
									@click="selectAll"
								>
									Выбрать все
								</v-chip>
								<v-chip
									color="#2D2D2D"
									class="white--text"
									@click="deselectAll"
								>
									Снять выбор
								</v-chip>
							</div>
							<div class="text-center mt-2">
								<v-chip color="#d2d2d2">
									Выбрано: {{ selectedItems.length }} из
									{{ previosModelShift.length }}
								</v-chip>
							</div>
						</v-col>
					</v-row>

					<v-row>
						<v-col
							v-for="item in previosModelShift"
							:key="item.id"
							cols="12"
							sm="6"
							md="4"
							class="pa-2"
						>
							<v-card
								elevation="2"
								class="fill-height"
								:class="{ 'selected-model': isItemSelected(item.id) }"
							>
								<v-card-text class="pa-3">
									<div class="text-center mb-2">
										<v-checkbox
											v-model="selectedItems"
											:value="item.id"
											color="primary"
											hide-details
											class="ma-0 pa-0"
										></v-checkbox>
									</div>
									<div class="subtitle-1 font-weight-bold text-center mb-2">
										{{ item.article }}
									</div>
									<div class="body-2 text-center">
										{{ item.model }}
									</div>
								</v-card-text>
							</v-card>
						</v-col>
					</v-row>
				</v-container>
				<v-container v-else class="pa-0">
					<v-row>
						<v-col cols="12">
							<p class="text-center grey--text">
								Нет данных о предыдущей модели
							</p>
						</v-col>
					</v-row>
				</v-container>
			</v-card-text>
			<v-card-actions class="pa-4">
				<v-spacer></v-spacer>
				<v-btn
					@click="closeDialog"
					class="white--text"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					>Не переносить</v-btn
				>
				<v-btn
					class="white--text ml-2"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					@click="transferItems"
					:disabled="isSaveDisabled"
				>
					Перенести ({{ selectedItems.length }})
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script setup>
import {
	accentBackground,
	buttonCanselBackground,
	cardBackground,
} from "@/constans/colors.js"
import { computed, ref, watch } from "vue"

const props = defineProps({
	isShowDialogPrevModel: Boolean,
	previosModelShift: Array,
})

const emit = defineEmits([
	"update:isShowDialogPrevModel",
	"transfer-model",
	"close-dialog",
])

const selectedItems = ref([])

const dialogModel = computed({
	get() {
		return props.isShowDialogPrevModel
	},
	set(value) {
		emit("update:isShowDialogPrevModel", value)
	},
})

const isSaveDisabled = computed(() => {
	return selectedItems.value.length === 0
})

// Инициализация выбранных элементов при открытии диалога
const initializeSelectedItems = () => {
	if (props.previosModelShift && props.previosModelShift.length > 0) {
		// Изначально выбираем все модели
		selectedItems.value = props.previosModelShift.map(item => item.id)
	}
}

// Выбрать все модели
const selectAll = () => {
	if (props.previosModelShift) {
		selectedItems.value = props.previosModelShift.map(item => item.id)
	}
}

// Снять выбор со всех моделей
const deselectAll = () => {
	selectedItems.value = []
}

// Проверить, выбрана ли модель
const isItemSelected = itemId => {
	return selectedItems.value.includes(itemId)
}

// Следим за изменениями в диалоге
watch(
	() => props.isShowDialogPrevModel,
	newValue => {
		if (newValue) {
			initializeSelectedItems()
		}
	}
)

const closeDialog = () => {
	emit("close-dialog")
	dialogModel.value = false
	selectedItems.value = []
}

const transferItems = () => {
	// Передаем только выбранные модели
	emit("transfer-model", selectedItems.value)
	closeDialog()
}
</script>

<style scoped>
.v-card {
	height: 100%;
}

.selected-model {
	border: 2px solid #1976d2 !important;
	background-color: #f3f8ff !important;
}

.v-chip {
	cursor: pointer;
}

.v-chip:hover {
	opacity: 0.8;
}
</style>
