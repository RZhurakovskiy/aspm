<template>
	<div class="control-point-marker" :style="markerStyle">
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
	},
	computed: {
		markerStyle() {
			return {
				left: `${this.xPercent}%`,
				top: `${this.yPercent}%`,
			}
		},
	},
}
</script>

<style scoped>
.control-point-marker {
	position: absolute;
	transform: translate(-50%, -50%);
}
</style>
