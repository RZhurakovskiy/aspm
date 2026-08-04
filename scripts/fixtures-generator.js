#!/usr/bin/env node

const ApiClient = require('./utils/api-client');
const config = require('./config');
const fs = require('fs').promises;
const path = require('path');

async function main() {
	console.log('Начинаю генерацию фикстур...');

	const client = new ApiClient();

	try {
		await fs.mkdir(config.outputDir, { recursive: true });

		for (const [endpointName, endpointConfig] of Object.entries(
			config.endpoints
		)) {
			console.log(`\n Обрабатываю эндпоинт: ${endpointName}`);

			try {
				const data = await client.makeRequest(endpointConfig);

				await client.saveFixture(endpointName, data);

				await client.saveFixtureWithTimestamp(endpointName, data);

				console.log(`Успешно обработан: ${endpointName}`);
			} catch (error) {
				console.error(`Ошибка при обработке ${endpointName}:`, error.message);
			}
		}

		console.log('\nГенерация фикстур завершена!');
	} catch (error) {
		console.error('Критическая ошибка:', error.message);
		process.exit(1);
	}
}

async function interactiveMode() {
	const readline = require('readline');
	const rl = readline.createInterface({
		input: process.stdin,
		output: process.stdout,
	});

	const client = new ApiClient();

	console.log('Интерактивный режим генератора фикстур');
	console.log('Доступные эндпоинты:');
	Object.keys(config.endpoints).forEach((name, index) => {
		console.log(`${index + 1}. ${name}`);
	});

	rl.question('\nВыберите эндпоинт (введите номер или имя): ', async answer => {
		let endpointName, endpointConfig;

		const index = parseInt(answer) - 1;
		const endpointNames = Object.keys(config.endpoints);

		if (!isNaN(index) && index >= 0 && index < endpointNames.length) {
			endpointName = endpointNames[index];
			endpointConfig = config.endpoints[endpointName];
		} else if (config.endpoints[answer]) {
			endpointName = answer;
			endpointConfig = config.endpoints[answer];
		} else {
			console.log('Неверный выбор');
			rl.close();
			return;
		}

		try {
			console.log(`\nЗапрашиваю данные для: ${endpointName}`);
			const data = await client.makeRequest(endpointConfig);
			await client.saveFixture(endpointName, data);
			await client.saveFixtureWithTimestamp(endpointName, data);
			console.log('Готово!');
		} catch (error) {
			console.error('Ошибка:', error.message);
		}

		rl.close();
	});
}

if (require.main === module) {
	const args = process.argv.slice(2);

	if (args.includes('--interactive') || args.includes('-i')) {
		interactiveMode();
	} else if (args.includes('--help') || args.includes('-h')) {
		console.log(`
Использование:
  node scripts/fixtures-generator.js [опции]

Опции:
  --interactive, -i    Интерактивный режим
  --help, -h          Показать помощь
  (без опций)         Автоматический режим

Примеры:
  node scripts/fixtures-generator.js
  node scripts/fixtures-generator.js --interactive
    `);
	} else {
		main();
	}
}

module.exports = { main, interactiveMode };
