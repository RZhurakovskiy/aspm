# Frontend

Vue.js 2 приложение — интерфейс системы андон.

## Стек

- Vue 2 + Vuex + Vue Router
- Vuetify — UI компоненты
- Chart.js + vue-chartjs — графики
- vue-native-websocket — real-time обновления

## Запуск

```powershell
pnpm install
pnpm run serve       # dev server :8080
pnpm run build       # production build → /dist
```

## Тесты

```powershell
pnpm test:unit       # Jest unit-тесты
pnpm test:e2e        # Cypress E2E тесты
```

## Окружение

```powershell
Copy-Item .env.example .env.development
# заполнить значения
```

| Переменная | Описание |
|---|---|
| `VUE_APP_BASE_URI` | URL бэкенда — API, WebSocket, proxy maintenance (`http://localhost:8000` в dev) |
| `VUE_APP_BASE_DOMAIN` | Базовый домен для sidebar, production-board и ссылок в меню (`agcru.ad`) |
| `VUE_APP_BASE_LOCATION` | Локация установки (`Jss`, `Bor`, ...) — UI и заголовок `Location-Web` |

Все URL собираются в `src/config/appEnv.js` из этих переменных. Перед prod-сборкой достаточно изменить `.env.production`.
