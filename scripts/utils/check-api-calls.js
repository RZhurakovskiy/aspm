const fs = require('fs')
const path = require('path')

const projectRoot = path.resolve(__dirname, '../../src/')
const vuexPath = path.resolve(projectRoot, 'store')

const httpPatterns = [
	/axios\./,
	/httpServer\./,
	/fetch\(/,
	/\$http\./,
	/this\.\$http/,
	/Vue\.http/,
	/fetchApi/,
	/api\./,
]

function findApiCalls(dir, isVuex = false) {
	const results = []
	let files

	try {
		files = fs.readdirSync(dir)
	} catch (err) {
		console.error(`Ошибка чтения директории: ${dir}`)
		return results
	}

	for (const file of files) {
		const filePath = path.join(dir, file)
		let stat

		try {
			stat = fs.statSync(filePath)
		} catch (err) {
			continue
		}

		if (stat.isDirectory()) {
			const nextIsVuex = isVuex || dir.includes(path.join('src', 'store'))
			results.push(...findApiCalls(filePath, nextIsVuex))
		} else if (file.endsWith('.js') || file.endsWith('.vue')) {
			let content
			try {
				content = fs.readFileSync(filePath, 'utf8')
			} catch (err) {
				continue
			}

			const lines = content.split('\n')
			lines.forEach((line, index) => {
				const trimmedLine = line.trim()
				const hasApiCall = httpPatterns.some(pattern =>
					pattern.test(trimmedLine)
				)

				if (hasApiCall) {
					const cleanLine = trimmedLine.replace(/\/\/.*/, '').trim()

					results.push({
						file: path.relative(projectRoot, filePath),
						line: index + 1,
						code: cleanLine,
						isVuex,
					})
				}
			})
		}
	}

	return results
}

// Генерация HTML отчета
function generateHtmlReport(stats) {
	return `
	<!DOCTYPE html>
	<html>
	<head>
		<title>API Calls Report</title>
		<meta charset="utf-8">
		<style>
			:root {
				--primary-color: #2d2d2d;
				--secondary-color: #7C919E; 
				--light-gray: #f5f5f5;
				--medium-gray: #e0e0e0;
				--dark-gray: #666666;
			}
			
			body { 
				font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
				margin: 0; 
				padding: 20px; 
				background: var(--light-gray); 
				color: #333;
			}
			
			.container { 
				max-width: 600px; 
				margin: 0 auto; 
				background: white; 
				padding: 30px; 
				border-radius: 8px; 
				box-shadow: 0 2px 10px rgba(0,0,0,0.1); 
				text-align: center;
			}
			
			.header { 
				margin-bottom: 30px; 
			}
			
			.header h1 {
				color: var(--primary-color);
				margin-bottom: 10px;
			}
			
			.stats-grid { 
				display: grid; 
				grid-template-columns: 1fr 1fr; 
				gap: 20px; 
				margin: 30px 0;
			}
			
			.stat-item { 
				padding: 25px; 
				background: white; 
				border-radius: 6px; 
				box-shadow: 0 1px 3px rgba(0,0,0,0.1);
				border: 1px solid var(--secondary-color);
			}
			
			.stat-number { 
				font-size: 2.5em; 
				font-weight: 700; 
				color: var(--primary-color);
				margin-bottom: 10px;
			}
			
			.stat-label { 
				color: var(--dark-gray); 
				font-size: 1.1em;
			}
			
			.total {
				background: var(--secondary-color);
				color: white;
				padding: 20px;
				border-radius: 6px;
				margin-top: 20px;
			}
			
			.total-number {
				font-size: 3em;
				font-weight: 700;
				margin: 10px 0;
			}
		</style>
	</head>
	<body>
		<div class="container">
			<div class="header">
				<h1>Анализ API вызовов</h1>
				<p>Отчет о распределении API вызовов в проекте</p>
			</div>
			
			<div class="stats-grid">
				<div class="stat-item">
					<div class="stat-number">${stats.vuexCount}</div>
					<div class="stat-label">API вызовов в Vuex</div>
				</div>
				<div class="stat-item">
					<div class="stat-number">${stats.nonVuexCount}</div>
					<div class="stat-label">API вызовов вне Vuex</div>
				</div>
			</div>
			
			<div class="total">
				<div>Общее количество API вызовов</div>
				<div class="total-number">${stats.totalCount}</div>
			</div>
		</div>
	</body>
	</html>
	`
}

// === Запуск ===
try {
	console.log('Поиск API-вызовов в проекте...')
	const allCalls = findApiCalls(projectRoot)

	const vuexCalls = allCalls.filter(call => call.isVuex)
	const nonVuexCalls = allCalls.filter(call => !call.isVuex)

	const stats = {
		vuexCount: vuexCalls.length,
		nonVuexCount: nonVuexCalls.length,
		totalCount: allCalls.length,
	}

	const reportsDir = path.join(__dirname, 'reports')
	if (!fs.existsSync(reportsDir)) {
		fs.mkdirSync(reportsDir, { recursive: true })
	}

	const htmlReport = generateHtmlReport(stats)

	const reportPath = path.join(reportsDir, 'api-report.html')
	fs.writeFileSync(reportPath, htmlReport)

	console.log(`HTML отчет сохранен: ${reportPath}`)

	console.log(`Статистика:`)
	console.log(`   Всего вызовов в Vuex: ${vuexCalls.length}`)
	console.log(`   Всего вызовов вне Vuex: ${nonVuexCalls.length}`)
	console.log(`   Общее количество API вызовов: ${allCalls.length}`)
} catch (err) {
	console.error('Произошла ошибка при выполнении скрипта:')
	console.error(err.message || err)
}
