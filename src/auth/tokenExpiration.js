// src/auth/tokenExpiration.js
import router, { defaultLoginRouteName } from '@/router'

const authRouteNames = ['Login', 'Login2', 'LoginBor']

export function startTokenExpirationCheck() {
	const interval = setInterval(() => {
		const expiresTimeInToken = localStorage.getItem('expiresTimeInToken')
		if (!expiresTimeInToken) return

		const currentTime = Date.now()
		const tokenExpiry = Number(expiresTimeInToken)

		if (currentTime > tokenExpiry && !authRouteNames.includes(router.currentRoute.name)) {
			localStorage.removeItem('expiresTimeInToken')
			router.push({ name: defaultLoginRouteName })
		}
	}, 10000)

	return () => clearInterval(interval)
}
