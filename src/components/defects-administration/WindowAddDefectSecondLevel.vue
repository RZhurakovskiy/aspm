<template>
	<BaseDialog
		:value="getStateWindowAddSecondLevelDefect"
		@input="onDialogInput"
		:width="500"
	>
		<template #header>
			<div>Добавление дефекта 2-го уровня</div>
		</template>

		<template #default>
			<div class="pa-4">
				<div class="text-left text-subtitle-2 font-weight-bold mb-2">
					<span>Дефект 1-го уровня: {{ getCurrentEditItem.title }}</span>
				</div>
				<v-text-field
					label="Название дефекта второго уровня"
					required
					class="text-caption"
					solo
					dense
					v-model="localDefectSecondLevelTitle"
					@keydown.enter="save"
				></v-text-field>
			</div>
		</template>

		<template #footer>
			<div class="d-flex justify-end pa-4">
				<v-btn
					class="white--text"
					style="background-color: #718896"
					@click="close"
				>
					Отмена
				</v-btn>
				<v-btn
					class="ml-2 white--text"
					style="background-color: #2d2d2d"
					@click="save"
					:disabled="!isFormValid"
				>
					Сохранить
				</v-btn>
			</div>
		</template>
	</BaseDialog>
</template>

<script>
import BaseDialog from '@/components/base-components/BaseDialog.vue'
import { mapActions, mapGetters } from 'vuex'

export default {
	name: 'WindowAddDefectSecondLevel',
	components: {
		BaseDialog,
	},
	data() {
		return {
			localDefectSecondLevelTitle: '',
		}
	},

	methods: {
		...mapActions('stateModalWindow', ['toggleModalAddSecondDefect']),
		onDialogInput(value) {
			if (!value) {
				this.close()
			}
		},
		close() {
			this.toggleModalAddSecondDefect()
			this.clearForm()
		},
		clearForm() {
			this.localDefectSecondLevelTitle = ''
		},
		async save() {
			if (!this.isFormValid) return

			try {
				const payload = {
					id1lvl: this.getCurrentEditItem.id,
					title: this.localDefectSecondLevelTitle,
				}
				this.$store.dispatch('systemLoader/updateProgress', 33)
				this.$store.dispatch('systemLoader/showLoader', {
					title: 'Добавление дефекта 2-го уровня',
					subtitle: 'Обработка запроса...',
					showProgress: true,
				})
				this.$store.dispatch('systemLoader/updateProgress', 57)
				await this.$store.dispatch(
					'addSecondLevelDefects/addSecondLevelDefects',
					payload
				)
				this.$store.dispatch('systemLoader/updateProgress', 80)
				this.$toast.success('Дефект успешно добавлен')
			} catch (error) {
				console.error('Ошибка при добавлении:', error)
				this.$toast.error('Ошибка при добавлении дефекта')
			} finally {
				const payloadFetchSecondLevelDefects = {
					id1lvl: this.getCurrentEditItem.id,
				}

				await this.$store.dispatch(
					'getSecondLevelDefects/fetchSecondLevelDefects',
					payloadFetchSecondLevelDefects
				)

				this.$store.dispatch('systemLoader/updateProgress', 100)

				this.$store.dispatch('systemLoader/hideLoader')
				this.close()
			}
		},
	},
	computed: {
		...mapGetters('stateModalWindow', [
			'getStateWindowAddSecondLevelDefect',
			'getCurrentEditItem',
			'getCurrentEditItemSecondLevelDefect',
		]),
		isFormValid() {
			return this.localDefectSecondLevelTitle.trim() !== ''
		},
	},
	watch: {
		getStateWindowAddSecondLevelDefect(newVal, oldVal) {
			if (oldVal && !newVal) {
				this.clearForm()
			}
		},
	},
}
</script>
