export function resolveShiftTableCellColor(dataItem, rowIndex, tableRowCount) {
	const isDarkRow = rowIndex === 0 || rowIndex >= tableRowCount - 2;
	const color = dataItem?.Series_Development_color;
	if (!isDarkRow) {
		return color || "inherit";
	}
	const normalized = String(color || "")
		.trim()
		.toLowerCase();
	if (!normalized || normalized === "#000" || normalized === "#000000") {
		return "#fff";
	}
	return color;
}
