<!-- SuccessSnackbar.vue -->
<template>
	<v-snackbar v-model="showSnackbar">
		<v-row class="d-flex align-center">
			<v-col cols="8" class="d-flex align-center">
				<span class="text-caption">
					{{ message }}
				</span>
				<img
					src="../../../public/icon-project/check-bold-custom-green.png"
					alt=""
					width="18"
					class="ml-4"
					v-if="successSnackbar"
				/>
				<img
					src="../../../public/icon-project/alert-circle-custom.png"
					alt=""
					width="18"
					class="ml-4"
					v-if="errorSnackbar"
				/>
			</v-col>

			<v-spacer></v-spacer>
			<v-col>
				<v-btn color="white" text @click="showSnackbar = false" x-small
					>Закрыть</v-btn
				>
			</v-col>
		</v-row>
	</v-snackbar>
</template>

<script>
export default {
	name: 'SuccessSnackbar',
	props: {
		message: {
			type: String,
		},
		successSnackbar: {
			type: Boolean,
			default: false,
		},
		errorSnackbar: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			showSnackbar: false,
		}
	},
	methods: {
		showMessageSnackbar() {
			this.showSnackbar = true
		},
	},
}
</script>
