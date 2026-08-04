/**
 * @file Маска даты и времени ДД.ММ.ГГГГ, ЧЧ:мм:сс для полей «Начало» и «Окончание».
 */

const MAX_DIGITS = 14

/**
 * @description Применяет маску к вводу: оставляет только цифры и вставляет разделители.
 * @param {string} input - Строка из поля ввода
 * @returns {string} Строка в формате ДД.ММ.ГГГГ, ЧЧ:мм:сс (или неполная при наборе)
 */
export function applyDateTimeMask(input) {
	if (input == null || typeof input !== 'string') return ''
	const digits = input.replace(/\D/g, '').slice(0, MAX_DIGITS)
	if (digits.length === 0) return ''

	let result = ''
	if (digits.length >= 1) result += digits[0]
	if (digits.length >= 2) result += digits[1] + '.'
	if (digits.length >= 3) result += digits[2]
	if (digits.length >= 4) result += digits[3] + '.'
	if (digits.length >= 5) result += digits[4]
	if (digits.length >= 6) result += digits[5]
	if (digits.length >= 7) result += digits[6]
	if (digits.length >= 8) result += digits[7] + ', '
	if (digits.length >= 9) result += digits[8]
	if (digits.length >= 10) result += digits[9] + ':'
	if (digits.length >= 11) result += digits[10]
	if (digits.length >= 12) result += digits[11] + ':'
	if (digits.length >= 13) result += digits[12]
	if (digits.length >= 14) result += digits[13]

	return result
}

/**
 * @description Парсит строку в формате ДД.ММ.ГГГГ, ЧЧ:мм или ДД.ММ.ГГГГ, ЧЧ:мм:сс в Date (локальное время).
 * @param {string} value - Строка с маской
 * @returns {Date|null} Объект Date или null при невалидной строке
 */
export function parseDateTimeMask(value) {
	if (value == null || typeof value !== 'string') return null
	const s = value.trim()
	const matchWithSeconds = s.match(
		/^(\d{1,2})\.(\d{1,2})\.(\d{4}),\s*(\d{1,2}):(\d{2}):(\d{2})$/,
	)
	if (matchWithSeconds) {
		const [, day, month, year, hour, minute, second] =
			matchWithSeconds.map(Number)
		if (day < 1 || day > 31) return null
		if (month < 1 || month > 12) return null
		if (hour > 23 || minute > 59 || second > 59) return null
		const date = new Date(year, month - 1, day, hour, minute, second, 0)
		if (
			date.getFullYear() !== year ||
			date.getMonth() !== month - 1 ||
			date.getDate() !== day
		)
			return null
		return date
	}
	if (s.length < 16) return null
	const match = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}),\s*(\d{1,2}):(\d{2})$/)
	if (!match) return null
	const [, day, month, year, hour, minute] = match.map(Number)
	if (day < 1 || day > 31) return null
	if (month < 1 || month > 12) return null
	if (hour > 23 || minute > 59) return null
	const date = new Date(year, month - 1, day, hour, minute, 0, 0)
	if (
		date.getFullYear() !== year ||
		date.getMonth() !== month - 1 ||
		date.getDate() !== day
	)
		return null
	return date
}

/**
 * @description Форматирует Date в строку для отображения ДД.ММ.ГГГГ, ЧЧ:мм:сс.
 * @param {Date|string|number} value - Дата (объект, ISO-строка или timestamp)
 * @returns {string} Строка для отображения в поле
 */
export function formatDateTimeToMask(value) {
	if (value == null || value === '') return ''
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return ''
	const day = String(date.getDate()).padStart(2, '0')
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const year = date.getFullYear()
	const hour = String(date.getHours()).padStart(2, '0')
	const minute = String(date.getMinutes()).padStart(2, '0')
	const second = String(date.getSeconds()).padStart(2, '0')
	return `${day}.${month}.${year}, ${hour}:${minute}:${second}`
}

/**
 * @description Форматирует Date в строку ДД.ММ.ГГГГ, ЧЧ:мм (без секунд).
 * @param {Date|string|number} value - Дата (объект, ISO-строка или timestamp)
 * @returns {string} Строка для отображения в поле
 */
export function formatDateTimeToMaskNoSeconds(value) {
	if (value == null || value === '') return ''
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return ''
	const day = String(date.getDate()).padStart(2, '0')
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const year = date.getFullYear()
	const hour = String(date.getHours()).padStart(2, '0')
	const minute = String(date.getMinutes()).padStart(2, '0')
	return `${day}.${month}.${year}, ${hour}:${minute}`
}

const TIME_DIGITS = 4

/**
 * @description Применяет маску к вводу времени: только цифры, формат ЧЧ:мм.
 * @param {string} input - Строка из поля ввода
 * @returns {string} Строка в формате ЧЧ:мм
 */
export function applyTimeMask(input) {
	if (input == null || typeof input !== 'string') return ''
	const digits = input.replace(/\D/g, '').slice(0, TIME_DIGITS)
	if (digits.length === 0) return ''
	let result = ''
	if (digits.length >= 1) result += digits[0]
	if (digits.length >= 2) result += digits[1] + ':'
	if (digits.length >= 3) result += digits[2]
	if (digits.length >= 4) result += digits[3]
	return result
}
