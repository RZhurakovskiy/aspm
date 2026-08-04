// src/utils/networkMonitor.js
const handleConnectionChange = () => {
	if (!navigator.onLine) {
		console.warn('Нет подключения к интернету. Ожидание восстановления...')
	} else {
		console.log('Подключение к интернету восстановлено. Перезагрузка...')
		location.reload()
	}
}

export function initNetworkMonitoring() {
	window.addEventListener('online', handleConnectionChange)
	window.addEventListener('offline', handleConnectionChange)

	// Проверка при старте
	if (!navigator.onLine) {
		console.warn('Нет подключения к интернету')
	} else {
		console.warn('Подключение к интернету есть')
	}
}
