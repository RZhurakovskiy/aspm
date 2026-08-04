<template>
	<v-dialog width="600" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				style="background-color: #2d2d2d"
				class="text-subtitle-2 text-center white--text mb-10"
			>
				<v-col>
					<h3>Вы хотите удалить модель?</h3>
				</v-col>
			</v-card-title>
			<v-card-text class="mt-10"> </v-card-text>
			<v-card-actions class="d-flex justify-center">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					style="background-color: #718896"
					@click="closeDialog()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="ma-2 white--text"
					:loading="isLoading"
					:disabled="isLoading"
					style="background-color: #2d2d2d"
					@click="acceptDelete()"
				>
					Подтвердить
					<template v-slot:loader>
						<span>Ожидайте...</span>
					</template>
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import { mapState } from 'vuex'
export default {
	props: {
		dialogConrimModel: {
			type: Boolean,
			required: true,
		},
	},
	data() {
		return {
			isExpectation: false,
		}
	},
	computed: {
		isLocalDialogVisible: {
			get() {
				return this.dialogConrimModel
			},
			set(value) {
				this.$emit('update:dialogConrimModel', value)
			},
		},
		...mapState('deleteModel', ['isLoading']),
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
