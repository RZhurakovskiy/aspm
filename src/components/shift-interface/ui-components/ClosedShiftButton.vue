<template>
	<div>
		<v-btn color="#D1D1D1" @click="closedShift()">закрыть смену</v-btn>
	</div>
</template>
<script>
import { mapState } from 'vuex'
export default {
	props: {
		accentBackgroundColor: {
			type: String,
			default: true,
		},
	},
	methods: {
		closedShift() {
			this.$emit('closedShift')
		},
	},
	computed: {
		// // подсчет суммы простоев
		// totalSumDownTime() {
		//   const keysToSum = ["jc_model", "jc_version", "setup", "maitanence_dt", "another", "plan_dt", "ppr", "delvelopment_dt"];

		//   return this.totalQntTable.reduce((total, item) => {
		//     if (keysToSum.includes(item.keys[0]) && item.sum !== "-") {
		//       return total + item.sum;
		//     }
		//     return total;
		//   }, 0);
		// },
		// // Валидация кнопки
		// isButtonActive() {
		//   const findSumKey = (key) => {
		//     const item = this.totalQntTable.find((item) => item.keys[0] === key);
		//     return item && item.sum !== "-" ? parseFloat(item.sum) : 0;
		//   };

		//   const inSeries = findSumKey("in_series");
		//   const outSeries = findSumKey("out_series");
		//   const scrap = findSumKey("scrap");
		//   const workTime = findSumKey("work_time");
		//   const totalSumDownTime = this.totalSumDownTime;

		//   return (Number(inSeries) === outSeries + scrap) && (Number(this.shiftInformation.time_shift) === workTime + totalSumDownTime);
		// },

		// мапинг состояний из vuex
		...mapState({
			totalQntTable: state => state.totalQntTable.totalQntTable,
			shiftInformation: state => state.shiftInformation.shiftInformation,
		}),
	},
}
</script>
