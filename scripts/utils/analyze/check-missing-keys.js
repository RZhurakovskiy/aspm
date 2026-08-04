const fs = require('fs')
const path = require('path')

function findProjectRoot(startPath = __dirname) {
	let current = path.resolve(startPath)
	const root = path.parse(current).root

	while (current !== root) {
		if (fs.existsSync(path.join(current, 'package.json'))) {
			return current
		}
		current = path.dirname(current)
	}

	throw new Error(
		'Не удалось найти корень проекта. Убедитесь, что в структуре есть файл package.json.'
	)
}

function walk(dir, callback, ignoreDirs = ['node_modules', '.git']) {
	if (!fs.existsSync(dir)) return

	const items = fs.readdirSync(dir)
	for (const item of items) {
		const fullPath = path.join(dir, item)
		const stat = fs.statSync(fullPath)

		if (stat.isDirectory()) {
			if (!ignoreDirs.includes(item)) {
				walk(fullPath, callback, ignoreDirs)
			}
		} else {
			callback(fullPath)
		}
	}
}

function hasVForWithoutKey(content) {
	const lines = content.split('\n')
	return lines.some(line => {
		if (line.trim().startsWith('//') || line.trim().startsWith('<!--'))
			return false
		return (
			/v-for/.test(line) && !/:key\s*=/.test(line) && !/v-bind:key/.test(line)
		)
	})
}

try {
	const PROJECT_ROOT = findProjectRoot()
	const SRC_DIR = path.join(PROJECT_ROOT, 'src')

	if (!fs.existsSync(SRC_DIR)) {
		console.error(`Папка src не найдена: ${SRC_DIR}`)
		process.exit(1)
	}

	const vueFiles = []
	walk(SRC_DIR, file => {
		if (file.endsWith('.vue')) {
			vueFiles.push(file)
		}
	})

	if (vueFiles.length === 0) {
		console.warn('Нет .vue файлов в папке src/')
		process.exit(0)
	}

	let found = false
	vueFiles.forEach(file => {
		try {
			const content = fs.readFileSync(file, 'utf8')
			if (hasVForWithoutKey(content)) {
				const relativePath = path.relative(PROJECT_ROOT, file)
				console.warn(`Отсутствует :key в v-for: ${relativePath}`)
				found = true
			}
		} catch (err) {
			console.error(`Ошибка чтения файла ${file}:`, err.message)
		}
	})

	if (!found) {
		console.log('Все v-for имеют корректный :key')
	} else {
		console.log(
			`\n❗ Найдено ${
				vueFiles.filter(f => {
					try {
						return hasVForWithoutKey(fs.readFileSync(f, 'utf8'))
					} catch {
						return false
					}
				}).length
			} проблемных файлов.`
		)
	}
} catch (err) {
	console.error(err.message)
	process.exit(1)
}
