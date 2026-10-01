import { createLocalVue, shallowMount } from "@vue/test-utils"
import LoginPage from "@/views/Auth/LoginPage.vue"

const localVue = createLocalVue()

function mountPage() {
	return shallowMount(LoginPage, { localVue })
}

describe("LoginPage: показ пароля", () => {
	it("кнопка-глазик есть, пароль по умолчанию скрыт", () => {
		const wrapper = mountPage()
		const toggle = wrapper.find(".login-card__password-toggle")
		expect(toggle.exists()).toBe(true)
		expect(toggle.attributes("aria-label")).toBe("Показать пароль")
		expect(toggle.find("i").classes()).toContain("mdi-eye-outline")
		expect(wrapper.find('input[name="password"]').attributes("type")).toBe("password")
	})

	it("клик по глазику показывает пароль, повторный клик скрывает", async () => {
		const wrapper = mountPage()
		const toggle = wrapper.find(".login-card__password-toggle")
		const input = wrapper.find('input[name="password"]')

		await toggle.trigger("click")
		expect(input.attributes("type")).toBe("text")
		expect(toggle.attributes("aria-label")).toBe("Скрыть пароль")
		expect(toggle.find("i").classes()).toContain("mdi-eye-off-outline")

		await toggle.trigger("click")
		expect(input.attributes("type")).toBe("password")
	})

	it("клик по глазику не отправляет форму", async () => {
		const wrapper = mountPage()
		await wrapper.find(".login-card__password-toggle").trigger("click")
		expect(wrapper.emitted("login")).toBeUndefined()
	})
})
