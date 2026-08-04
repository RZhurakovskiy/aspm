const fs = require('fs')
const path = require('path')

fs.copyFileSync(
	path.join(__dirname, '../../RELEASE_NOTES.json'),
	path.join(__dirname, '../dist/RELEASE_NOTES.json')
)
