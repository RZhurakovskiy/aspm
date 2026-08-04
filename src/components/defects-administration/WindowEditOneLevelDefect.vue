<template>
	<BaseDialog :value="getStateWindowEditOneLevelDefect" @input="onDialogInput" :width="500">
		<template #header>
			<div>Редактирование дефекта первого уровня</div>
		</template>

		<template #default>
			<div class="pa-4">
				<v-text-field
					label="Название дефекта первого уровня"
					required
					class="text-caption"
					solo
					dense
					v-model="localTitle"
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
	name: 'WindowEditOneLevelDefect',
	components: {
		BaseDialog,
	},
	data() {
		return {
			localTitle: '',
		}
	},
	watch: {
		getStateWindowEditOneLevelDefect(value) {
			if (value) {
				this.localTitle = this.getCurrentEditItem.title
			}
		},
	},
	methods: {
		onDialogInput(value) {
			if (!value) {
				this.close()
			}
		},
		close() {
			this.$store.dispatch('stateModalWindow/toggleModalEditOneLevelDefect')
		},
		async save() {
			const payload = {
				id: this.getCurrentEditItem.id,
				title: this.localTitle,
			}
			try {
				this.$store.dispatch('systemLoader/showLoader', {
					title: 'Редактирование дефекта первого уровня',
					subtitle: 'Обработка запроса...',
					showProgress: true,
				})
				this.$store.dispatch('systemLoader/updateProgress', 20)

				await this.$store.dispatch(
					'editOneLevelDefect/fetchEditOneLevelDefect',
					payload
				)
				this.$store.dispatch('systemLoader/updateProgress', 60)

				await this.$store.dispatch('getOneLevelDefects/fetchDefectsOneLevel')

				this.$toast.success('Успешное редактирование дефекта первого уровня')
			} catch (error) {
				this.$toast.error('Ошибка при редактировании дефекта первого уровня')
			} finally {
				this.$store.dispatch('systemLoader/updateProgress', 100)
				this.close()
				this.$store.dispatch('systemLoader/hideLoader')
			}
		},
	},
	computed: {
		...mapGetters('stateModalWindow', [
			'getStateWindowEditOneLevelDefect',
			'getCurrentEditItem',
		]),
		isFormValid() {
			return this.localTitle.trim() !== ''
		},
	},
}
</script>
