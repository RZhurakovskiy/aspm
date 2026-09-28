// src/utils/boardConnectionWatchdog.js
import { baseUri } from "@/config/appEnv"

/**
 * Сторож соединения для экранов-табло (ChoosenLayout / CustomChoosenLayout).
 *
 * Зачем не navigator.onLine: на настенном табло он (и события online/offline)
 * отражают только наличие локального линка — Wi-Fi/Ethernet поднят, — а не то, что
 * бэкенд реально доступен. Падает сервер или WAN, а LAN остаётся: onLine=true,
 * событий нет, и табло молча зависает со старыми данными. Поэтому здесь активная
 * проверка — периодический запрос к серверу.
 *
 * Любой HTTP-ответ (даже 401/404, ответ opaque при no-cors) = связь есть; отклонённый
 * fetch или таймаут = связи нет. Когда после ПОДТВЕРЖДЁННОГО обрыва сервер снова
 * отвечает — перезагружаем страницу: табло поднимается с чистого листа (картинка,
 * подписки сокета, REST-опрос — заново). Проверка не прекращается, пока связь не
 * вернётся. Только фронтенд — отдельный эндпоинт не нужен.
 *
 * Короткие моргания сети сюда не доходят: их лечит сам экран (REST-опрос
 * пере-планируется, сокет реконнектится), а обрывом считаем только несколько неудачных
 * проверок подряд — иначе одна флаковая проверка приводила бы к лишней перезагрузке.
 */
const PROBE_INTERVAL_MS = 15000
const PROBE_TIMEOUT_MS = 8000
const FAILURES_BEFORE_OFFLINE = 2

/** Префикс логов — по нему удобно фильтровать в консоли DevTools */
const LOG_PREFIX = "[boardConnectionWatchdog]"

/**
 * @param {Object} [options]
 * @param {(lost: boolean) => void} [options.onStatusChange] - вызывается при смене
 *   состояния «связь потеряна» (true) — для оверлея «Нет связи…» на экране
 * @param {() => void} [options.reload] - как поднимать табло после возврата связи
 *   (по умолчанию window.location.reload); параметром удобно подменять в тестах
 * @param {number} [options.probeIntervalMs] - период проверки
 * @param {number} [options.probeTimeoutMs] - таймаут одной проверки
 * @param {number} [options.failuresBeforeOffline] - сколько неудач подряд = обрыв
 * @returns {{ start: () => void, stop: () => void }}
 */
export function createBoardConnectionWatchdog({
	onStatusChange,
	reload = () => window.location.reload(),
	probeIntervalMs = PROBE_INTERVAL_MS,
	probeTimeoutMs = PROBE_TIMEOUT_MS,
	failuresBeforeOffline = FAILURES_BEFORE_OFFLINE,
} = {}) {
	let intervalId = null
	let consecutiveFailures = 0
	let offline = false
	let reloading = false

	function stopProbing() {
		if (intervalId) {
			clearInterval(intervalId)
			intervalId = null
		}
	}

	async function probe() {
		const controller = new AbortController()
		const timeoutId = setTimeout(() => controller.abort(), probeTimeoutMs)
		try {
			// no-cors: нам важен сам факт «сервер ответил», а не тело; иначе кросс-доменный
			// ответ без CORS-заголовков отклонил бы fetch и связь ложно считалась бы потерянной.
			// cache:no-store + метка времени — чтобы не отвечал кэш/Service Worker.
			await fetch(`${baseUri}/favicon.ico?_=${Date.now()}`, {
				method: "GET",
				mode: "no-cors",
				cache: "no-store",
				signal: controller.signal,
			})
			return true
		} catch (error) {
			return false
		} finally {
			clearTimeout(timeoutId)
		}
	}

	async function tick() {
		if (reloading) return
		const ok = await probe()
		if (ok) {
			if (offline) {
				// связь вернулась после подтверждённого обрыва — поднимаем табло заново.
				// Останавливаем проверки и вызываем reload ровно один раз: перезагрузка
				// не мгновенная, иначе следующий тик успел бы дёрнуть reload повторно.
				reloading = true
				stopProbing()
				console.warn(`${LOG_PREFIX} связь восстановлена - перезагрузка табло`)
				reload()
				return
			}
			if (consecutiveFailures > 0) {
				console.log(`${LOG_PREFIX} проверка успешна, счётчик неудач сброшен`)
			} else {
				console.log(`${LOG_PREFIX} проверка успешна - связь есть`)
			}
			consecutiveFailures = 0
		} else {
			consecutiveFailures += 1
			console.warn(
				`${LOG_PREFIX} проверка не прошла (${consecutiveFailures}/${failuresBeforeOffline})`
			)
			if (!offline && consecutiveFailures >= failuresBeforeOffline) {
				offline = true
				console.warn(`${LOG_PREFIX} связь потеряна - ждём восстановления`)
				if (onStatusChange) onStatusChange(true)
			}
		}
	}

	return {
		start() {
			if (intervalId) return
			// первую проверку не делаем сразу: страница только что успешно загрузилась,
			// значит связь есть — начинаем опрашивать через интервал
			console.log(
				`${LOG_PREFIX} запущен: проверка каждые ${probeIntervalMs} мс, ` +
					`порог потери связи: ${failuresBeforeOffline} неудачи подряд ` +
					`(проверки не прекращаются)`
			)
			intervalId = setInterval(tick, probeIntervalMs)
		},
		stop() {
			if (intervalId) console.log(`${LOG_PREFIX} остановлен`)
			stopProbing()
		},
	}
}
