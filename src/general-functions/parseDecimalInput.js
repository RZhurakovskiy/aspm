/**
 * Приводит введённое пользователем число к формату с точкой ("13,6" -> 13.6).
 * В полях "Брак, %" / "Норма выработки" (Администрирование моделей и артиклей)
 * можно ввести значение через запятую — так его не примет числовое поле
 * type="number" (yeld/ku в диалогах наработки смены), и значение молча не
 * подставится при открытии смены.
 * @param {string|number|null|undefined} value
 * @returns {number|null}
 */
export function parseDecimalInput(value) {
	if (value === null || value === undefined || value === "") {
		return null
	}
	const normalized = String(value).trim().replace(",", ".")
	const parsed = Number(normalized)
	return Number.isFinite(parsed) ? parsed : null
}
