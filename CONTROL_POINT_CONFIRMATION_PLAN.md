# План: подтверждение контрольных точек на кастомных лейаутах (WebSocket & UI)

## Глоссарий и сокращения (якорь — сверяться в первую очередь при любой неоднозначности)

| Термин / поле                    | Что это                                                                                               | Таблица                                                 | На что ссылается                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| **Обычный лейаут**               | 3D-макет одного участка производства                                                                  | `andon.layouts`                                         | —                                                                |
| **Кастомный лейаут**             | 3D-макет всего производства/цеха целиком (то, что открыто на `CustomChoosenLayout.vue`)               | `andon.parent_layouts`                                  | —                                                                |
| **Точка / область (area)**       | Контрольная точка на **обычном** лейауте                                                              | `andon.andon_areas`                                     | `layout_id` → `andon.layouts.id`                                 |
| `area_id`                        | Ссылка на точку обычного лейаута                                                                      | везде в новых таблицах                                  | → `andon.andon_areas.id`                                         |
| `layout_id`                      | Обычный лейаут-источник точки                                                                         | `andon_areas`, `control_point_confirmations`            | → `andon.layouts.id`                                             |
| **Связка parent+обычный лейаут** | Строка-связка «этот обычный лейаут подключён к этому кастомному»                                      | `andon.children_layouts`                                | `parent_id` → `parent_layouts.id`, `children_id` → `layouts.id`  |
| `children_layout_id`             | ⚠️ id строки-связки из таблицы выше, **НЕ id кастомного лейаута напрямую**                            | `children_layouts_areas`, `control_point_confirmations` | → `andon.children_layouts.id`                                    |
| `parent_layout_id`               | ⚠️ id самого кастомного лейаута напрямую                                                              | `control_point_confirmations`                           | → `andon.parent_layouts.id`                                      |
| **Точка на кастомном лейауте**   | Итоговая посаженная точка (после подтверждения)                                                       | `andon.children_layouts_areas`                          | `children_layout_id` (связка) + `area_id` (точка-источник)       |
| **Заявка / confirmation**        | Запрос на подтверждение добавления точки на конкретный кастомный лейаут                               | `andon.control_point_confirmations`                     | `area_id`, `layout_id`, `children_layout_id`, `parent_layout_id` |
| `confirmation_id`                | Ссылка на заявку (из журнала событий)                                                                 | `andon_audit.control_point_confirmation_events`         | → `andon.control_point_confirmations.id`                         |
| **Инициатор**                    | Кто создал точку на обычном лейауте (`initiator_*` в заявке)                                          | —                                                       | —                                                                |
| **Actor / resolved_by**          | Кто разрешил заявку — подтвердил/отменил/форс-добавил (`actor_*` в журнале, `resolved_by_*` в заявке) | —                                                       | —                                                                |

**Главная ловушка именования:** `children_layout_id` ≠ `parent_layout_id`. Первое — id
строки-связки (`children_layouts`), второе — id самого кастомного лейаута
(`parent_layouts`). У одного кастомного лейаута может быть несколько `children_layout_id`
(по одному на каждый подключённый обычный лейаут), но `parent_layout_id` для них будет
общий.

---

## Контекст и как это ложится на текущую модель данных

Домен уже устроен так, что точка на кастомном лейауте — это не самостоятельная сущность,
а _ссылка_ на точку обычного лейаута:

- `andon.layouts` — обычный лейаут (картинка+название). На нём — точки `andon.andon_areas`
  (`area_title`, `x_percent`/`y_percent`, `layout_id`). Создаются через
  `POST /andon/saveNewcontrolPoint` (`LayoutInterface.vue`).
- `andon.parent_layouts` — кастомный лейаут (своя картинка+название). Это то, что в UI
  называется «кастомный лейаут» и редактируется на экране `SettingUpInformation.vue`
  (route `id` = `parent_layouts.id`).
- `andon.children_layouts` — связка: `parent_id` (→ `parent_layouts.id`) + `children_id`
  (→ `layouts.id`). То есть один или несколько обычных лейаутов «подключены» к кастомному.
- `andon.children_layouts_areas` — сама точка на кастомном лейауте: `children_layout_id`
  (→ `children_layouts.id`, определяет и кастомный лейаут, и лейаут-источник),
  `area_id` (→ `andon_areas.id`, какая именно точка обычного лейаута сюда «посажена»),
  свои `x_percent`/`y_percent`/`title`, статус.

**Вывод (это и есть ответ на «добавление контрольной точки на кастомный лейаут»):**
триггер всей цепочки — создание новой точки на **обычном** лейауте
(`saveNewcontrolPoint`, таблица `andon_areas`). Как только это произошло, для каждого
кастомного лейаута, к которому этот обычный лейаут подключён (`children_layouts.children_id
= layout_id`), должна появиться заявка на подтверждение «добавить/не добавлять эту точку
на этот кастомный лейаут» — это и есть точка «на кастомном лейауте», о которой шла речь
в задаче.

По смыслу (уточнено пользователем): кастомный лейаут (`parent_layouts`) — это 3D-макет
целого производства/цеха; обычные лейауты (`layouts`) — 3D-макеты отдельных участков внутри
этого производства. Экран `CustomChoosenLayout.vue` (`/LayoutsGroup/CustomChoosenLayout/:id`,
`id = parent_layouts.id`) — полноэкранный вьювер этого макета производства, именно на нём
уже сейчас отрисованы все точки со всех подключённых участков.

**Дополнительно (новая вводная):** сейчас этот экран получает статусы/цвета точек не по WS,
а REST-поллингом раз в 10 сек (`getButtonsListByProduction`, `setTimeout`-цикл +
`AbortController`, дергает `POST /andon/getControlPoinsByLayoutIdWithColor_parent`).
Пользователь попросил технически привести это к WS вместе с новой фичей подтверждения —
эта миграция включена в план отдельным блоком шагов (backend-логика самого запроса не
меняется, меняется только способ доставки на фронт).

## Допущения и соглашения (часть подтверждена пользователем явно, часть — дефолты по

аналогии с существующим кодом; поправить можно на любом шаге ниже, не переделывая план
целиком)

- **A1 (подтверждено).** Индикатор/«лампочка» и кнопки «Подтвердить»/«Отменить» —
  на `CustomChoosenLayout.vue`, в правом нижнем углу экрана. Видны и доступны **только
  ролям `администратор`/`менеджер`** — тот же гейт, что уже используется на этом экране
  для `canEditPositions`. Остальным ролям (например, `сотрудник`) индикатор не показывается
  вообще. `SettingUpInformation.vue` (админский экран ручного добавления точек) этой
  фичей не трогаем.
- **A2 (пересмотрено по факту тестирования).** Изначально «Подтвердить» копировало
  `x_percent`/`y_percent` с точки-источника на обычном лейауте — оказалось нерабочим:
  кастомный лейаут показывает всё производство целиком (общий план), обычный —
  один конкретный участок крупным планом; процентная координата на одном изображении
  не имеет ничего общего с координатой на другом, точка вставала бы не туда. Исправлено:
  кнопка «Подтвердить» переименована в «Разместить» — она не сохраняет точку сама, а
  переводит `CustomChoosenLayout.vue` в режим клика по картинке (баннер-подсказка,
  превью-маркер, кнопки «Сохранить»/«Отмена»); координаты берутся из клика, а не
  копируются. То же самое для принудительного добавления из панели аудита — картинка
  кастомного лейаута встроена прямо в диалог `ControlPointAuditView.vue`, позиция тоже
  выбирается кликом. Название точки по умолчанию — по-прежнему
  `"{название кастомного лейаута} - {area_title}"`. Простои (`problem`) на этом шаге не
  выбираются — привязываются позже тем же способом, что и сейчас (без изменений).
- **A3.** WS-механизм — это расширение существующей подписочной инфраструктуры
  (`ws-subscriptions.js`/`ws-polling.js`: подписка на `event+filter`, сервер поллит БД раз
  в N секунд, рассылает изменения всем подписчикам одним запросом к БД). Не отдельный канал
  точечного push. Технически это уже честнее, чем нынешний REST-поллинг: один опрос БД на
  сервере обслуживает сразу всех подписанных клиентов (сейчас — отдельный HTTP-запрос от
  каждого открытого экрана раз в 10 сек).
- **A4.** «WS для всего на этом лейауте» = все данные, которые сейчас **циклически
  переопрашиваются** (статусы/цвета точек), переводятся на WS-подписку. Разовые операции
  остаются на REST: загрузка картинки лейаута (не polling, а один запрос при открытии),
  сохранение позиции точки при drag&drop, confirm/cancel/force-confirm по заявкам —
  запись состояния через REST, WS — только канал чтения/уведомления. Если это неверно
  понято и запись действий тоже должна идти через WS — уточни на этом шаге, текущая
  WS-инфраструктура проекта (`ws-client-handler.js`) поддерживает только
  `subscribe`/`unsubscribe`/`clear`/`page_change`, команд на запись там нет, это отдельная
  по объёму доработка.
- **A5 (уточнено).** «Администратор системы» из п.3 исходной задачи = существующая роль
  `администратор` (см. `Auth/service.js`). Панель аудита — новый backend-модуль + новый
  экран фронтенда. **Смотреть** журнал (кто инициировал/подтвердил/отклонил) доступно
  ролям `администратор` и `менеджер` — так же, как уже гейтуются остальные
  административные кнопки на `LayoutsGroup.vue` (`role != 'сотрудник' && role !=
'наблюдатель'`). **Принудительно добавить** отклонённую точку (force-confirm) —
  только `администратор`, это и было явным требованием исходной задачи (в
  `controlPointConfirmationService.js#forceConfirm` эта проверка уже заложена).
  Точка входа в UI — новая кнопка «Аудит подтверждений» на каждой карточке кастомного
  лейаута в `LayoutsGroup.vue` (список кастомных лейаутов, «Перечень информационных
  табло»), рядом с уже существующими «Перечень ИТ»/«Настройка ИТ», с той же ролевой
  гейткой — открывает новый экран с журналом, отфильтрованным по этому кастомному
  лейауту (`item.id` = `parent_layout_id`).
- **A6 (новое соглашение).** Именование в новом коде — разворачиваем сокращения, никаких
  однобуквенных/усечённых имён функций, переменных, WS-событий и т.п. (например,
  `parentLayoutId`, а не `parent_id`/`pid`). Это касается **только нового кода**: имена уже
  существующих полей БД/эндпоинтов/пропсов (`area_id`, `children_layout_id`,
  `saveNewcontrolPoint_parent` и т.п.) не переименовываем — это отдельная и рискованная
  задача вне объёма этого плана.
- **A7 (новое соглашение).** Каждая новая функция/метод/computed на фронтенде — с JSDoc
  (`/** описание, @param, @returns */`), по аналогии с уже принятым в бэкенде стилем
  (`backend/websocket/*.js` уже используют `@fileoverview`/`@param` — переносим эту же
  практику на новый фронтенд-код, которого раньше в проекте не было).
- **A8 (новое соглашение).** Backend-код держим в существующей архитектуре проекта:
  `router.js` (маршруты) → `controller.js` (HTTP-слой, парсинг `req`/`res`) →
  `package.js`/выделенный сервис-файл (SQL/бизнес-логика через `knex`) → модели —
  наследники `BaseModel`; аудит — в схеме `andon_audit`, без жёстких FK между схемами
  (по аналогии с `andon_audit.auth_event.user_id`); миграции — самодостаточный idempotent
  SQL с саморегистрацией в `andon_audit.migrations_log`, как два последних файла в проекте.

---

## Таблицы БД (готовятся файлом миграции, накатывает пользователь сам)

Изменений в существующих таблицах не требуется. Две новые таблицы:

### `andon.control_point_confirmations` — текущее состояние заявки на подтверждение

(одна строка = одна пара «новая точка обычного лейаута» × «кастомный лейаут, куда её
предлагается добавить»)

| колонка                   | тип                                    | описание                                                                       |
| ------------------------- | -------------------------------------- | ------------------------------------------------------------------------------ |
| id                        | SERIAL PK                              |                                                                                |
| area_id                   | INTEGER NOT NULL                       | `andon_areas.id` — новая точка-источник                                        |
| area_title                | VARCHAR(255) NOT NULL                  | снэпшот названия участка (поле «Участок» в уведомлении)                        |
| layout_id                 | INTEGER NOT NULL                       | `layouts.id` — обычный лейаут-источник                                         |
| children_layout_id        | INTEGER NOT NULL                       | `children_layouts.id` — связка parent+обычный лейаут                           |
| parent_layout_id          | INTEGER NOT NULL                       | `parent_layouts.id` — кастомный лейаут (денормализовано для фильтра по экрану) |
| parent_layout_title       | VARCHAR(255) NOT NULL                  | снэпшот названия («Целевой лейаут»)                                            |
| initiator_user_id         | INTEGER NOT NULL                       |                                                                                |
| initiator_fullname        | VARCHAR(255)                           | снэпшот ФИО инициатора                                                         |
| initiator_role            | VARCHAR(100)                           | снэпшот роли инициатора                                                        |
| status                    | VARCHAR(20) NOT NULL DEFAULT 'pending' | `pending` / `confirmed` / `cancelled` / `force_confirmed`                      |
| resolved_by_user_id       | INTEGER                                | кто подтвердил/отменил/форс-добавил                                            |
| resolved_by_fullname      | VARCHAR(255)                           |                                                                                |
| resolved_by_role          | VARCHAR(100)                           |                                                                                |
| resolved_at               | TIMESTAMPTZ                            |                                                                                |
| children_layouts_areas_id | INTEGER                                | id итоговой строки в `children_layouts_areas` после confirm/force_confirm      |
| created_at                | TIMESTAMPTZ NOT NULL DEFAULT now()     | «Дата и время» инициации                                                       |

Индексы: `(parent_layout_id, status)`, `area_id`, `children_layout_id`.

### `andon_audit.control_point_confirmation_events` — сквозной журнал (append-only)

| колонка         | тип                                | описание                                        |
| --------------- | ---------------------------------- | ----------------------------------------------- |
| id              | SERIAL PK                          |                                                 |
| confirmation_id | INTEGER NOT NULL                   | → `control_point_confirmations.id`              |
| event           | VARCHAR(20) NOT NULL               | `init` / `confirm` / `cancel` / `force_confirm` |
| actor_user_id   | INTEGER                            |                                                 |
| actor_fullname  | VARCHAR(255)                       |                                                 |
| actor_role      | VARCHAR(100)                       |                                                 |
| comment         | TEXT                               | напр. причина принудительного добавления        |
| created_at      | TIMESTAMPTZ NOT NULL DEFAULT now() |                                                 |

Индексы: `confirmation_id`, `created_at`.

Без жёстких FK между схемами — по аналогии с `andon_audit.auth_event.user_id`
(тоже `INTEGER NOT NULL` без FK), это уже принятая в проекте конвенция.

Файл будет называться `pc_andon_backend/backend/db/migrations/20260806120000_control-point-confirmations.sql`,
самодостаточный, `CREATE TABLE IF NOT EXISTS`, с саморегистрацией в
`andon_audit.migrations_log` — по образцу двух последних миграций в проекте.

---

## Шаги реализации

Backend и Frontend — разные репозитории, разные пуши, поэтому и нумерация раздельная:
Backend (1–10), затем, после его приёмки и пуша, отдельно Frontend (снова с 1). Внутри
каждого раздела шаги по-прежнему выполняются строго по одному, с отдельной приёмкой.

## Backend

### Данные

- [x] 1. **Миграция БД.** Файл `db/migrations/20260806120000_control-point-confirmations.sql`
     с обеими таблицами и индексами выше.
- [x] 2. **Модели.** `models/aspm_control_point_confirmations_model.js`,
     `models/aspm_control_point_confirmation_events_model.js` (наследники `BaseModel`,
     по образцу остальных моделей) + алиасы таблиц в `db/tables.js`.

### Подготовка к переводу статусов точек кастомного лейаута на WS

- [x] 3. **Вынести существующую логику в сервис.** Тело метода
     `controller.js#getControlPoinsByLayoutIdWithColor_parent` (сейчас логика прямо в
     контроллере, а не в `package.js`, как у большинства других эндпоинтов) переносится в
     новый файл `modules/Andon/customLayoutControlPointsService.js`, экспортирующий
     `getControlPointsWithStatus(parentLayoutId)`. HTTP-хендлер в `controller.js` становится
     тонкой обёрткой над этим сервисом — поведение и ответ эндпоинта не меняются, это чистый
     рефакторинг, нужный чтобы этот же код переиспользовал WS-поллинг в шаге 7.

### Сервис подтверждения (confirmations)

- [x] 4. **Сервис** `modules/Andon/controlPointConfirmationService.js` с методами:
  - `createConfirmationsForNewArea(area)` — по `area.layout_id` находит все
    `children_layouts` (`children_id = area.layout_id`), на каждую создаёт
    `control_point_confirmations` (`status='pending'`) + событие `init` в аудит-журнал.
  - `confirm(confirmationId, actor)` — только если `status='pending'`; создаёт строку
    в `children_layouts_areas` (координаты/название — см. допущение A2); переводит
    `status='confirmed'`; пишет событие `confirm`.
  - `cancel(confirmationId, actor)` — переводит `status='cancelled'`; пишет событие
    `cancel`; точка не создаётся.
  - `forceConfirm(confirmationId, actor, comment)` — только роль `администратор`;
    работает и поверх `cancelled`; создаёт точку, если её ещё нет; `status='force_confirmed'`;
    событие `force_confirm`.
  - `listPendingByParentLayout(parentLayoutId)` — список активных заявок для WS (шаг 7).
  - `getConfirmationTrail(areaId)` — полная хронология по конкретной точке (для панели аудита).

### Интеграция с существующим сохранением точки

- [x] 5. **Хук в `saveNewcontrolPoint`.** В `modules/Andon/package.js` добавить `.returning('id')`
     к инсерту (как уже сделано в `saveNewcontrolPoint_parent`). В
     `modules/Andon/controller.js#saveNewcontrolPoint` (строка ~813) после успешной вставки
     вызвать `controlPointConfirmationService.createConfirmationsForNewArea(...)`. Само
     сохранение точки на обычном лейауте остаётся мгновенным и без изменений в поведении.

### REST для confirm/cancel (запись состояния)

- [x] 6. В `modules/Andon/router.js` + `controller.js`:

  - `POST /andon/controlPointConfirmations/confirm` — `{ id }`.
  - `POST /andon/controlPointConfirmations/cancel` — `{ id }`.

  Отдельный REST-эндпоинт «получить список заявок» не нужен — WS-подписка (шаг 7-8) уже
  отдаёт актуальный снапшот сразу при подписке (см. `subscriptionManager.subscribe`,
  поле `cached` в ответе), так же как это устроено для `getModel2Shift`.

### WebSocket: оба события (существующие статусы точек + новые заявки)

- [x] 7. `websocket/ws-polling.js` — два новых `case` в `fetchData()`:
  - `customLayoutControlPoints` → `customLayoutControlPointsService.getControlPointsWithStatus(filter.parentLayoutId)`
    (перенесённая в шаге 3 логика — статусы/цвета/активные простои точек кастомного лейаута).
  - `controlPointConfirmations` → `controlPointConfirmationService.listPendingByParentLayout(filter.parentLayoutId)`.
- [x] 8. `websocket/config.js` — интервалы опроса в `POLLING_INTERVALS`:
  - `customLayoutControlPoints` — например 5000 мс (короче старых 10 сек не проблема,
    т.к. теперь один опрос БД обслуживает сразу всех подписанных клиентов, а не по
    запросу на каждый открытый экран).
  - `controlPointConfirmations` — например 3000 мс.

### Панель аудита (новый модуль)

- [x] 9. Новый модуль `modules/andon_control_point_audit/` (`controller.js`/`router.js`/
     `package.js` — по шаблону существующих модулей, например `control-lists`):
  - `POST /andon-control-point-audit/list` — постранично все заявки (+ последнее событие),
    фильтры по лейауту/статусу/периоду; доступ ролям `администратор`/`менеджер`.
  - `POST /andon-control-point-audit/trail` — `{ area_id }` → полная хронология событий
    по конкретной точке; доступ ролям `администратор`/`менеджер`.
  - `POST /andon-control-point-audit/force-confirm` — `{ confirmation_id, comment }`,
    доступ только при `req.role === 'администратор'`, вызывает `forceConfirm` из шага 4.
- [x] 10. Подключить новый роутер в `backend/routers/index.js`.

## Frontend

Отдельный репозиторий (`pc_andon_frontend`) — начинается после того, как backend-часть
выше принята и запушена. Нумерация своя, с 1.

### Перевод статусов точек кастомного лейаута на WS

- [x] 1. `CustomChoosenLayout.vue` — убрать REST-поллинг `getButtonsListByProduction`
     (`setTimeout`-цикл, `AbortController`, ручной запрос `getControlPoinsByLayoutIdWithColor_parent`)
     и заменить на WS-подписку на `customLayoutControlPoints` с фильтром
     `{ parentLayoutId: this.$route.params.id }` (подписка в `mounted`, отписка в
     `beforeDestroy` через `action: 'unsubscribe'`). Логика проигрывания звука при появлении
     красной точки (`soundClick`) сохраняется без изменений содержания, меняется только
     источник данных. Каждая новая функция — с JSDoc (A7).

### Индикатор и подтверждение (для ролей администратор/менеджер)

- [x] 2. Там же — WS-подписка на `controlPointConfirmations` с тем же фильтром
     `{ parentLayoutId }`, но только когда `canEditPositions` истинно (см. A1). Состояние
     ожидающих заявок — в `data()`. Иконка-«лампочка» в правом нижнем углу экрана (fixed/
     absolute, по аналогии с `.back-button`/`.edit-mode-button`), загорается и показывает
     счётчик при непустом списке заявок.
- [x] 3. Новый компонент (например `PendingControlPointConfirmationsPanel.vue`) — по клику на
     иконку показывает список заявок (Инициатор — ФИО/роль, Целевой лейаут, Участок, Дата
     и время) с кнопками «Подтвердить»/«Отменить», дёргающими REST из Backend-шага 6.
     Обработанная заявка убирается из списка сразу по ответу, не дожидаясь следующего опроса.

### Экран панели аудита

- [x] 4. Точка входа — новая кнопка «Аудит подтверждений» на каждой карточке кастомного
     лейаута в `LayoutsGroup.vue` (список кастомных лейаутов), с той же ролевой гейткой,
     что и соседние кнопки «Перечень ИТ»/«Настройка ИТ» (`role != 'сотрудник' && role !=
'наблюдатель'`, т.е. `администратор`+`менеджер`). Новый роут (например
     `/LayoutsGroup/ControlPointAudit/:id`, `id = parent_layout_id`) →
     `views/Andon/ControlPointAuditView.vue`: таблица всех заявок этого кастомного лейаута
     с текущим статусом, разворачиваемая хронология событий (Backend-шаг 9, `/trail`),
     кнопка «Принудительно добавить» на заявках со статусом `cancelled` (Backend-шаг 9,
     `/force-confirm`) — видна/активна только при `role === 'администратор'`.

## Проверка

Выполняется после того, как принят и запушен и backend, и frontend.

- [x] 1. Ручной чек-лист:
  - [x] Точка на обычном лейауте → бейдж загорается на связанных кастомных лейаутах в
        течение ~3 сек, без ручного обновления страницы.
  - [x] «Подтвердить» создаёт точку в списке кастомного лейаута и во вьювере.
  - [x] «Отменить» точку не создаёт, но событие есть в аудите.
  - [x] Админ форсит добавление ранее отменённой заявки — точка появляется на кастомном
        лейауте, событие `force_confirm` залогировано и видно в панели аудита.
  - [x] Открыть вкладку Network в браузере на `CustomChoosenLayout.vue` — убедиться, что
        нет повторяющихся `POST /andon/getControlPoinsByLayoutIdWithColor_parent` каждые
        10 сек (это осталось от старого REST-поллинга), вместо этого данные идут по
        WS-соединению.
  - [x] Роль `сотрудник` (не администратор/менеджер) открывает `CustomChoosenLayout.vue` —
        индикатор заявок не отображается вообще.

---

## Возможные доработки

- [x] 1. **Удаление точки на обычном лейауте не распространяется на кастомный.** Кнопка
     «Удалить» на обычном лейауте (`ControlPoints.vue`) — это мягкое удаление:
     `POST /andon/changePointStatus` ставит `andon.andon_areas.status = 'delete'`
     ([package.js:363](pc_andon_backend/backend/modules/Andon/package.js#L363)). Список
     точек самого обычного лейаута этот статус учитывает (`.whereNot("status", "delete")`,
     [package.js:341-345](pc_andon_backend/backend/modules/Andon/package.js#L341-L345)) — там
     точка пропадает. Но список точек кастомного лейаута
     (`getControlPoinsByLayoutId_parent`, [package.js:470](pc_andon_backend/backend/modules/Andon/package.js#L470))
     читает `andon.children_layouts_areas` независимо и статус источника не проверяет вообще —
     точка оставалась висеть на кастомном лейауте навсегда. Связь между записями —
     `children_layouts_areas.area_id → andon_areas.id`
     ([package.js:914](pc_andon_backend/backend/modules/Andon/package.js#L914),
     `innerJoin` в другом запросе этой же таблицы).

     **Решение (согласовано с руководителем):** без жёсткого удаления и без изменений схемы
     БД — точки с удалённым (или отсутствующим) источником просто не попадают в выдачу.
     Реализовано в `customLayoutControlPointsService.getControlPointsWithStatus()`
     ([customLayoutControlPointsService.js](pc_andon_backend/backend/modules/Andon/customLayoutControlPointsService.js)) —
     единственном источнике данных и для REST (`getControlPoinsByLayoutIdWithColor_parent`),
     и для WS-события `customLayoutControlPoints`, так что правки в одном месте достаточно.
     Побочный эффект: если статус источника вернуть обратно на `active`, точка на кастомном
     лейауте появится снова сама, без ручной синхронизации. Строка `children_layouts_areas`
     при этом не трогается вообще.

---

**Порядок работы:** пункты выполняются по одному, каждый — отдельное сообщение на
подтверждение/приёмку. После твоего «принято» я сам отмечаю пункт `- [x]` прямо в этом
файле и перехожу к следующему — статус в файле всегда отражает то, что реально принято,
а не то, что просто написано в коде.

**Правило:** git — зона ответственности пользователя, миграции/накатка на реальную БД —
тоже (только готовлю файл). Ни `git`-команды, ни применение миграции к БД самостоятельно
не выполняю.
