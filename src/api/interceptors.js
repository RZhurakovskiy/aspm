// src/api/interceptors.js
import router, { defaultLoginRouteName } from '@/router'

let reloadTriggered = false

// сохраняет значение в localStorage и, если оно поменялось с прошлого раза
// (бэк/релиз задеплоили новую версию, пока вкладка была открыта) — перезагружает страницу
function storeAndReloadIfChanged(key, newValue) {
	const previousValue = localStorage.getItem(key)
	localStorage.setItem(key, newValue)

	if (previousValue && previousValue !== newValue && !reloadTriggered) {
		reloadTriggered = true
		window.location.reload()
	}
}

function handleResponseHeaders(headers = {}) {
	const serverVersion = headers['x-server-version']
	if (serverVersion) {
		storeAndReloadIfChanged('versionServer', serverVersion)
	}

	const releaseVersion = headers['x-release-version']
	if (releaseVersion) {
		storeAndReloadIfChanged('releaseVersion', releaseVersion)
	}
}

export function setupResponseInterceptor(httpClient) {
	httpClient.interceptors.response.use(
		response => {
			handleResponseHeaders(response.headers)
			return response
		},
		error => {
			const currentRoute = router.currentRoute

			if (error.response?.headers) {
				handleResponseHeaders(error.response.headers)
			}

			if (['Login', 'Login2', 'LoginBor'].includes(currentRoute.name)) {
				return Promise.reject(error)
			}

			if (error.response?.status === 401) {
				router.push({ name: defaultLoginRouteName })
			}

			return Promise.reject(error)
		}
	)
}
