const fs = require("fs")
const path = require("path")

const DOCS_DIR = path.resolve(__dirname, "docs")

const files = fs.readdirSync(DOCS_DIR).filter(file => file.endsWith(".html"))

files.forEach(file => {
	let componentName = file.replace(/\.vue\.html$|module-|.html/g, "")

	componentName = componentName.toLowerCase()

	const targetDir = path.join(DOCS_DIR, componentName)

	if (!fs.existsSync(targetDir)) {
		fs.mkdirSync(targetDir)
	}

	const oldPath = path.join(DOCS_DIR, file)
	const newPath = path.join(targetDir, file)

	fs.renameSync(oldPath, newPath)
})
