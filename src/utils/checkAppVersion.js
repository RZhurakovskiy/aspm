import packageJson from '@/../package.json'

const RELOAD_GUARD_KEY = 'appVersionReload'

export async function checkAppVersion() {
	try {
		const res = await fetch('/version.json', { cache: 'no-store' })
		if (!res.ok) return
		const { version } = await res.json()

		if (!version || version === packageJson.version) {
			sessionStorage.removeItem(RELOAD_GUARD_KEY)
			return
		}

		if (sessionStorage.getItem(RELOAD_GUARD_KEY)) return
		sessionStorage.setItem(RELOAD_GUARD_KEY, '1')
		window.location.reload()
	} catch (e) {
		// сеть недоступна/файл не найден — не мешаем работе приложения
	}
}
