# Локальный стенд без VPN

Postgres с копиями рабочих баз, NATS и бэкенд (`../pc_andon_backend`) в Docker. Бэкенд запускается как
`node index.js` и берёт настройки только из `e2e/docker-compose.yml`, файлы `.env` с адресами рабочих баз
не читает. К рабочим серверам стенд не обращается.

## Что нужно один раз

1. Docker Desktop запущен.
2. Дампы баз лежат в `db_dump/` (папка в `.gitignore`, в git не попадает):
   - `agcprod_*.dump` - основная база Андона;
   - `tr_*.dump` - SAP-база (для площадки Бор).

## Первый запуск

```powershell
# 1. Postgres
docker compose -f e2e/docker-compose.yml up -d postgres

# 2. Базы и загрузка дампов (около 7 минут, без владельцев и прав)
docker exec andon-e2e-postgres psql -U postgres -c "CREATE DATABASE agcprod" -c "CREATE DATABASE tr"
docker exec andon-e2e-postgres sh -c "cd /dumps && pg_restore -U postgres -d agcprod --no-owner --no-privileges -j 4 agcprod_*.dump"
docker exec andon-e2e-postgres sh -c "cd /dumps && pg_restore -U postgres -d tr --no-owner --no-privileges -j 4 tr_*.dump"

# 3. Образ бэкенда и миграции поверх снимка
docker compose -f e2e/docker-compose.yml build backend
docker compose -f e2e/docker-compose.yml run --rm --no-deps backend node_modules/.bin/knex migrate:latest

# 4. Бэкенд (http://localhost:20000), площадка _DEV; для Бора: TENANT=BOR
docker compose -f e2e/docker-compose.yml up -d backend
```

## Фронт

```powershell
pnpm run serve    # http://localhost:8080, адрес бэкенда в .env.development (localhost:20000)
```

Площадка фронта задаётся `VUE_APP_BASE_LOCATION` в `.env.development` (`Jss` или `Bor`). Она должна
совпадать с `TENANT` бэкенда: `_DEV` и Jss, `BOR` и Bor.

## e2e-тесты (Playwright)

Тесты лежат в `e2e/tests/`, конфиг в `e2e/playwright.config.js`. Площадка (Jss или Bor) подменяется
через `/config.js`, поэтому хватает одного dev-сервера. Если он не запущен, Playwright стартует его сам.

1. Учётная запись стенда: скопировать `e2e/.env.example` в `e2e/.env.local` (файл в `.gitignore`) и заполнить.
2. Запуск:

```powershell
pnpm e2e           # проект jss: бэкенд с TENANT=_DEV (по умолчанию)
pnpm e2e:bor       # проект bor: сначала TENANT=BOR docker compose -f e2e/docker-compose.yml up -d backend
pnpm e2e:report    # HTML-отчёт последнего прогона
```

Посмотреть глазами, а не в консоли:

| Команда | Что покажет |
|---|---|
| `pnpm e2e:ui` | окно Playwright: список тестов, живой браузер, перемотка по шагам, запуск отдельного теста (для Bor: `pnpm e2e:ui:bor`) |
| `pnpm e2e:headed` | обычный прогон, но с открытым окном браузера |
| `pnpm e2e:report` | HTML-отчёт; у упавших тестов там скриншот и трассировка (запись всех шагов, запросов и состояния страницы) |

Проект bor нужно гонять на бэкенде с `TENANT=BOR` (поиск по SAP-номеру, SAP-база `tr`); после этого вернуть
`_DEV` командой `docker compose -f e2e/docker-compose.yml up -d backend`. Тесты привязаны к данным дампа
(участок 35 «ПЕЧЬ 1», номер можно сменить через `E2E_AREA_ID`) и ничего не сохраняют в базу, кроме отметки
«окно обновлений прочитано» у тестового пользователя.

Покрыто: вход, открытие журнала НП, панель фильтров, порядок полей и категории брака в ручном добавлении,
справочник артикулов (Jss) и поиск от 7 символов (Bor), переход с кнопки «Групповое пересмотр НП».

## Повседневно

| Действие | Команда |
|---|---|
| Остановить | `docker compose -f e2e/docker-compose.yml down` (данные остаются в томе) |
| Запустить снова | `docker compose -f e2e/docker-compose.yml up -d` |
| Сбросить базы | `docker compose -f e2e/docker-compose.yml down -v`, затем заново с шага 1 |
| Логи бэкенда | `docker logs -f andon-e2e-backend` |

## Важно

- В базах копия рабочих данных (сотрудники, пароли). Том Docker и `db_dump/` остаются на вашем компьютере,
  в репозиторий их не добавлять.
- Внешние интеграции (Influx, прокси техобслуживания, plant-report, Pi.one, 1С) на стенде не настроены.
- Если `pnpm run serve` падает с «project seems to require pnpm but it's not installed», в `PATH` нет
  папки `%APPDATA%\npm`.
