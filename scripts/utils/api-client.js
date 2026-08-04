const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');
const config = require('../config');

class ApiClient {
	constructor() {
		this.client = axios.create({
			baseURL: config.apiUrl,
			headers: {
				'Content-Type': 'application/json',
				...config.headers,
			},
			timeout: 15000,
		});

		if (config.cookies) {
			const cookieString = Object.entries(config.cookies)
				.map(([key, value]) => `${key}=${value}`)
				.join('; ');
			this.client.defaults.headers.Cookie = cookieString;
		}

		this.client.interceptors.request.use(request => {
			console.log('Отправляю запрос:', {
				method: request.method?.toUpperCase(),
				url: (request.baseURL || '') + request.url,
				data: request.data,
			});
			return request;
		});

		this.client.interceptors.response.use(
			response => {
				console.log('Успешный ответ:', {
					status: response.status,
					statusText: response.statusText,
				});
				return response;
			},
			error => {
				if (error.response) {
					console.log('Ошибка ответа:', {
						status: error.response.status,
						statusText: error.response.statusText,
						data: error.response.data,
					});
				} else if (error.request) {
					console.log('Ошибка запроса:', error.message);
				} else {
					console.log('Ошибка:', error.message);
				}
				return Promise.reject(error);
			}
		);
	}

	async makeRequest(endpointConfig) {
		try {
			console.log(`Запрашиваю данные с: ${endpointConfig.url}`);

			const response = await this.client({
				method: endpointConfig.method,
				url: endpointConfig.url,
				data: endpointConfig.payload,
				withCredentials: true,
			});

			return response.data;
		} catch (error) {
			console.error(
				`Ошибка при запросе к ${endpointConfig.url}:`,
				error.message
			);
			throw error;
		}
	}

	async saveFixture(endpointName, data) {
		try {
			const outputPath = path.join(config.outputDir, endpointName);

			await fs.mkdir(outputPath, { recursive: true });

			const fileName = path.join(outputPath, 'latest.js');
			const content = `// Автоматически сгенерированная фикстура от ${new Date().toISOString()}
export default ${JSON.stringify(data, null, 2)};`;

			await fs.writeFile(fileName, content);
			console.log(`Фикстура сохранена: ${fileName}`);

			const jsonFileName = path.join(outputPath, 'latest.json');
			await fs.writeFile(jsonFileName, JSON.stringify(data, null, 2));
			console.log(`JSON фикстура сохранена: ${jsonFileName}`);
		} catch (error) {
			console.error(`Ошибка при сохранении фикстуры:`, error.message);
			throw error;
		}
	}

	async saveFixtureWithTimestamp(endpointName, data) {
		try {
			const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
			const outputPath = path.join(config.outputDir, endpointName);

			await fs.mkdir(outputPath, { recursive: true });

			const fileName = path.join(outputPath, `fixture-${timestamp}.js`);
			const content = `// Фикстура от ${new Date().toISOString()}
export default ${JSON.stringify(data, null, 2)};`;

			await fs.writeFile(fileName, content);
			console.log(`Фикстура с таймстемпом сохранена: ${fileName}`);
		} catch (error) {
			console.error(
				`Ошибка при сохранении фикстуры с таймстемпом:`,
				error.message
			);
			throw error;
		}
	}
}

module.exports = ApiClient;
