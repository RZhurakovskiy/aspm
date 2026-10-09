import { httpServer } from "@/api/httpClient";
import { API_BASE_URL } from "@/config/appEnv";

// Дополнительный софт для устройств (драйверы, утилиты): /api/software на бэкенде.
// Только просмотр и скачивание, доступно любому вошедшему пользователю. Список софта
// добавляется миграциями, файлы кладутся на сервер вручную - поэтому у файла может быть
// available: false (строка в списке есть, файла на сервере ещё нет).

/**
 * @typedef {Object} SoftwareFile
 * @property {number} id
 * @property {'windows'|'linux'|'macos'} platform
 * @property {string|null} version
 * @property {string} file_name
 * @property {number|null} size - байты, null если файла нет на сервере
 * @property {string|null} sha256
 * @property {boolean} available - можно ли скачать прямо сейчас
 * @property {string} download_url - с префиксом /api, см. getSoftwareDownloadHref
 */

/**
 * @typedef {Object} Software
 * @property {number} id
 * @property {string} code
 * @property {string} title
 * @property {string|null} description
 * @property {SoftwareFile[]} files - всегда хотя бы один
 */

/**
 * Список софта, уже отсортированный бэком (программы по порядку из БД, файлы
 * Windows -> Linux -> macOS, внутри платформы по возрастанию версии).
 * @returns {Promise<Software[]>}
 */
export const fetchSoftware = async () => {
  const response = await httpServer.get("/software");
  return Array.isArray(response?.data) ? response.data : [];
};

/**
 * Прямая ссылка на скачивание файла для <a href>: браузер сам покажет прогресс и сохранит
 * файл, кука авторизации уходит и в dev (sameSite: 'none'). Собирается от API_BASE_URL, а не
 * от download_url: в dev фронт и бэк на разных портах, относительная ссылка /api/... ушла
 * бы на dev-сервер фронта.
 * @param {SoftwareFile} file
 * @returns {string}
 */
export const getSoftwareDownloadHref = (file) =>
  `${API_BASE_URL}/software/files/${file.id}/download`;
