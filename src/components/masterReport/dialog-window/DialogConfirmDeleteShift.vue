<template>
	<v-dialog width="600" v-model="isLocalDialogVisible" persistent>
		<v-card>
			<v-card-title
				style="background-color: #2d2d2d"
				class="text-subtitle-2 text-center white--text mb-6"
			>
				<v-col>
					<h3>Удалить смену?</h3>
				</v-col>
			</v-card-title>
			<v-card-text class="text-body-2 px-6">
				Удаление необратимо. Все модели, дефекты и простои смены будут удалены.
			</v-card-text>
			<v-card-actions class="d-flex justify-center pb-6">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					style="background-color: #718896"
					:disabled="loading"
					@click="closeDialog()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="ma-2 white--text"
					width="160px"
					:loading="loading"
					:disabled="loading"
					style="background-color: #2d2d2d"
					@click="acceptDelete()"
				>
					Удалить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
export default {
	props: {
		dialogVisible: {
			type: Boolean,
			required: true,
		},
		loading: {
			type: Boolean,
			default: false,
		},
	},
	computed: {
		isLocalDialogVisible: {
			get() {
				return this.dialogVisible
			},
			set(value) {
				this.$emit('update:dialogVisible', value)
			},
		},
	},
	methods: {
		closeDialog() {
			this.isLocalDialogVisible = false
		},
		acceptDelete() {
			this.$emit('acceptDelete')
		},
	},
}
</script>
