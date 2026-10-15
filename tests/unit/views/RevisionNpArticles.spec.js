/**
 * @file RevisionNpArticles.spec.js
 * @description Логика артикулов на странице «Журнал НП» (`RevisionNp.vue`):
 * - вне Бора справочник артикулов грузится целиком при открытии диалога ручного добавления,
 *   повторно не запрашивается, при ошибке показывается сообщение;
 * - на Бору остаётся удалённый поиск по вводу (от 7 символов), справочник не грузится.
 * Методы вызываются с лёгким контекстом, страница целиком не монтируется.
 */
import { getMaterialName } from "@/api/general-api/getMaterialName.js"

jest.mock("@/config/appEnv", () => ({ BASE_LOCATION: "Jss" }))
jest.mock("@/api/httpClient", () => ({ httpServer: { post: jest.fn() } }))
jest.mock("@/api/general-api/getMaterialName.js", () => ({
	getMaterialName: jest.fn(),
}))

import RevisionNp from "@/views/Andon/RevisionNp.vue"

const catalog = [
	{ materialoldid: "ART-1", materialname: "Модель один" },
	{ materialoldid: "ART-2", materialname: "Модель два" },
]

function createContext(overrides = {}) {
	return {
		articles: [],
		articlesLoading: false,
		showSnackbar: false,
		backgroundSnackbarMessage: "",
		textSnackbarMessage: "",
		isShowDialogAddJournal: false,
		isBorLocation: false,
		getWorkers: jest.fn(),
		getAutocompleteItems: jest.fn(),
		loadArticlesCatalog: jest.fn(),
		...overrides,
	}
}

describe("RevisionNp: справочник артикулов вне Бора", () => {
	beforeEach(() => {
		jest.clearAllMocks()
		jest.spyOn(console, "error").mockImplementation(() => {})
	})

	afterEach(() => {
		console.error.mockRestore()
	})

	it("грузит справочник целиком пустым запросом", async () => {
		getMaterialName.mockResolvedValue({ data: catalog })
		const ctx = createContext()

		await RevisionNp.methods.loadArticlesCatalog.call(ctx)

		expect(getMaterialName).toHaveBeenCalledWith("")
		expect(ctx.articles).toEqual(catalog)
		expect(ctx.articlesLoading).toBe(false)
	})

	it("повторно не запрашивает, если справочник уже загружен", async () => {
		const ctx = createContext({ articles: catalog })

		await RevisionNp.methods.loadArticlesCatalog.call(ctx)

		expect(getMaterialName).not.toHaveBeenCalled()
	})

	it("не запускает вторую загрузку, пока идёт первая", async () => {
		const ctx = createContext({ articlesLoading: true })

		await RevisionNp.methods.loadArticlesCatalog.call(ctx)

		expect(getMaterialName).not.toHaveBeenCalled()
	})

	it("при ошибке показывает сообщение, очищает список и снимает загрузку", async () => {
		getMaterialName.mockRejectedValue(new Error("network"))
		const ctx = createContext({ articles: [] })

		await RevisionNp.methods.loadArticlesCatalog.call(ctx)

		expect(ctx.articles).toEqual([])
		expect(ctx.articlesLoading).toBe(false)
		expect(ctx.showSnackbar).toBe(true)
		expect(ctx.backgroundSnackbarMessage).toBe("error")
		expect(ctx.textSnackbarMessage).toBe("Не удалось загрузить справочник артикулов")
	})

	it("если пришёл не массив, оставляет пустой список", async () => {
		getMaterialName.mockResolvedValue({ data: null })
		const ctx = createContext()

		await RevisionNp.methods.loadArticlesCatalog.call(ctx)

		expect(ctx.articles).toEqual([])
	})

	it("при открытии диалога вне Бора запускает загрузку справочника", () => {
		const ctx = createContext({ isBorLocation: false })

		RevisionNp.methods.isShowDialogAddJournalNP.call(ctx)

		expect(ctx.isShowDialogAddJournal).toBe(true)
		expect(ctx.loadArticlesCatalog).toHaveBeenCalledTimes(1)
	})

	it("при открытии диалога на Бору справочник не грузится", () => {
		const ctx = createContext({ isBorLocation: true })

		RevisionNp.methods.isShowDialogAddJournalNP.call(ctx)

		expect(ctx.isShowDialogAddJournal).toBe(true)
		expect(ctx.loadArticlesCatalog).not.toHaveBeenCalled()
	})

	it("вне Бора ввод в поле артикула не запускает удалённый поиск", () => {
		const ctx = createContext({ isBorLocation: false })

		RevisionNp.watch.searchInput.call(ctx, "ART-12345")

		expect(ctx.getAutocompleteItems).not.toHaveBeenCalled()
	})

	it("на Бору удалённый поиск запускается от 7 символов", () => {
		const ctx = createContext({ isBorLocation: true })

		RevisionNp.watch.searchInput.call(ctx, "123456")
		expect(ctx.getAutocompleteItems).not.toHaveBeenCalled()

		RevisionNp.watch.searchInput.call(ctx, "1234567")
		expect(ctx.getAutocompleteItems).toHaveBeenCalledWith("1234567")
	})
})
