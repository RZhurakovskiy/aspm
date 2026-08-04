const fs = require('fs')
const path = require('path')

const COMPONENTS_DIR = path.resolve(__dirname, '../../../src/components')
const SRC_DIR = path.resolve(__dirname, '../../../src')

function extractComponentNameFromContent(content) {
	const nameMatch = content.match(/name\s*:\s*['"]([^'"]+)['"]/)
	if (nameMatch) {
		return nameMatch[1]
	}
	return null
}

function getActualComponentName(filePath) {
	const content = fs.readFileSync(filePath, 'utf8')
	const nameFromCode = extractComponentNameFromContent(content)
	if (nameFromCode) {
		return nameFromCode
	}

	return path.basename(filePath, '.vue')
}

function toKebabCase(str) {
	return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
}

function getComponentFiles(dir) {
	const files = []
	if (!fs.existsSync(dir)) return files
	const items = fs.readdirSync(dir)
	for (const item of items) {
		const fullPath = path.join(dir, item)
		const stat = fs.statSync(fullPath)
		if (stat.isDirectory()) {
			files.push(...getComponentFiles(fullPath))
		} else if (item.endsWith('.vue')) {
			files.push(fullPath)
		}
	}
	return files
}

function isComponentUsed(pascalName, searchDir) {
	const kebabName = toKebabCase(pascalName)
	const patterns = [
		new RegExp(`['"]${pascalName}['"]\\s*:\\s*[A-Za-z]`),

		new RegExp(`<${pascalName}\\b`, 'i'),
		new RegExp(`</${pascalName}>`, 'i'),
		new RegExp(`<${kebabName}\\b`, 'i'),
		new RegExp(`</${kebabName}>`, 'i'),

		new RegExp(`Vue\\.component\\(['"]${pascalName}['"]`),
		new RegExp(`Vue\\.component\\(['"]${kebabName}['"]`),

		new RegExp(`\\b${pascalName}\\s*\\(`),
	]

	function scan(dir) {
		if (!fs.existsSync(dir)) return false
		const items = fs.readdirSync(dir)
		for (const item of items) {
			const fullPath = path.join(dir, item)
			const stat = fs.statSync(fullPath)
			if (stat.isDirectory()) {
				if (scan(fullPath)) return true
			} else if (['.vue', '.js', '.ts'].some(ext => fullPath.endsWith(ext))) {
				try {
					const content = fs.readFileSync(fullPath, 'utf8')
					for (const pattern of patterns) {
						if (pattern.test(content)) {
							return true
						}
					}
				} catch (e) {}
			}
		}
		return false
	}

	return scan(searchDir)
}

function main() {
	if (!fs.existsSync(COMPONENTS_DIR)) {
		console.error(` Папка не найдена: ${COMPONENTS_DIR}`)
		process.exit(1)
	}

	const componentFiles = getComponentFiles(COMPONENTS_DIR)
	const unused = []

	console.log(` Найдено компонентов: ${componentFiles.length}`)
	console.log('Анализ использования...\n')

	for (const file of componentFiles) {
		const actualName = getActualComponentName(file)
		if (!isComponentUsed(actualName, SRC_DIR)) {
			unused.push({ name: actualName, path: file })
		}
	}

	if (unused.length === 0) {
		console.log(' Все компоненты используются!')
	} else {
		console.log(` Найдено неиспользуемых компонентов: ${unused.length}\n`)
		unused.forEach(comp => {
			console.log(`- ${comp.name} → ${path.relative(process.cwd(), comp.path)}`)
		})
	}
}

main()
