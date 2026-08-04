import baseModule from "./getCurrentModelData"

const state = () => ({
	currentModel: null,
	relatedStatus: false,
	statusWork: false,
	areaWorkBatch: [],
})

export default {
	...baseModule,
	state,
}
