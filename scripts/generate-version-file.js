// Пишется после vue-cli-service build: version.json — статичный файл в dist,
// значение — semver из package.json (его же bundle знает о себе через прямой
// импорт package.json). Сверяется в checkAppVersion.js, чтобы понять, что на
// сервере лежит более новая сборка, чем та, что сейчас открыта у пользователя.
const fs = require('fs')
const path = require('path')
const packageJson = require('../package.json')

fs.writeFileSync(
	path.join(__dirname, '..', process.argv[2] || 'dist', 'version.json'),
	JSON.stringify({ version: packageJson.version })
)
