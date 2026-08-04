<template>
	<v-row>
		<v-col cols="4"> Выберите иконку: </v-col>
		<v-spacer></v-spacer>
		<v-col>
			<v-img
				style="height: 25px; width: 25px"
				:style="{ background: block_image[0].color }"
				src="../../../public/icon-project/alert-circle.png"
				@click="choose_image('alert-circle', 0)"
			/>
		</v-col>
		<v-col>
			<v-img
				style="height: 25px; width: 25px"
				:style="{ background: block_image[1].color }"
				src="../../../public/icon-project/alert-box.png"
				@click="choose_image('alert-box', 1)"
			/>
		</v-col>
		<v-col>
			<v-img
				style="height: 25px; width: 25px"
				:style="{ background: block_image[2].color }"
				src="../../../public/icon-project/alert-octagon.png"
				@click="choose_image('alert-octagon', 2)"
			/>
		</v-col>
		<v-col>
			<v-img
				style="height: 25px; width: 25px"
				:style="{ background: block_image[3].color }"
				src="../../../public/icon-project/alert-decagram.png"
				@click="choose_image('alert-decagram', 3)"
			/>
		</v-col>
	</v-row>
</template>

<script>
export default {
	props: {
		block_image: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {}
	},
	methods: {
		choose_image(image, index) {
			this.$emit("choose_image", image, index)
		},
	},
}
</script>
