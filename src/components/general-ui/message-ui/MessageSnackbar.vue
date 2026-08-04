<template>
	<v-snackbar
		v-model="localShowSnackbar"
		bottom
		right
		elevation="2"
		timeout="3000"
		:color="backgroundSnackbarMessage"
	>
		{{ textSnackbarMessage }}
	</v-snackbar>
</template>

<script>
export default {
	props: {
		showSnackbar: {
			type: Boolean,
			required: true,
		},
		backgroundSnackbarMessage: {
			type: String,
			required: true,
		},
		textSnackbarMessage: {
			type: String,
			required: true,
		},
	},
	data() {
		return {
			localShowSnackbar: this.showSnackbar,
		}
	},
	watch: {
		showSnackbar(newVal) {
			this.localShowSnackbar = newVal
		},
		localShowSnackbar(newVal) {
			this.$emit('update:showSnackbar', newVal)
		},
	},
}
</script>
