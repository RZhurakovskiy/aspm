<template>
	<v-list dense>
		<v-list-item v-for="(item, index) in items" :key="index" class="update-informer-item">
			<v-list-item-icon>
				<v-icon :color="iconMeta(item.type).color" small>
					{{ iconMeta(item.type).icon }}
				</v-icon>
			</v-list-item-icon>
			<v-list-item-content>
				<v-list-item-title class="update-informer-item-title">{{ item.text }}</v-list-item-title>
				<update-informer-item-list v-if="item.children?.length" :items="item.children" />
			</v-list-item-content>
		</v-list-item>
	</v-list>
</template>

<script>
const ITEM_ICON = {
	feature: { icon: "mdi-star", color: "green" },
	improvement: { icon: "mdi-lightning-bolt", color: "blue" },
	fix: { icon: "mdi-bug", color: "red" },
	deprecated: { icon: "mdi-clock-alert-outline", color: "orange" },
	removed: { icon: "mdi-trash-can-outline", color: "brown" },
	security: { icon: "mdi-shield-alert-outline", color: "purple" },
}

export default {
	name: "UpdateInformerItemList",
	props: {
		items: {
			type: Array,
			default: () => [],
		},
	},
	methods: {
		iconMeta(type) {
			return ITEM_ICON[type] || { icon: "mdi-circle-small", color: "grey" }
		},
	},
}
</script>

<style scoped>
.update-informer-item {
	height: auto;
	min-height: 32px;
	align-items: flex-start;
}

.update-informer-item ::v-deep .v-list-item__icon {
	margin-top: 6px;
}

.update-informer-item-title {
	white-space: normal;
	overflow: visible;
	text-overflow: unset;
}
</style>
