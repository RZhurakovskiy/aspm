<template>
	<v-dialog width="800" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: cardBackground }"
				class="text-subtitle-2 text-left white--text mb-10"
			>
				<v-col> Добавление нового типа простоя: </v-col>
			</v-card-title>
			<v-card-text class="mt-10">
				<v-row>
					<v-col>
						<span class="text-caption font-weight-bold"
							>Введите причину простоя:
						</span>
						<v-text-field
							v-model="localReasonDowntimeTitle"
							background-color="grey lighten-5"
							outlined
							dense
						></v-text-field>
					</v-col>
				</v-row>
				<v-row>
					<v-col>
						<span class="text-caption font-weight-bold"
							>Выберите ответственных:</span
						>
						<v-autocomplete
							v-model="localSelectedUsers"
							:items="users"
							item-text="fullname"
							item-value="id"
							dense
							chips
							small-chips
							label="Ответственный"
							multiple
							solo
						>
							<template v-slot:selection="{ item, index }">
								<v-chip>
									{{ item.fullname }}
									<v-icon small @click="removeUser(index)">mdi-close</v-icon>
								</v-chip>
							</template>
						</v-autocomplete>
					</v-col>
				</v-row>
				<v-row dense>
					<v-col cols="6">
						<span class="text-caption font-weight-bold"
							>Задайте интервал проигрывания звука:</span
						>
						<v-text-field
							v-model="localIntervalTime"
							type="number"
							solo
							dense
						></v-text-field>
					</v-col>
				</v-row>
			</v-card-text>

			<v-divider></v-divider>

			<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: buttonCanselBackground }"
					@click="closeDialogSimple()"
				>
					ОТМЕНА
				</v-btn>
				<v-btn
					class="white--text pt-3 pb-3"
					width="160px"
					:style="{ backgroundColor: accentBackground }"
					@click="newIdlePoint()"
					:disabled="isButtonValid"
				>
					сохранить
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>

<script>
import {
	accentBackground,
	buttonCanselBackground,
	cardBackground,
} from '@/constans/colors.js';
export default {
	// пропсы из родительского компонента
	props: {
		dialogAddIdlePoint: {
			type: Boolean,
			required: true,
		},
		reason_downtime_title: {
			type: String,
			required: true,
		},
		users: {
			type: Array,
			default: () => [],
		},
		selectedUsers: {
			type: Array,
			default: () => [],
		},
		intervalTime: Number,
	},
	data() {
		return {
			// локальные переменные компонента для мутации
			isLocalDialogVisible: this.dialogAddIdlePoint,
			localReasonDowntimeTitle: this.reason_downtime_title,
			localSelectedUsers: this.selectedUsers,
			localIntervalTime: this.intervalTime,
			// переменные цветов
			accentBackground,
			cardBackground,
			buttonCanselBackground,
		};
	},
	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		dialogAddIdlePoint(newVal) {
			this.isLocalDialogVisible = newVal;
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogAddIdlePoint', newVal);
		},
		// обновление состояния v-model переменной названия проблемы в родительском компоненте передаваемой из props
		reason_downtime_title(newVal) {
			this.localReasonDowntimeTitle = newVal;
		},
		localReasonDowntimeTitle(newVal) {
			this.$emit('update:reason_downtime_title', newVal);
		},
		// обновление состояния v-model переменной массива users в родительском компоненте передаваемой из props
		selectedUsers(newVal) {
			this.localSelectedUsers = newVal;
		},
		localSelectedUsers(newVal) {
			this.$emit('update:selectedUsers', newVal);
		},
	},
	methods: {
		// emit фнкции сохранения новой точтки простоя в родительский компонент
		newIdlePoint() {
			this.isLocalDialogVisible = false;
			this.$emit(
				'newIdlePoint',
				this.localReasonDowntimeTitle,
				this.localSelectedUsers,
				this.localIntervalTime
			);
			this.localReasonDowntimeTitle = '';
			this.localSelectedUsers = [];
		},
		closeDialogSimple() {
			this.isLocalDialogVisible = false;
			this.localReasonDowntimeTitle = '';
			this.localSelectedUsers = [];
		},
		removeUser(index) {
			this.localSelectedUsers.splice(index, 1);
		},
	},
	computed: {
		isButtonValid() {
			if (
				this.localReasonDowntimeTitle.length === 0 ||
				this.localSelectedUsers.length === 0
			) {
				return (this.isButtonDisabled = true);
			}
		},
	},
};
</script>
