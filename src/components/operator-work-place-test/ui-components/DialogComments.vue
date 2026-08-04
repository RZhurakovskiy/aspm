<template>
	<div class="text-caption">
		<v-dialog v-model="isLocalDialogVisible" persistent no-click-animation>
			<v-card>
				<v-card-title
					:style="{ backgroundColor: accentBackgroundColor }"
					class="text-subtitle-2 text-center white--text mb-2"
				>
					Комментарий к простою
				</v-card-title>

				<v-card-text>
					<div style="width: 95%">
						<span class="text-left font-weight-bold mb-2 text-caption">
							Комментарий:
						</span>
						<v-textarea
							solo
							dense
							auto-grow
							rows="2"
							v-model="localCommentDowntime"
						></v-textarea>
					</div>
				</v-card-text>

				<v-card-actions class="d-flex justify-space-around pt-4 pb-4">
					<v-btn
						class="white--text pt-3 pb-3"
						width="160px"
						:style="{ backgroundColor: accentBackground }"
						@click="closeDialog()"
					>
						ОТМЕНИТЬ
					</v-btn>
					<v-btn
						class="white--text pt-3 pb-3"
						:style="{ backgroundColor: accentBackground }"
						width="160px"
						@click="addCommentDowntime()"
					>
						сохранить
					</v-btn>
				</v-card-actions>
			</v-card>
		</v-dialog>
	</div>
</template>

<script>
export default {
	props: {
		isShowDialogCommentsDowntime: Boolean,
		commentDowntime: String,
		accentBackground: String,
		buttonCanselBackground: String,
		accentBackgroundColor: String,
	},
	data() {
		return {
			isLocalDialogVisible: this.isShowDialogCommentsDowntime,
			localCommentDowntime: this.commentDowntime,
		}
	},

	watch: {
		isShowDialogCommentsDowntime(newVal) {
			this.isLocalDialogVisible = newVal
		},
		isLocalDialogVisible(newVal) {
			this.$emit('update:isShowDialogCommentsDowntime', newVal)
		},

		commentDowntime(newVal) {
			this.localCommentDowntime = newVal
		},
		localCommentDowntime(newVal) {
			this.$emit('update:commentDowntime', newVal)
		},
	},
	methods: {
		closeDialog() {
			this.isLocalDialogVisible = false
			this.localCommentDowntime = ''
		},
		addCommentDowntime() {
			this.$emit('addCommentDowntime', this.localCommentDowntime)
			this.isLocalDialogVisible = false
			this.localCommentDowntime = ''
		},
	},
}
</script>
