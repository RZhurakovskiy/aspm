<template>
	<div class="d-flex">
		<v-btn
			:style="{ backgroundColor: accentBackground }"
			class="white--text mr-2"
			:class="{ 'mg-btn andon-control': $andonMgc }"
			@click="isDialogOpen()"
			:disabled="!status"
		>
			открыть смену
		</v-btn>
		<v-btn
			:style="{ backgroundColor: accentBackground }"
			class="white--text"
			:class="{ 'mg-btn andon-control': $andonMgc }"
			@click="isDialogShiftOpen()"
			v-if="!status"
		>
			показать открытые смены
		</v-btn>
	</div>
</template>

<script>
import { accentBackground } from '@/constans/colors.js'
import { mapState } from 'vuex'
export default {
	props: {
		isOpenShiftButton: Boolean,
		flagManyArticleDowntime: Boolean,
	},
	data() {
		return {
			accentBackground,
		}
	},
	methods: {
		isDialogOpen() {
			this.$emit('isOpenNewShift')
		},
		isDialogShiftOpen() {
			this.$emit('isDialogShiftOpen')
		},
	},

	computed: {
		...mapState('statusArrayShiftBatch', ['status']),
	},
}
</script>
