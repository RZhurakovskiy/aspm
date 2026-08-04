<template>
	<span :class="textColor">{{ message }}</span>
</template>

<script>
export default {
	props: {
		message: {
			type: String,
		},
		textColor: {
			type: String,
		},
	},
}
</script>
