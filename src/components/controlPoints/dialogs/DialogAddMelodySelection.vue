<template>
	<v-dialog width="800" v-model="isLocalDialogVisible">
		<v-card>
			<v-card-title
				:style="{ backgroundColor: accentBackgroundColor }"
				class="text-subtitle-2 text-center white--text mb-3 d-flex justify-space-between"
			>
				<span>Выбор аудиофайла:</span>
				<div>
					<v-img
						src="../../../../public/icon-project/close-box-custom.png"
						@click="closeDialogMelody()"
						width="30"
						class="cursor-pointer"
					></v-img>
				</div>
			</v-card-title>

			<v-card-text>
				<v-list>
					<v-list-item v-for="(audio, index) in audios" :key="index">
						<v-list-item-content>
							<v-list-item-title>{{ audio.name }}</v-list-item-title>
							<v-divider class="mt-5"></v-divider>
						</v-list-item-content>
						<v-list-item-icon>
							<v-row>
								<v-col>
									<v-img
										src="../../../../public/icon-project/check-bold-custom-black.png"
										width="30"
										v-if="audio.add_status === true"
										class="cursor-pointer"
									></v-img>
								</v-col>
								<v-col>
									<v-img
										src="../../../../public/icon-project/play-custom.png"
										width="30"
										@click="playAudio(audio.src)"
										class="cursor-pointer"
									></v-img>
								</v-col>
								<v-col>
									<v-img
										src="../../../../public/icon-project/plus-custom.png"
										width="30"
										@click="addAudio(audio.name)"
										class="cursor-pointer"
									></v-img>
								</v-col>
							</v-row>
						</v-list-item-icon>
					</v-list-item>
				</v-list>
			</v-card-text>
		</v-card>
	</v-dialog>
</template>

<script>
import {
	accentBackground,
	accentBackgroundColor,
	buttonCanselBackground,
} from '@/constans/colors.js'
export default {
	// пропсы из родительского компонента
	props: {
		dialogMelodySelection: {
			type: Boolean,
			required: true,
		},

		audios: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			isLocalDialogVisible: this.dialogMelodySelection,
			// переменные цветов
			accentBackground,
			buttonCanselBackground,
			accentBackgroundColor,
		}
	},
	watch: {
		// обновление состояния v-model переменной диалогового окна в родительском компоненте передаваемой из props
		dialogMelodySelection(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:dialogMelodySelection', newVal)
		},
	},
	methods: {
		closeDialogMelody() {
			this.isLocalDialogVisible = false
			if (this.currentAudio) {
				this.currentAudio.pause()
			}
		},
		playAudio(src) {
			if (this.currentAudio) {
				this.currentAudio.pause()
			}

			this.currentAudio = new Audio(src)
			this.currentAudio.play()
		},
		addAudio(audioName) {
			this.$emit('addAudio', audioName)
		},
	},
}
</script>

<style scoped>
.cursor-pointer {
	cursor: pointer;
}
</style>
