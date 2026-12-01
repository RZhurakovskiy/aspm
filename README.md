# Андон — Frontend

Клиентское приложение системы Андон: визуализация производственных показателей, дефектов, персонала и техобслуживания для площадок группы компаний.

## Стек

- Vue 2.7 + Vuex 3 + Vue Router 3
- Vuetify 2 — UI-компоненты
- Chart.js 4 + vue-chartjs — графики и дашборды
- vue-native-websocket — real-time обновления по WebSocket
- axios — HTTP-клиент
- zod — валидация
- pnpm — пакетный менеджер

## Структура проекта

```
src/
├── api/                 # HTTP/WebSocket клиенты, работа с бэкендом
├── auth/                 # Аутентификация / SSO
├── components/           # Переиспользуемые Vue-компоненты
├── config/                # appEnv.js и др. — конфигурация окружения
├── constants/              # Константы приложения
├── general-functions/       # Общие утилиты
├── mock-data/                # Тестовые данные для разработки
├── plugins/                   # Vue-плагины (Vuetify, toast и т.д.)
├── router/                     # Маршруты Vue Router
├── store/                       # Vuex store (модули)
├── styles/                       # SCSS-стили
├── views/                         # Страницы приложения
├── App.vue
└── main.js
```

## Мультитенантность

Приложение разворачивается на нескольких площадках (тенантах). Сборка одна на все площадки —
рантайм-конфиг (`window.APP_CONFIG`) подставляется при деплое из переменных окружения.

### Как это работает

`public/index.html` подключает `<script src="/config.js"></script>` — этот файл **не хранится в
репозитории**. В `docker-compose.prod.yml` контейнеру `frontend` передаются переменные —
`BASE_URI`, `BASE_DOMAIN`, `BASE_LOCATION`, `SIDEBAR_URL`, `LABEL_DRIVER_URL` (необязательная) — а `scripts/generate-config.sh` (см.
`Dockerfile.prod`) собирает из них `config.js` при каждом запуске контейнера. Значения для каждой
площадки — в `pc_andon_dev/DEPLOY_FRONT_ENV.md`.

`src/config/appEnv.js` читает конфигурацию с приоритетом:

1. `window.APP_CONFIG` (значения из `config.js`, если файл присутствует)
2. `process.env.VUE_APP_*` (значения из `.env.development` / `.env.production`)
3. значения по умолчанию в коде

Для локальной разработки `config.js` не нужен — достаточно `.env.development` (`VUE_APP_BASE_URI` и
т.д.).

## Установка и запуск

```powershell
pnpm install
pnpm run serve        # dev-сервер :8080
pnpm run build         # production-сборка -> /dist
```

## Демо Андона

- `pnpm run serve:demo` открывает текущий интерфейс на `http://127.0.0.1:8081/` с вымышленной производственной площадкой и локальной демосессией.
- `pnpm run build:demo` собирает статический `dist-demo`.

### Показ с рабочего ПК через Docker

На рабочем ПК обновите репозиторий и выполните из его корня команды в Docker с поддержкой Linux-контейнеров.

```powershell
docker build --platform linux/amd64 -f Dockerfile.demo -t andon-demo:1.25.5 .
docker run -d --pull=never --name andon-demo -p 127.0.0.1:8082:80 andon-demo:1.25.5
```

Откройте [старый Андон на моках](http://127.0.0.1:8082/). Для повторного показа уже созданный контейнер запускается командой `docker start andon-demo`.

При первой сборке Docker скачивает базовые образы и зависимости. После сборки демо работает офлайн.

Для показа нового интерфейса запустите второй контейнер по инструкции MGC‑UI. Презентация откроется на `127.0.0.1:8083/demo/andon/` и будет ссылаться на старый Андон через порт `8082`. [Команды запуска MGC‑UI](https://github.com/RZhurakovskiy/ui-kit-mgc#демо-андона-через-docker)

Этапы реализации и результаты проверок записаны в [плане демо](ANDON_UX_DEMO_PLAN.md).

## Переменные окружения

Скопировать `.env.development` (или создать по образцу) и заполнить значения:

| Переменная | Описание |
|---|---|
| `VUE_APP_BASE_URI` | URL бэкенда — API, WebSocket, proxy maintenance (`http://localhost:8000` в dev) |
| `VUE_APP_BASE_DOMAIN` | Базовый домен для sidebar, production-board и ссылок в меню (`agcru.ad`) |
| `VUE_APP_BASE_LOCATION` | Локация установки (`Bor`, `Jss`, ...) — UI и заголовок `Location-Web` |
| `VUE_APP_SIDEBAR_URL` | URL сервиса sidebar |
| `VUE_APP_LABEL_DRIVER_URL` | Адрес локального драйвера этикеточного принтера для страницы `/LabelPrint` (по умолчанию `http://127.0.0.1:8790`; в проде — `LABEL_DRIVER_URL`) |

Все переменные собираются в `src/config/appEnv.js`. Перед prod-сборкой достаточно изменить `.env.production`.

## Тесты

```powershell
pnpm test:unit              # Jest unit-тесты
pnpm test:unit:watch        # Jest в watch-режиме
pnpm test:unit:coverage     # Jest с покрытием
```

## Документация

```powershell
pnpm docs   # генерация JSDoc в docs/
```

## Docker

- `Dockerfile.dev` — dev-контейнер (`pnpm serve`, hot reload)
- `Dockerfile.prod` — multi-stage prod-сборка; на выходе статика + `config.js`, собранный из
  `BASE_URI`/`BASE_DOMAIN`/`BASE_LOCATION`/`SIDEBAR_URL` (`scripts/generate-config.sh`, значения — из
  `docker-compose.prod.yml`)

## Примечание по стеку

Проект написан на Vue 2 — legacy-стек, не переписывается на React (см. регламент разработки ПК, раздел «Frontend», п. про legacy). Требования по API-контрактам, тестам, безопасности и pre-commit hooks из общего регламента ПК применяются в полном объёме.
