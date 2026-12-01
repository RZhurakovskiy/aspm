<template>
	<div class="layout-card" :class="{ 'mg-glass-2': $andonMgc }">
		<div class="layout-card__image-wrap" @click="$emit('image-click')">
			<img :src="imageSrc" class="layout-card__image" alt="" />
		</div>

		<div class="layout-card__header">
			<span class="layout-card__title" :title="title">{{ title }}</span>
			<img
				v-if="editable"
				class="layout-card__edit-icon"
				src="../../../public/mgc/icons/square-edit-outline.png"
				alt="Редактировать"
				@click="$emit('edit')"
			/>
		</div>

		<div class="layout-card__actions">
			<button
				v-for="(action, index) in visibleActions"
				:key="index"
				type="button"
				class="layout-card__action-btn"
				:class="{ 'mg-btn andon-control': $andonMgc, 'mg-btn--primary': $andonMgc && index === 0 }"
				@click="action.handler && action.handler()"
			>
				{{ action.label }}
			</button>
		</div>
	</div>
</template>

<script>
export default {
	name: "LayoutCard",
	props: {
		imageSrc: {
			type: String,
			default: "",
		},
		title: {
			type: String,
			default: "",
		},
		editable: {
			type: Boolean,
			default: true,
		},
		// [{ label: String, visible: Boolean = true, handler: Function }]
		actions: {
			type: Array,
			default: () => [],
		},
	},
	computed: {
		visibleActions() {
			return this.actions.filter(action => action.visible !== false)
		},
	},
}
</script>

<style scoped>
.layout-card {
	display: flex;
	flex-direction: column;
	background: #fff;
	border-radius: 8px;
	box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
	overflow: hidden;
}

.layout-card__image-wrap {
	background-color: #d5cabb;
	padding: 8px 8px 0;
	cursor: pointer;
}

.layout-card__image {
	display: block;
	width: 100%;
	height: 200px;
	object-fit: cover;
	border-radius: 20px 20px 0 0;
	background-color: #eceff1;
}

.layout-card__header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 12px 12px 12px 20px;
	font-weight: 700;
	font-size: 1rem;
}

.layout-card__title {
	flex: 1 1 auto;
	min-width: 0;
	text-align: center;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.layout-card__edit-icon {
	flex: none;
	width: 25px;
	height: 25px;
	cursor: pointer;
}

.layout-card__actions {
	display: flex;
	flex-direction: column;
	gap: 4px;
	padding: 0 16px 16px;
}

.layout-card__action-btn {
	width: 100%;
	padding: 5px 12px;
	border: none;
	border-radius: 4px;
	background-color: #718896;
	color: #fff;
	font-weight: 500;
	font-size: 0.75rem;
	text-transform: uppercase;
	cursor: pointer;
	font-family: inherit;
}

.layout-card__action-btn:hover {
	opacity: 0.9;
}
</style>
