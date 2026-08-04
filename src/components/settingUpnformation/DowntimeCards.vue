<template>
	<v-col cols="3">
		<v-card
			color="#D1D1D1"
			class="text-center elevation-4 pl-2 pr-2 d-flex align-center"
			min-height="80"
			width="320px"
		>
			<v-row dense>
				<v-col cols="6" class="text-left text-caption pl-2 text-uppercase">{{
					downtime.title
				}}</v-col>
				<v-spacer></v-spacer>
				<v-col cols="2">
					<v-img
						class="cursor-pointer"
						width="25"
						title="Удалить тип простоя"
						src="../../../public/icon-project/delete-custom.png"
						@click="deleteDowntime(downtime.id)"
					></v-img>
				</v-col>
			</v-row>
		</v-card>
	</v-col>
</template>

<script>
export default {
	props: {
		downtime: {
			type: Object,
			default: () => ({}),
		},
	},
	data() {
		return {}
	},
	methods: {
		deleteDowntime(id) {
			this.$emit('deleteDowntime', id)
		},
	},
	components: {},
}
</script>
