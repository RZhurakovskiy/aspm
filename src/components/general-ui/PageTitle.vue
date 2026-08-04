<template>
	<div
		style="
			background-color: #2d2d2d;
			width: 100%;
			color: #fff;
			text-align: start;
			padding-left: 1rem;
			border-radius: 5px;
		"
		class="text-subtitle-1"
	>
		{{ title }}
	</div>
</template>

<script>
export default {
	props: {
		title: {
			type: String,
		},
	},
}
</script>
