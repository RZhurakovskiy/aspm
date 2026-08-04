const fs = require('fs')
const path = require('path')

// === НАСТРОЙКИ ===
const COMPONENTS_DIR = path.resolve(__dirname, '../../../src/components')
const VIEWS_DIR = path.resolve(__dirname, '../../../src/views')
const THRESHOLD_LINES = 300
const TOP_N = 10

// === ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ===

function getFiles(dir, ext = '.vue') {
	const files = []
	if (!fs.existsSync(dir)) return files
	const items = fs.readdirSync(dir)
	for (const item of items) {
		const fullPath = path.join(dir, item)
		const stat = fs.statSync(fullPath)
		if (stat.isDirectory()) {
			files.push(...getFiles(fullPath, ext))
		} else if (fullPath.endsWith(ext)) {
			files.push(fullPath)
		}
	}
	return files
}

function countLines(str) {
	return str.split(/\r\n|\r|\n/).length
}

function parseVueFile(content) {
	const result = {
		template: '',
		script: '',
		style: '',
		scriptContent: '',
		imports: [],
		usedComponents: [],
	}

	const scriptMatch = content.match(/<script[^>]*>([\s\S]*?)<\/script>/i)
	if (scriptMatch) {
		result.scriptContent = scriptMatch[1]
		result.script = scriptMatch[0]

		const importMatches = result.scriptContent.matchAll(
			/import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/g
		)
		for (const match of importMatches) {
			const importedName = match[1]
			const importPath = match[2]
			if (importPath.includes('.vue')) {
				result.imports.push({ name: importedName, path: importPath })
			}
		}

		const componentsMatch = result.scriptContent.match(
			/components\s*:\s*{([\s\S]*?)}/
		)
		if (componentsMatch) {
			const compBlock = componentsMatch[1]
			const compNames = compBlock.match(/\b(\w+)\s*:/g)
			if (compNames) {
				result.usedComponents = compNames.map(n => n.replace(':', '').trim())
			}
		}
	}

	const templateMatch = content.match(/<template[^>]*>([\s\S]*?)<\/template>/i)
	if (templateMatch) {
		result.template = templateMatch[0]
	}

	const styleMatch = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i)
	if (styleMatch) {
		result.style = styleMatch[0]
	}

	return result
}

// === ОСНОВНАЯ ЛОГИКА ===

function analyzeComponent(filePath) {
	const content = fs.readFileSync(filePath, 'utf8')
	const parsed = parseVueFile(content)

	const totalLines = countLines(content)
	const templateLines = parsed.template ? countLines(parsed.template) : 0
	const scriptLines = parsed.script ? countLines(parsed.script) : 0
	const styleLines = parsed.style ? countLines(parsed.style) : 0

	return {
		filePath,
		fileName: path.basename(filePath),
		totalLines,
		templateLines,
		scriptLines,
		styleLines,
		imports: parsed.imports,
		usedComponents: parsed.usedComponents,
	}
}

function main() {
	console.log('Анализ размера компонентов...\n')

	let allFiles = []
	if (fs.existsSync(COMPONENTS_DIR)) {
		allFiles = allFiles.concat(getFiles(COMPONENTS_DIR))
	}
	if (fs.existsSync(VIEWS_DIR)) {
		allFiles = allFiles.concat(getFiles(VIEWS_DIR))
	}

	if (allFiles.length === 0) {
		console.log('Не найдено .vue файлов в src/components/ и src/views/')
		return
	}

	const components = allFiles.map(analyzeComponent)
	const heavyComponents = components.filter(c => c.totalLines > THRESHOLD_LINES)
	const sortedBySize = components
		.sort((a, b) => b.totalLines - a.totalLines)
		.slice(0, TOP_N)

	// === ВЫВОД ===

	console.log(`Всего компонентов: ${components.length}`)
	console.log(
		`⚠️  "Тяжёлых" компонентов (> ${THRESHOLD_LINES} строк): ${heavyComponents.length}\n`
	)

	if (heavyComponents.length > 0) {
		console.log(`Компоненты, требующие рефакторинга:\n`)
		heavyComponents.forEach(comp => {
			console.log(
				`• ${comp.fileName} → ${comp.totalLines} строк ` +
					`(template: ${comp.templateLines}, script: ${comp.scriptLines}, style: ${comp.styleLines})`
			)
		})
		console.log('')
	}

	console.log(`Топ-${TOP_N} самых больших компонентов:\n`)
	sortedBySize.forEach((comp, i) => {
		console.log(`${i + 1}. ${comp.fileName} → ${comp.totalLines} строк`)
		if (comp.usedComponents.length > 0) {
			console.log(`   Использует компоненты: ${comp.usedComponents.join(', ')}`)
		}
		if (comp.imports.length > 0) {
			console.log(`   Импорты: ${comp.imports.map(i => i.name).join(', ')}`)
		}
		console.log('')
	})

	// === Экспорт в JSON ===
	const reportPath = path.resolve(__dirname, 'component-size-report.json')
	fs.writeFileSync(reportPath, JSON.stringify(components, null, 2))
	console.log(`Отчёт сохранён: ${reportPath}`)
}

main()
