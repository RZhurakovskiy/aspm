const fs = require('fs')
const path = require('path')

const SRC_DIR = path.resolve(__dirname, '../../../src')
const MIN_DUPLICATE_LINES = 8
const MAX_DUPLICATE_LINES = 12
const MAX_FILE_LINES = 1000
const MAX_REPORTED_GROUPS = 50
const FILE_EXTENSIONS = ['.vue', '.js', '.ts']

function getFiles(dir) {
	const files = []
	if (!fs.existsSync(dir)) return files
	const items = fs.readdirSync(dir)
	for (const item of items) {
		const fullPath = path.join(dir, item)
		const stat = fs.statSync(fullPath)
		if (stat.isDirectory()) {
			files.push(...getFiles(fullPath))
		} else if (FILE_EXTENSIONS.some(ext => fullPath.endsWith(ext))) {
			files.push(fullPath)
		}
	}
	return files
}

function extractScriptFromVue(content) {
	const match = content.match(/<script[^>]*>([\s\S]*?)<\/script>/i)
	return match ? match[1] : ''
}

function getLineBlocks(lines, blockSize) {
	const blocks = []
	for (let i = 0; i <= lines.length - blockSize; i++) {
		blocks.push({
			startLine: i,
			content: lines.slice(i, i + blockSize).join('\n'),
		})
	}
	return blocks
}

function normalizeCode(str) {
	return str
		.replace(/\s+/g, ' ')
		.replace(/^\s+|\s+$/g, '')
		.replace(/;$/, '')
}

function analyzeFile(filePath) {
	let content
	try {
		content = fs.readFileSync(filePath, 'utf8')
	} catch (e) {
		return []
	}

	if (filePath.endsWith('.vue')) {
		content = extractScriptFromVue(content)
		if (!content) return []
	}

	const lines = content.split(/\r\n|\r|\n/)
	if (lines.length > MAX_FILE_LINES) {
		return []
	}

	const fileBlocks = []

	for (
		let size = MIN_DUPLICATE_LINES;
		size <= Math.min(MAX_DUPLICATE_LINES, lines.length);
		size++
	) {
		const blocks = getLineBlocks(lines, size)
		for (const block of blocks) {
			if (block.content.trim() === '') continue
			fileBlocks.push({
				filePath,
				startLine: block.startLine + 1,
				endLine: block.startLine + size,
				rawContent: block.content,
				normalizedContent: normalizeCode(block.content),
			})
		}
	}

	return fileBlocks
}

function main() {
	console.log(
		`🔍 Поиск дублирующегося кода (${MIN_DUPLICATE_LINES}–${MAX_DUPLICATE_LINES} строк)...`
	)
	console.log(` Сканируется: ${SRC_DIR}\n`)

	const allFiles = getFiles(SRC_DIR)
	if (allFiles.length === 0) {
		console.log('❌ Не найдено подходящих файлов.')
		return
	}

	console.log(` Найдено файлов: ${allFiles.length}`)

	const allBlocks = []
	for (let i = 0; i < allFiles.length; i++) {
		if (i % 50 === 0) {
			process.stdout.write(`\rОбработано файлов: ${i}/${allFiles.length}`)
		}
		allBlocks.push(...analyzeFile(allFiles[i]))
	}
	console.log(`\rОбработано файлов: ${allFiles.length}/${allFiles.length}`)

	console.log(` Блоков для анализа: ${allBlocks.length.toLocaleString()}`)

	const duplicatesMap = new Map()

	for (const block of allBlocks) {
		const key = block.normalizedContent
		if (!duplicatesMap.has(key)) {
			duplicatesMap.set(key, [])
		}
		duplicatesMap.get(key).push(block)
	}

	const duplicates = Array.from(duplicatesMap.values())
		.filter(blocks => {
			const uniqueFiles = new Set(blocks.map(b => b.filePath))
			return blocks.length >= 2 && uniqueFiles.size >= 2
		})
		.slice(0, MAX_REPORTED_GROUPS)

	if (duplicates.length === 0) {
		console.log('\n Дублирующегося кода не найдено!')
		return
	}

	console.log(
		`\n Найдено групп дубликатов: ${duplicates.length} (показаны первые ${MAX_REPORTED_GROUPS})\n`
	)

	for (let groupIndex = 0; groupIndex < duplicates.length; groupIndex++) {
		const group = duplicates[groupIndex]
		const firstOccurrence = group[0]
		console.log(
			`--- Дубликат #${groupIndex + 1} (${
				firstOccurrence.rawContent.split('\n').length
			} строк) ---`
		)
		for (const occurrence of group) {
			console.log(
				`${path.relative(process.cwd(), occurrence.filePath)} (${
					occurrence.startLine
				}-${occurrence.endLine})`
			)
		}
		console.log(
			'Код:\n' +
				firstOccurrence.rawContent
					.split('\n')
					.map(
						(line, i) =>
							`  ${String(firstOccurrence.startLine + i).padStart(3)} | ${line}`
					)
					.join('\n')
		)
		console.log('')
	}

	console.log(
		`Совет: вынесите повторяющийся код в миксин, утилиту или компонент.`
	)
}

main()
