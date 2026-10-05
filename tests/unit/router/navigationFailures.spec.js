import Vue from "vue"
import Router from "vue-router"

jest.mock("@/api/httpClient", () => ({ httpServer: {} }))
jest.mock("@/store", () => ({ __esModule: true, default: { state: {}, getters: {}, dispatch: jest.fn() } }))
jest.mock("@/utils/checkAppVersion", () => ({ checkAppVersion: jest.fn() }))

describe("router: отказы навигации не становятся необработанными ошибками", () => {
	it("push, прерванный редиректом защитника, не отклоняет промис", async () => {
		await import("@/router")
		const router = new Router({
			mode: "abstract",
			routes: [{ path: "/a" }, { path: "/b" }, { path: "/c" }],
		})
		router.beforeEach((to, from, next) => (to.path === "/b" ? next("/c") : next()))
		await expect(router.push("/b")).resolves.toBeDefined()
		await expect(router.push("/c")).resolves.toBeDefined()
		expect(router.currentRoute.path).toBe("/c")
		expect(Vue).toBeDefined()
	})
})
