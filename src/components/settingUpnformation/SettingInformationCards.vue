<template>
	<div>
		<v-card class="card mt-5">
			<div class="card-row">
				<div class="card-title__item">
					<div
						class="card-row__title"
						:style="{ backgroundColor: accentBackground }"
					>
						{{ point.title }}
					</div>

					<div class="card-row__switch">
						<span class="text-caption" v-if="point.switch_value === true"
							>ВКЛ.</span
						>
						<span class="text-caption" v-if="point.switch_value == false"
							>ВЫКЛ.</span
						>
						<v-switch
							color="#A79B64"
							@click="switchValueToggle(point.id, point.status)"
							v-model="point.switch_value"
						></v-switch>
					</div>
				</div>

				<div class="pa-2 d-flex align-center">
					<v-img
						src="../../../public/icon-project/downtime-types-icon.svg"
						width="25"
						class="cursor-pointer mr-5"
						title="Типы простоев"
						@click="getProblemParent(point.id)"
					></v-img>

					<v-img
						src="../../../public/icon-project/alert-plus-custom.png"
						width="25"
						class="cursor-pointer"
						title="Добавить простой"
						@click="editProblemDialog(point.area_id, point.id)"
					></v-img>
				</div>

				<div class="card-row__groop-btns">
					<v-img
						src="../../../public/icon-project/delete-custom.png"
						width="25"
						class="cursor-pointer"
						title="Удалить"
						@click="deletePoint(point.id)"
					></v-img>
				</div>
			</div>

			<v-alert class="pa-5 ml-3 mb-2" v-if="point.show_card_downtime === true">
				<v-row dense>
					<DowntimeCards
						v-for="downtime in down_time_list"
						:key="downtime.id"
						:downtime="downtime"
						@deleteDowntime="deleteDowntime"
					/>
				</v-row>
			</v-alert>

			<AddDowntime
				:dialogVisible.sync="isDialogOpen"
				:downtime_list.sync="downtime_list"
				:selectedItems.sync="selectedItems"
				:layout_id.sync="layout_id"
				@saveProblem="saveProblem"
			/>
		</v-card>
		<MessageSnackbar
			ref="messageSnackbar"
			:message="messageSnackbar"
			:successSnackbar="successSnackbar"
			:errorSnackbar="errorSnackbar"
		/>
	</div>
</template>

<script>
import { httpServer } from '@/api/httpClient'
import MessageSnackbar from '@/components/message/MessageSnackbar.vue'
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
	switchBackground,
} from '@/constans/colors.js'
import AddDowntime from './AddDowntime'
import DowntimeCards from './DowntimeCards.vue'
export default {
	components: {
		DowntimeCards,
		AddDowntime,
		MessageSnackbar,
	},
	props: {
		point: {
			type: Object,
			default: () => ({}),
		},
		down_time_list: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			save_point_id: 0,
			save_id: 0,
			messageSnackbar: '',
			successSnackbar: false,
			errorSnackbar: false,

			// переменные передаваемые через props в компонент AddDowntime
			isDialogOpen: false,
			downtime_list: [],
			selectedItems: [],
			local_down_time_list: this.down_time_list,
			layout_id: 0,

			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
			switchBackground,
		}
	},
	mounted() {},
	methods: {
		getProblemParent(id) {
			this.$emit('getProblemParent', id)
		},

		switchValueToggle(id, status) {
			this.$emit('toggleStatus', id, status)
		},
		deletePoint(id) {
			this.$emit('deletePoints', id)
		},

		completeAddControlPoints() {
			this.$emit('completeAddControlPoints')
		},
		closeAddControlPoints() {
			this.$emit('closeAddControlPoints')
		},
		closeDialog() {
			this.$emit('closeDialog')
		},

		// временная функция. Также возможна передача функции editProblemDialog через $emit в родительский компонент SettingUpInformation
		loclalGetProblemParent() {
			httpServer
				.post(
					'/andon/get_problem_parent',
					{
						area_id: this.save_point_id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.local_down_time_list = response.data
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		editProblemDialog(id, point_id) {
			this.isDialogOpen = true
			this.save_point_id = point_id
			this.loclalGetProblemParent(point_id)
			httpServer
				.post(
					'/andon/getProblemListByArea',
					{
						point_id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(response => {
					this.downtime_list = response.data

					this.selectedItems = []
					this.downtime_list.forEach(el => {
						this.local_down_time_list.forEach(item => {
							if (el.id == item.problem_id) {
								this.selectedItems.push(Number(item.problem_id))
							}
						})
					})
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
		saveProblem() {
			httpServer
				.post(
					'/andon/add_del_problem_parent_layout',
					{
						area_id: this.save_point_id,
						problem: this.selectedItems,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.getProblemParent(this.save_point_id)
					this.isDialogOpen = false
					if (this.save_point_id == this.point.id) {
						this.point.show_card_downtime = true
					}
					this.messageSnackbar = 'Успешное изменение списка простоев'
					this.successSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
				.catch(function () {
					this.messageSnackbar = 'Ошибка изменения списка простоев'
					this.errorSnackbar = true
					this.$refs.messageSnackbar.showMessageSnackbar()
				})
		},
		deleteDowntime(id) {
			httpServer
				.post(
					'/andon/del_problem_parent',
					{
						id: id,
					},
					{
						headers: {
							Authorization: 'Bearer ' + localStorage.jwt,
						},
					}
				)
				.then(() => {
					this.getProblemParent(this.point.id)

					let save_id = this.point.id

					if (save_id === this.point.id) {
						this.point.show_card_downtime = true
					}
				})
				.catch(function () {
					console.log('FAILURE!!')
				})
		},
	},
}
</script>

<style lang="scss" scoped>
.test-bg {
	background: #fff;
	z-index: 9999;
	width: 100%;
	height: 100%;
}

.container {
	max-width: 1760px;
	padding: 0 15px;
	margin: 0 auto;
}

.cursor-pointer {
	cursor: pointer;
}

.d-none {
	display: none;
}

.flat-chip {
	border-radius: 0 !important;
}

.active-icon-background {
	border-radius: 50%;
	background-color: #e8eaf6;
}

.card {
	margin-bottom: 1rem;
}

.card-title__item {
	display: flex;
}

.area-cards {
	margin: 0;
	color: #fff;
	padding: 20px 0;
}
//scss
.card-row {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding-right: 20px;

	&__groop-btns {
		display: flex;
		gap: 20px;
	}

	&__title {
		color: #fff;
		height: 70px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 400px;
		clip-path: polygon(0 0, 100% 0, 90% 100%, 0 100%);
	}

	&__switch {
		display: flex;
		align-items: center;
		gap: 20px;
	}

	&__images {
		display: flex;
		gap: 20px;
	}
}

.not-active-card {
	opacity: 0.6;
}
</style>
