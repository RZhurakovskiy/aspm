<template>
	<v-card
		class="ml-10 pl-10 pr-10 pt-2 card-with-scroll text-subtitle-2"
		height="400px"
	>
		<v-switch
			v-for="(label, index) in labelsTest"
			:key="label"
			v-model="switchStates[index]"
			@change="handleSwitchChange(index)"
			color="#D9C791"
		>
			<template v-slot:label>
				<span class="text-caption font-weight-bold">{{ label }}</span>
			</template>
		</v-switch>
	</v-card>
</template>

<script>
export default {
	name: 'CustomSwitch',
	props: {
		labelsTest: {
			type: Array,
			required: true,
		},
		switchStates: {
			type: Array,
			required: true,
		},
	},
	data() {
		return {
			selectedLabels: [],
		}
	},
	watch: {
		switchStates: {
			handler(newValues) {
				this.$emit('update:switchStates', newValues)
			},
			deep: false,
		},
	},
	methods: {
		handleSwitchChange(index) {
			const label = this.labelsTest[index]
			const isSwitchedOn = this.switchStates[index]

			if (!isSwitchedOn) {
				if (!this.selectedLabels.includes(label)) {
					this.selectedLabels.push(label)
				}
			} else {
				const index = this.selectedLabels.indexOf(label)
				this.selectedLabels.splice(index, 1)
			}

			this.$emit('update:selectedLabels', this.selectedLabels)
		},
	},
}
</script>

<style scoped>
.cursor-pointer {
	cursor: pointer;
}
.card-with-scroll {
	overflow-y: auto;
}
</style>
