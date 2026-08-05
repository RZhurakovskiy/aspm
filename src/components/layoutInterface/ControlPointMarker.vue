<template>
	<div
		class="control-point-marker"
		:class="{ 'control-point-marker--draggable': draggable }"
		:style="markerStyle"
		@pointerdown="onPointerDown"
	>
		<slot />
	</div>
</template>

<script>
/**
 * Позиционирует контрольную точку на картинке лэйаута по процентным координатам
 * (x_percent/y_percent), заменяя собой сетку-оверлей (block/qntX/qntY).
 *
 * Родительский контейнер должен быть position:relative и точно совпадать по
 * размеру/положению с отображаемой картинкой лэйаута (см. пункт 2 плана —
 * единый object-fit), иначе процентные координаты разъедутся с картинкой.
 *
 * draggable=true включает перетаскивание мышью/пальцем — компонент только
 * эмитит новые координаты (drag/dragend), сохранение на сервер — снаружи.
 */
export default {
	name: "ControlPointMarker",
	props: {
		xPercent: {
			type: [Number, String],
			required: true,
		},
		yPercent: {
			type: [Number, String],
			required: true,
		},
		draggable: {
			type: Boolean,
			default: false,
		},
	},
	computed: {
		markerStyle() {
			return {
				left: `${this.xPercent}%`,
				top: `${this.yPercent}%`,
			}
		},
	},
	methods: {
		onPointerDown(event) {
			if (!this.draggable) return

			const container = this.$el.offsetParent
			if (!container) return

			event.preventDefault()
			this.$el.setPointerCapture(event.pointerId)

			const handleMove = moveEvent => {
				const rect = container.getBoundingClientRect()
				const xPercent = ((moveEvent.clientX - rect.left) / rect.width) * 100
				const yPercent = ((moveEvent.clientY - rect.top) / rect.height) * 100

				this.$emit("drag", {
					xPercent: Math.min(100, Math.max(0, Math.round(xPercent * 100) / 100)),
					yPercent: Math.min(100, Math.max(0, Math.round(yPercent * 100) / 100)),
				})
			}

			const handleUp = upEvent => {
				window.removeEventListener("pointermove", handleMove)
				window.removeEventListener("pointerup", handleUp)
				this.$el.releasePointerCapture(upEvent.pointerId)
				this.$emit("dragend")
			}

			window.addEventListener("pointermove", handleMove)
			window.addEventListener("pointerup", handleUp)
		},
	},
}
</script>

<style scoped>
.control-point-marker {
	position: absolute;
	transform: translate(-50%, -50%);
}

.control-point-marker--draggable {
	cursor: grab;
	touch-action: none;
}

.control-point-marker--draggable:active {
	cursor: grabbing;
}
</style>
