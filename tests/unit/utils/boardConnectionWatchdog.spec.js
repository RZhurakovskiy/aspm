import { createBoardConnectionWatchdog } from "@/utils/boardConnectionWatchdog"

// Небольшой интервал + реальные таймеры: tick() асинхронный (await fetch), поэтому
// вместо капризного сочетания fake-таймеров и микрозадач просто ждём несколько циклов.
const INTERVAL = 10
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function makeWatchdog(overrides = {}) {
	const onStatusChange = jest.fn()
	const reload = jest.fn()
	const watchdog = createBoardConnectionWatchdog({
		onStatusChange,
		reload,
		probeIntervalMs: INTERVAL,
		probeTimeoutMs: INTERVAL,
		failuresBeforeOffline: 2,
		...overrides,
	})
	return { watchdog, onStatusChange, reload }
}

afterEach(() => {
	jest.restoreAllMocks()
})

describe("boardConnectionWatchdog", () => {
	it("пока сервер отвечает — не сигналит об обрыве и не перезагружает", async () => {
		global.fetch = jest.fn().mockResolvedValue({})
		const { watchdog, onStatusChange, reload } = makeWatchdog()

		watchdog.start()
		await wait(INTERVAL * 4)
		watchdog.stop()

		expect(onStatusChange).not.toHaveBeenCalled()
		expect(reload).not.toHaveBeenCalled()
	})

	it("после нескольких неудач подряд помечает связь потерянной", async () => {
		global.fetch = jest.fn().mockRejectedValue(new Error("network"))
		const { watchdog, onStatusChange, reload } = makeWatchdog()

		watchdog.start()
		await wait(INTERVAL * 5)
		watchdog.stop()

		expect(onStatusChange).toHaveBeenCalledWith(true)
		// сам по себе обрыв (без возврата связи) страницу не перезагружает
		expect(reload).not.toHaveBeenCalled()
	})

	it("одна неудачная проверка обрывом не считается", async () => {
		let call = 0
		// провал только на первой проверке, дальше сервер отвечает
		global.fetch = jest.fn().mockImplementation(() => {
			call += 1
			return call === 1 ? Promise.reject(new Error("blip")) : Promise.resolve({})
		})
		const { watchdog, onStatusChange, reload } = makeWatchdog()

		watchdog.start()
		await wait(INTERVAL * 5)
		watchdog.stop()

		expect(onStatusChange).not.toHaveBeenCalled()
		expect(reload).not.toHaveBeenCalled()
	})

	it("когда связь вернулась после подтверждённого обрыва — перезагружает страницу", async () => {
		let online = false
		global.fetch = jest.fn().mockImplementation(() =>
			online ? Promise.resolve({}) : Promise.reject(new Error("down"))
		)
		const { watchdog, onStatusChange, reload } = makeWatchdog()

		watchdog.start()
		await wait(INTERVAL * 4) // накопить обрыв
		expect(onStatusChange).toHaveBeenCalledWith(true)

		online = true // сервер вернулся
		await wait(INTERVAL * 4)
		watchdog.stop()

		expect(reload).toHaveBeenCalledTimes(1)
	})

	it("stop() прекращает проверки", async () => {
		global.fetch = jest.fn().mockResolvedValue({})
		const { watchdog } = makeWatchdog()

		watchdog.start()
		await wait(INTERVAL * 2)
		const callsBeforeStop = global.fetch.mock.calls.length
		watchdog.stop()
		await wait(INTERVAL * 4)

		expect(global.fetch.mock.calls.length).toBe(callsBeforeStop)
	})
})
