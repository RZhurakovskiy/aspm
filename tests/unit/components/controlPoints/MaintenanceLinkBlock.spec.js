import { createLocalVue, shallowMount } from "@vue/test-utils"
import MaintenanceLinkBlock from "@/components/controlPoints/MaintenanceLinkBlock.vue"
import { httpServer } from "@/api/httpClient"

jest.mock("@/api/httpClient", () => ({
	httpServer: { post: jest.fn() },
}))

const localVue = createLocalVue()
const flushPromises = () => new Promise(resolve => setTimeout(resolve))

const PRODUCTIONS = [{ production_id: 1, production_title: "Бор" }]
const LINES = [{ id: 10, line_title: "BRL2" }]
const AREAS = [
	{ id: 100, title: "Печь 2" },
	{ id: 101, title: "Резка 2" },
]

function mockApi({ saveError = null } = {}) {
	httpServer.post.mockImplementation(async url => {
		if (url === "/maitanence/get_productions_maitanence") return { data: PRODUCTIONS }
		if (url === "/maitanence/get_production_lines_maitanence") return { data: LINES }
		if (url === "/maitanence/get_production_areas_maitanence") return { data: AREAS }
		if (url === "/andon/add_id_maitanence_to_areasAndon") {
			if (saveError) throw saveError
			return { data: { message: "ok" } }
		}
		throw new Error("unexpected url " + url)
	})
}

async function mountBlock(propsData = {}) {
	const toast = { success: jest.fn(), error: jest.fn() }
	const wrapper = shallowMount(MaintenanceLinkBlock, {
		localVue,
		mocks: { $toast: toast },
		propsData: { areaId: 80, ...propsData },
	})
	await flushPromises()
	return { wrapper, toast }
}

const linked = { production_id: 1, prod_line_id: 10, id_area: 100 }

describe("MaintenanceLinkBlock", () => {
	beforeEach(() => {
		jest.clearAllMocks()
		mockApi()
	})

	it("заголовок блока - ПК - Техобслуживание", async () => {
		const { wrapper } = await mountBlock()
		expect(wrapper.text()).toContain("ПК - Техобслуживание")
	})

	it("связанный участок: поля заполнены из structure, списки линий и участков загружены", async () => {
		const { wrapper } = await mountBlock({ structure: linked })

		expect(wrapper.vm.productionId).toBe(1)
		expect(wrapper.vm.lineId).toBe(10)
		expect(wrapper.vm.maintenanceAreaId).toBe(100)
		expect(wrapper.vm.lines).toEqual(LINES)
		expect(wrapper.vm.areas).toEqual(AREAS)
		expect(wrapper.vm.isLinked).toBe(true)
		// ничего не поменяли - сохранять нечего
		expect(wrapper.vm.canSave).toBe(false)
	})

	it("несвязанный участок: поля пустые, подсказка, линии без производства не грузятся", async () => {
		const { wrapper } = await mountBlock({ structure: null })

		expect(wrapper.vm.isLinked).toBe(false)
		expect(wrapper.vm.maintenanceAreaId).toBe(null)
		expect(wrapper.text()).toContain("Участок не связан с техобслуживанием")
		expect(httpServer.post).not.toHaveBeenCalledWith(
			"/maitanence/get_production_lines_maitanence",
			expect.anything()
		)
	})

	it("structure с id_area = 0 считается несвязанным", async () => {
		const { wrapper } = await mountBlock({ structure: { production_id: null, prod_line_id: null, id_area: 0 } })
		expect(wrapper.vm.isLinked).toBe(false)
	})

	it("смена производства сбрасывает линию и участок, смена линии - участок", async () => {
		const { wrapper } = await mountBlock({ structure: linked })

		wrapper.vm.onLineChange()
		expect(wrapper.vm.maintenanceAreaId).toBe(null)

		await wrapper.setData({ maintenanceAreaId: 101 })
		wrapper.vm.onProductionChange()
		expect(wrapper.vm.lineId).toBe(null)
		expect(wrapper.vm.maintenanceAreaId).toBe(null)
		expect(wrapper.vm.areas).toEqual([])
	})

	it("сохранение: отправляет id точки и участка ТО, сообщает родителю", async () => {
		const { wrapper, toast } = await mountBlock({ structure: linked })
		await wrapper.setData({ maintenanceAreaId: 101 })
		expect(wrapper.vm.canSave).toBe(true)

		await wrapper.vm.save()

		expect(httpServer.post).toHaveBeenCalledWith("/andon/add_id_maitanence_to_areasAndon", {
			id: 80,
			maitanence_id: 101,
		})
		expect(wrapper.emitted("saved")).toHaveLength(1)
		expect(toast.success).toHaveBeenCalled()
		expect(wrapper.vm.saving).toBe(false)
	})

	it("ошибка сохранения: сообщение, родителю ничего не уходит", async () => {
		mockApi({ saveError: Object.assign(new Error("fail"), { response: { data: { message: "Ошибка сервера" } } }) })
		const { wrapper, toast } = await mountBlock({ structure: linked })
		await wrapper.setData({ maintenanceAreaId: 101 })

		await wrapper.vm.save()

		expect(toast.error).toHaveBeenCalledWith("Ошибка сервера")
		expect(wrapper.emitted("saved")).toBeUndefined()
		expect(wrapper.vm.saving).toBe(false)
	})

	it("без выбранного участка ТО сохранить нельзя", async () => {
		const { wrapper } = await mountBlock({ structure: null })
		expect(wrapper.vm.canSave).toBe(false)

		await wrapper.vm.save()
		expect(httpServer.post).not.toHaveBeenCalledWith(
			"/andon/add_id_maitanence_to_areasAndon",
			expect.anything()
		)
	})

	it("после сохранения родитель присылает новую structure - поля обновляются", async () => {
		const { wrapper } = await mountBlock({ structure: linked })
		await wrapper.setProps({ structure: { production_id: 1, prod_line_id: 10, id_area: 101 } })
		await flushPromises()

		expect(wrapper.vm.maintenanceAreaId).toBe(101)
		expect(wrapper.vm.canSave).toBe(false)
	})
})
