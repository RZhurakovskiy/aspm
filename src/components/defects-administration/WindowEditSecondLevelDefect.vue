<template>
	<BaseDialog :value="getStateWindowEdit" @input="onDialogInput" :width="500">
		<template #header>
			<div>Редактирование дефекта второго уровня</div>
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
					v-model="localDefectOneLevelTitle"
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
	name: 'WindowEditSecondLevelDefect',
	components: {
		BaseDialog,
	},
	data() {
		return {
			localDefectOneLevelTitle: '',
		}
	},
	watch: {
		getStateWindowEdit(value) {
			if (value) {
				this.localDefectOneLevelTitle =
					this.getCurrentEditItemSecondLevelDefect.title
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
			this.toggleModalEdit()
		},
		async save() {
			const payload = {
				id: this.getCurrentEditItemSecondLevelDefect.id,
				title: this.localDefectOneLevelTitle,
			}
			try {
				this.$store.dispatch('systemLoader/showLoader', {
					title: 'Редактирование данных дефекта',
					subtitle: 'Обработка запроса...',
					showProgress: true,
				})
				this.$store.dispatch('systemLoader/updateProgress', 20)

				await this.$store.dispatch(
					'editSecondLevelDefects/fetchEditSecondLevelDefects',
					payload
				)
				this.$store.dispatch('systemLoader/updateProgress', 47)

				// await this.$store.dispatch('getOneLevelDefects/fetchDefectsOneLevel')

				// this.$store.dispatch('systemLoader/updateProgress', 78)

				this.$toast.success('Успешное редактирование данных дефекта:')
			} catch (error) {
				this.$toast.error('Ошибка при редактировании данных дефекта:')
			} finally {
				const payloadFetchSecondLevelDefects = {
					id1lvl: this.getCurrentEditItem.id,
				}

				await this.$store.dispatch(
					'getSecondLevelDefects/fetchSecondLevelDefects',
					payloadFetchSecondLevelDefects
				)
				this.$store.dispatch('systemLoader/updateProgress', 100)
				this.close()
				this.$store.dispatch('systemLoader/hideLoader')
			}
		},

		...mapActions('stateModalWindow', ['toggleModalEdit']),
	},
	computed: {
		...mapGetters('stateModalWindow', [
			'getStateWindowEdit',
			'getCurrentEditItem',
			'getCurrentEditItemSecondLevelDefect',
		]),
		isFormValid() {
			return this.localDefectOneLevelTitle.trim() !== ''
		},
	},
}
</script>
