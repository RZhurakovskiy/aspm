// Один адрес: без пробелов и лишних «@», с доменом и зоной от 2 букв
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

/**
 * Проверяет, что строка - один корректный email (пробелы по краям игнорируются).
 * @param {*} value
 * @returns {boolean}
 */
export function isValidEmail(value) {
	return typeof value === "string" && EMAIL_PATTERN.test(value.trim())
}
