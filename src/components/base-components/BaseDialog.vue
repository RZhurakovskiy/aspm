<template>
	<transition name="fade">
		<div
			v-if="value"
			ref="dialog"
			class="base-dialog"
			role="dialog"
			aria-modal="true"
			tabindex="-1"
			@keydown.esc="close"
		>
			<div
				class="modal-content"
				:style="{
					width: resolvedWidth,
					maxWidth: resolvedMaxWidth,
				}"
			>
				<div class="modal-header d-flex align-center">
					<div class="modal-title">
						<slot name="header"></slot>
					</div>
					<div
						class="modal-actions d-flex align-center"
						:class="{ 'has-actions': $slots.actions }"
					>
						<slot name="actions"></slot>
						<div class="close-section">
							<button
								type="button"
								class="close-button"
								@click="close"
								aria-label="Закрыть"
							>
								×
							</button>
							<span class="esc-hint">Esc</span>
						</div>
					</div>
				</div>
				<div v-if="$slots.default" class="modal-body">
					<slot></slot>
				</div>
				<div v-if="$slots.footer" class="modal-footer">
					<slot name="footer"></slot>
				</div>
			</div>
		</div>
	</transition>
</template>

<script>
export default {
	name: "BaseDialog",

	props: {
		value: {
			type: Boolean,
			default: false,
		},
		width: {
			type: [String, Number],
			default: "95%",
		},
		maxWidth: {
			type: [String, Number],
			default: "1920px",
		},
	},

	computed: {
		resolvedWidth() {
			return typeof this.width === "number" ? `${this.width}px` : this.width
		},
		resolvedMaxWidth() {
			return typeof this.maxWidth === "number"
				? `${this.maxWidth}px`
				: this.maxWidth
		},
	},

	watch: {
		value(newVal) {
			if (newVal) {
				this.$nextTick(() => {
					if (this.$refs.dialog) {
						this.$refs.dialog.focus()
					}
				})
			}
		},
	},

	mounted() {
		if (this.value) {
			this.$nextTick(() => {
				if (this.$refs.dialog) {
					this.$refs.dialog.focus()
				}
			})
		}
	},

	methods: {
		close() {
			this.$emit("input", false)
			this.$emit("closeDialog")
		},
	},
}
</script>

<style scoped>
.base-dialog {
	position: fixed;
	top: 0;
	left: 0;
	width: 100vw;
	height: 100vh;
	z-index: 1000;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.6);
}

.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
	opacity: 0;
}

.modal-content {
	max-height: 90vh;
	overflow: visible;
	display: flex;
	flex-direction: column;
	border-radius: 4px;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
	background: #fff;
	outline: none;
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 18px 16px;
	background-color: #2d2d2d;
	color: white;
	border-top-left-radius: 4px;
	border-top-right-radius: 4px;
}

.modal-title {
	flex: 1;
	min-width: 0;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.modal-actions {
	display: flex;
	align-items: center;
	gap: 12px;
}

.close-section {
	display: flex;
	flex-direction: column;
	align-items: center;
}

.close-button {
	background: none;
	border: none;
	color: white;
	font-size: 24px;
	cursor: pointer;
	line-height: 1;
	padding: 0;
	margin-bottom: 4px;
}

.close-button:hover {
	color: #ccc;
}

.esc-hint {
	font-size: 12px;
	color: #aaa;
}

.modal-body {
	flex: 1 1 auto;
	min-height: 0;
	padding: 16px;
	overflow-y: auto;
}

.modal-footer {
	padding: 16px;
	border-top: 1px solid #eee;
}
</style>
