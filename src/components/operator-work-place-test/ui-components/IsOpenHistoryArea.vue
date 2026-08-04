<template>
	<div>
		<v-btn
			class="white--text"
			:style="{ backgroundColor: accentBackgroundColor }"
			@click="showDialogActions()"
			>действия</v-btn
		>
	</div>
</template>
<script>
export default {
	props: {
		accentBackgroundColor: {
			type: String,
			required: true,
		},
	},
	data() {
		return {}
	},

	methods: {
		showDialogActions() {
			this.$emit('showDialogActions')
		},
	},
}
</script>
