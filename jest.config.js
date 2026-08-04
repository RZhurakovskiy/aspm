// jest.config.js
module.exports = {
	// Указываем среду тестирования
	testEnvironment: 'jsdom', // или 'node' если не тестируете DOM напрямую

	// Указываем, где искать тестовые файлы
	testMatch: [
		'**/tests/unit/**/*.spec.(js|jsx|ts|tsx)|**/__tests__/*.(js|jsx|ts|tsx)',
	],

	// Указываем, какие файлы преобразовывать с помощью jest-transform
	transform: {
		'^.+\\.vue$': '@vue/vue2-jest', // Трансформер для Vue 2.7 SFC
		'^.+\\.jsx?$': 'babel-jest', // Используем babel-jest для .js и .jsx файлов
		// Если используете TypeScript, добавьте трансформацию для .ts/.tsx
		// '^.+\\.tsx?$': 'ts-jest',
	},

	// Указываем расширения файлов, которые Jest будет искать
	moduleFileExtensions: [
		'js',
		'jsx',
		'json',
		// сообщаем Jest, что файлы .vue - это модули
		'vue',
	],

	// Указываем, как Jest должен резолвить импорты модулей
	moduleNameMapper: {
		// Если используете псевдонимы в webpack (например, @ для src)
		'^@/(.*)$': '<rootDir>/src/$1',
		// Имитируем стилевые файлы и другие ресурсы, если они импортируются
		'\\.(css|less|scss|sass)$': 'identity-obj-proxy',
		// Имитируем статические файлы (изображения, шрифты и т.д.)
		'\\.(jpg|jpeg|png|gif|webp|svg|eot|woff|woff2|ttf|mp3)$':
			'<rootDir>/__mocks__/fileMock.js',
	},

	// --- ДОБАВЛЕНО: Разрешаем трансформацию для axios ---
	transformIgnorePatterns: [
		'node_modules/(?!(axios)/)', // Jest НЕ будет игнорировать axios, позволяя ему быть трансформированным
	],
	// --- КОНЕЦ ДОБАВЛЕНИЯ ---

	// Настройки для покрытия кода (опционально)
	collectCoverage: false, // Установите true, если хотите собирать покрытие
	collectCoverageFrom: [
		'src/**/*.{js,vue}',
		'!src/main.js',
		'!src/router/index.js', // Исключаем файлы, которые не нужно тестировать
		// Добавьте другие исключения по необходимости
	],
	coverageDirectory: '<rootDir>/tests/unit/coverage',

	// Путь к файлу setup, если он нужен
	setupFilesAfterEnv: ['<rootDir>/tests/unit/setup.js'],
}
