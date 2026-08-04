<template>
	<BaseDialog :value="getStateWindowAdd" @input="onDialogInput" :width="500">
		<template #header>
			<div>Добавление дефекта первого уровня</div>
		</template>

		<template #default>
			<div class="pa-4">
				<v-text-field
					label="Название дефекта первого уровня"
					placeholder="Введите название дефекта первого уровня"
					required
					class="text-caption"
					solo
					dense
					v-model="localDefectOneLevel"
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
import { mapGetters } from 'vuex'

export default {
	name: 'WindowAddDefect',
	components: {
		BaseDialog,
	},
	data() {
		return {
			localDefectOneLevel: '',
		}
	},
	methods: {
		onDialogInput(value) {
			if (!value) {
				this.close()
			}
		},
		close() {
			this.$store.dispatch('stateModalWindow/toggleModalAdd')
			this.resetLocalForm()
		},
		async save() {
			try {
				this.$store.dispatch('systemLoader/showLoader', {
					title: 'Сохранение данных дефекта первого уровня',
					subtitle: 'Обработка запроса...',
					showProgress: true,
				})

				this.$store.dispatch('systemLoader/updateProgress', 20)
				// потом удалю
				await new Promise(resolve => setTimeout(resolve, 300))

				this.$store.dispatch('systemLoader/updateProgress', 30)
				// потом удалю
				await new Promise(resolve => setTimeout(resolve, 100))

				this.$store.dispatch(
					'addOneLevelDefects/fetchAddOneLevelDefects',
					this.localDefectOneLevel
				)

				this.close()

				this.$store.dispatch('systemLoader/updateProgress', 55)
				// потом удалю
				await new Promise(resolve => setTimeout(resolve, 200))

				this.$store.dispatch('stateModalWindow/clearCurrentEditItemAndClose')

				this.$store.dispatch('systemLoader/updateProgress', 79)
				// потом удалю
				await new Promise(resolve => setTimeout(resolve, 200))

				this.$store.dispatch('getOneLevelDefects/fetchDefectsOneLevel')

				this.$toast.success('Успешное сохранение дефекта первого уровня')
			} catch (error) {
				this.$toast.error('Ошибка сохранения дефекта первого уровня')
			} finally {
				this.$store.dispatch('systemLoader/updateProgress', 100)
				// потом удалю
				await new Promise(resolve => setTimeout(resolve, 200))
				this.$store.dispatch('systemLoader/hideLoader')
			}
		},
		resetLocalForm() {
			this.localDefectOneLevel = ''
		},
	},
	computed: {
		...mapGetters('stateModalWindow', ['getStateWindowAdd']),
		isFormValid() {
			return this.localDefectOneLevel.trim() !== ''
		},
	},
	watch: {
		getStateWindowAdd(isOpen) {
			if (!isOpen) {
				this.resetLocalForm()
			}
		},
	},
}
</script>
