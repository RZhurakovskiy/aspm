# Запросы и действия старого Андона

Срез для коммита `267a069`. Разобраны 47 записей Vue Router, включая служебные переходы. Для 235 сочетаний HTTP-метода и пути указан вызывающий код. Демо-адаптер распознаёт 91 сочетание. Для 144 сочетаний ответом будет HTTP 501. Наличие обработчика означает совпадение пути. Результаты проверок в браузере приведены ниже.

## Проверка контрактов администрирования

| Запросы | Реализация и проверка |
| --- | --- |
| `POST /downtime-directory/{create,update,delete}` | Создание возвращает HTTP 201 с записью, дубликат названия даёт HTTP 409, удаление возвращает число убранных привязок. В браузере Jss проверены редактирование, сохранение после обновления страницы, удаление и восстановление исходной записи при сбросе. |
| `POST /shift-schedule/{create,update,delete}` | Проверены HTTP 201, сохранение ID смен при редактировании, HTTP 409 с `conflicts` до переназначения и с `areas` до удаления, успешная запись после явного подтверждения в запросе. |
| `GET /shift-schedule/day-open/:areaId`, `POST /shift-schedule/day-open/save` | Проверены исходное состояние, предупреждение при отсутствии графика, HTTP 400 для нулевого интервала и сохранение интервала. |
| `POST /andon/updateNewLayout` | Проверено сохранение изображения из `FormData.file` и повторное чтение. Редактирование названия сохраняет предыдущее изображение. |

Проверки запросов выполнены в Chromium через штатный Axios-клиент. Браузер работал с локальным демо и заблокированным доступом к другим адресам. Таблица ниже сохраняет исходные результаты инвентаризации, а эта секция фиксирует последующие изменения.

## Проверка операций рабочего места

| Запросы | Реализация и проверка |
| --- | --- |
| `POST /master_workplace/{addShift2Area,editShift2Area,deleteShift,statusSwitchShift}` | Смена открывается из отчёта мастера. Проверены сохранение состава, ответ на дубликат, закрытие смены и удаление. |
| `POST /master_workplace/{addModel2Shift,model_work_2_fix_work_batch_status,work_batch_model_start,work_batch_model_resume,work_batch_model_finish,close_work_batch_model_in_out}` | Добавленная модель отображается в плане. В Jss через диалог «Наработка» запущены две модели, проверены пауза, возобновление и завершение. При 10 произведённых, 1 браке и 1 доработке показано 8 годных. После обновления страницы выпуск сохранился. Вызовом API отдельно проверено редактирование входа и выхода. |
| `POST /ControlList/{scrap_nrft_defect,massive_scrap_nrft_defect,delete_maxId_by_checklist_id}` | Через карточки зарегистрированы брак и доработка, отменён последний брак. Запросами дополнительно проверены массовая регистрация и её отмена. |
| `POST /ControlList/{work_batch_open,work_batch_close}` | В конфигурации Bor через штатный Axios-клиент проверены запуск и закрытие модели по массивам `innext` и `inwork`. |

Проверки пройдены в Chromium с доступом только к локальному демо. Для выпуска и истории смены используется та же запись модели, которую редактируют на рабочем месте. Сборка `pnpm run build:demo` прошла.

## Проверка рабочего маршрута

- На сварочном участке видны три карточки простоев. У исходной аварии таймер показывает 18 минут. Проверены запуск планового простоя, сохранение комментария и статуса после перезагрузки, завершение и обновление табло в соседней вкладке.
- Проверены переходы по пяти лейаутам, десяти рабочим местам, пяти отчётам мастера и в интерфейс смены. Детализация простоев возвращает `dt`, детализация качества возвращает `defects`. Суммы в детализации совпадают со строкой смены и относятся к выбранному участку.
- В Chromium при отключённом Docker и доступе браузера только к локальному демо в этих сценариях не было HTTP 501 и ошибок страницы.

## Маршруты

Указаны основные действия и семейства запросов. Часть операций живёт в компонентах, Vuex и сервисах и отображена в HTTP-указателе. Маршруты использует [Vue Router](src/router/index.js).

| Маршрут | Действия | Экран |
| --- | --- | --- |
| `/login` | Вход по логину и гостевой вход (`Auth`). | [Login](src/views/Auth/LoginModern.vue) |
| `/login-bor` | Вход Bor по логину и гостевой вход (`Auth`). | [LoginBor](src/views/Auth/LoginLegacy.vue) |
| `/login2` | Вход по логину, гостевой вход и обращение к СКУД (`Auth`). | [Login2](src/views/Auth/Login2.vue) |
| `/NewUser` | Список, создание, изменение, удаление пользователей и сброс пароля (`Auth`). | [NewUser](src/views/Auth/NewUser.vue) |
| `/LayoutsList` | Просмотр, переименование и выбор лейаута, переход к точкам и рабочим местам (`andon`). | [LayoutsList](src/views/Andon/LayoutsList.vue) |
| `/LayoutsGroup/LayoutsGroupToList/:id` | Просмотр, привязка и изменение лейаутов в группе (`andon`). | [LayoutsGroupToList](src/views/Andon/LayoutsGroupToList.vue) |
| `/index.html` | Переход на `/LayoutsList`. | [Vue Router](src/router/index.js#L71) |
| `/LayoutsList/AddNewLayout` | Загрузка картинки и создание лейаута (`andon`). | [AddNewLayout](src/views/Andon/NewLayout.vue) |
| `/LayoutsList/ChoosenLayout/:id` | Изображение и опрос цвета точек, смена положения, поиск по артикулу и переход к месту (`andon`). | [ChoosenLayout](src/views/Andon/ChoosenLayout.vue) |
| `/LayoutsList/ControlPoints/:id` | Список точек, настройки, позиции простоев, справочник дефектов, ответственные и интеграции (`andon`, `defects`, `shift-schedule`, `area-integrations`, `maitanence`, `Auth`). | [ControlPoints](src/views/Andon/ControlPoints.vue) |
| `/LayoutInterface/:id` | Просмотр лейаута, загрузка производственной структуры и создание контрольной точки (`andon`, `maitanence`). | [LayoutInterface](src/views/Andon/LayoutInterface.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/:id` | Рабочее место Bor. Наработка, вход и выход, проблемы, заявки на ремонт, простои и регистрация дефектов через Vuex (`master_workplace`, `andon`, `ControlList`, `auto_downtime`, прокси ТОиР). | [OperatorWorkPlace](src/views/Andon/OperatorWorkPlace.vue) |
| `/LayoutsList/WorkPlaceList/:id` | Список мест, назначение операторов, групповое открытие смен и пересмотр (`andon`, `ControlList`, `operators-dialog`, `master_workplace`, `revision_np_full`). | [WorkPlaceList](src/views/Andon/WorkPlaceList.vue) |
| `/Report` | Отчёт по простоям, фильтры по лейауту, точке и датам, график (`andon`). | [Report](src/views/Andon/Report.vue) |
| `/PersonalList` | Просмотр, добавление, изменение и удаление работников (`ControlList`, `andon`). | [PersonalList](src/views/Andon/PersonalList.vue) |
| `/ProgressReport` | Отчёт по качеству, фильтры, графики и детализация дефектов по чек-листу (`ControlList`, `andon`). | [ProgressReport](src/views/Andon/ProgressReport.vue) |
| `/ShiftReportProgress` | Недельный отчёт по участкам и выбор лейаута (`master_workplace`, `andon`). | [ShiftReportProgress](src/views/Andon/ShiftReportProgress.vue) |
| `/ListDowntimeActions` | Журнал истории простоев и действий, выбор лейаута и места (`andon`). | [ListDowntimeActions](src/views/Andon/ListDowntimeActions.vue) |
| `/LayoutsGroup` | Просмотр, создание и изменение группы лейаутов и загрузка её изображения (`andon`). | [LayoutsGroup](src/views/Andon/LayoutsGroup.vue) |
| `/LayoutsGroup/SettingUpInformation/:id` | Просмотр, добавление, отключение и удаление точек группы (`andon`). | [SettingUpInformation](src/views/Andon/SettingUpInformation.vue) |
| `/LayoutsGroup/CustomChoosenLayout/:id` | Изображение, подписки на статусы и заявки, подтверждение точки и сохранение её положения (`andon`, WebSocket). | [CustomChoosenLayout](src/views/Andon/CustomChoosenLayout.vue) |
| `/LayoutsGroup/ControlPointAudit/:id` | Фильтрация журнала заявок, хронология и принудительное подтверждение (`andon-control-point-audit`, WebSocket). | [ControlPointAudit](src/views/Andon/ControlPointAuditView.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/:id` | Модели, наработка, итерации, брак, простои, пересчёт и завершение смены (`master_workplace`, `ControlList`, `defects`, `documentation`). | [ShiftInterface](src/views/Andon/ShiftInterface.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterfaceCopy/:id` | Снимок производственных периодов, обновление снимка и отдельный набор действий над дефектами (`master_workplace`, `defects`). | [ShiftInterfaceCopy](src/views/Andon/ShiftInterfaceCopy.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/:id` | Раскрытие года, недели, дня и смены, открытие, правка и удаление смены, детализация качества и простоев (`master_workplace`, `ControlList`, `revision_np`). | [MasterReport](src/views/Andon/MasterReport.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/:id` | Фильтрация журнала НП, история, внесение и сохранение пересмотра (`revision_np`, `revision_np_full`, `defects`, `ControlList`). | [RevisionNp](src/views/Andon/RevisionNp.vue) |
| `/DefectsDataTable` | Фильтрация сводной таблицы дефектов по диапазону, лейауту и месту (`ControlList`, `andon`). | [DefectsDataTable](src/views/Andon/DefectsDataTable.vue) |
| `/TechnicalLists` | Поиск инструкции по названию или артикулу и загрузка PDF (`documentation`). | [TechnicalLists](src/views/Andon/TechnicalLists.vue) |
| `/TechnicalDrawingsBk` | Поиск и загрузка PDF технических чертежей (`documentation`). | [TechnicalDrawingsBk](src/views/Andon/TechnicalDrawingsBk.vue) |
| `/InputControlMaterials` | Поиск и загрузка PDF для входного контроля (`documentation`). | [InputControlMaterials](src/views/Andon/InputControlMaterials.vue) |
| `/DetailedInfo` | Просмотр и изменение данных вспомогательного экрана через его компоненты. | [DetailedInfo](src/views/Andon/DetailedInfo.vue) |
| `/DownTimesAuto/:id` | Загрузка и разметка неопределённых автоматических простоев (`andon`, Vuex). | [DownTimesAuto](src/views/Andon/DownTimesAuto.vue) |
| `/PackingInstructions` | Поиск упаковочной инструкции и загрузка PDF (`documentation`). | [PackingInstructions](src/views/Andon/PackingInstructions.vue) |
| `/InstructionLibrary` | Просмотр и скачивание статических PDF из `/instruction/`. | [InstructionLibrary](src/views/Andon/InstructionLibrary.vue) |
| `/SoftwareList` | Каталог ПО и скачивание файла по `download_url` (`software`). | [SoftwareList](src/views/Andon/SoftwareList.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/DefectsList/:id` | Просмотр партии, выбор модели, брак, доработка, отмена и завершение наработки (`ControlList`, `master_workplace`, `andon`). | [DefectsList](src/views/Andon/DefectsList.vue) |
| `/LayoutsList/WorkPlaceList/OperatorWorkPlace/ProductionPanel/:id` | Рабочее место Jss. Наработка, завершение смены, дефекты, переключение простоев, ТОиР и печать (`master_workplace`, `andon`, `ControlList`, `defects`, прокси ТОиР, Mark3). | [ProductionPanel](src/views/Andon/ProductionPanel.vue) |
| `/AdministrationModelsArticles` | Чтение, изменение, создание и удаление модели и артикула (`sap_ep6`). | [AdministrationModelsArticles](src/views/Andon/AdministrationModelsArticles.vue) |
| `/SystemInformation` | Сведения о версии, окружении и подключении (`setting`). | [SystemInformation](src/views/technical-information/SystemInformation.vue) |
| `/LogInfo` | Журнал событий, фильтры по датам, месту и типу, пагинация (`andon_monitoring`). | [LogInfo](src/views/technical-information/LogInfo.vue) |
| `/DefectsAdministration` | Создание, изменение и удаление дефектов первого и второго уровней (`defects`, Vuex). | [DefectsAdministration](src/views/Andon/DefectsAdministration.vue) |
| `/DowntimeAdministration` | Поиск на клиенте, чтение, создание, изменение и удаление простоев, список дежурных (`downtime-directory`, `maitanence`). | [DowntimeAdministration](src/views/Andon/DowntimeAdministration.vue) |
| `/ShiftSchedule` | Чтение, создание, изменение, перенос участков и удаление графиков (`shift-schedule`). | [ShiftSchedule](src/views/Andon/ShiftSchedule.vue) |
| `/LabelPrint` | Поиск локального принтера, статус, переименование и печать через Mark3. | [LabelPrint](src/views/Andon/LabelPrint.vue) |
| `/not-found` | Служебное состояние для отсутствующего маршрута. | [NotFound](src/views/Andon/NotFound.vue) |
| `/` | Вход или `/LayoutsList` в деморежиме. | [Vue Router](src/router/index.js#L270) |
| `*` | Переход на `/not-found`. | [Vue Router](src/router/index.js#L274) |

## Общие механизмы

- Обёртка маршрутов проверяет сессию через `POST /Auth/CheckAuth` и передаёт роль, имя, срок сессии и права в Vuex. Демо подставляет синтетического администратора. Обычный запуск дополнительно проверяет статический `/version.json` и включает таймер истечения сессии. [Router](src/router/index.js#L281) · [Запуск](src/main.js#L58)
- `httpServer` и `httpServerBlob` используют `/api`. Второй клиент запрашивает бинарный ответ. Запросы `GET` и `POST` в пути прокси ТОиР идут поверх клиента с базой `/api/proxy/maitanence/`. Axios для бокового меню использует вычисляемый URL, в демо это `GET /api/sidebar` с ответом `{data: []}`. [Клиенты](src/api/httpClient.js) · [Боковое меню](src/components/general-ui/SideBar.vue#L80)
- Табло проверяет доступность через `GET /favicon.ico`. Библиотека инструкций и PDF используют в том числе прямые запросы. В демо библиотека сообщает о недоступности, рабочие PDF исключаются из сборки. Технические файлы и программное обеспечение также могут загружаться прямыми ссылками, отдельно от Axios. [Табло](src/utils/boardConnectionWatchdog.js#L63) · [Инструкции](src/views/Andon/InstructionLibrary.vue) · [ПО](src/api/software/softwareService.js)
- Принтер Mark3 обслуживает `GET /api/printers`, `GET /api/printers/:id/status`, `PUT /api/printers/:id/name`, `POST /api/printers/:id/print`. В демо список принтеров пуст, прочие команды выдают сообщение о недоступности печати. Этикетка тары может отдельно запрашиваться через `POST /tare-labels`. [Mark3](src/utils/mark3/mark3Driver.js) · [Производственная панель](src/store/services/api/production-panel/productionPanelService.js)
- Табло групп подписывается на события `customLayoutControlPoints` и `controlPointConfirmations`, журнал заявок на `controlPointAudit`. Демо отправляет локальный снимок по подписке. [Клиент WebSocket](src/utils/websocket.js) · [Подписки табло](src/views/Andon/CustomChoosenLayout.vue#L635) · [Подписка журнала](src/views/Andon/ControlPointAuditView.vue#L554) · [Демо](src/mock-data/demoApi.js#L534)
- Переходы к производственному табло, ремонту тары и пунктам внешнего меню обходят HTTP-адаптер. `externalAppUrl()` в демо возвращает `/not-found`, боковое меню получает пустой список. СКУД, SAP, ТОиР, BRL4, почта и телефония присутствуют в вызывающем коде, доступ к ним в браузерной проверке блокировался. [URL окружения](src/config/appEnv.js#L27) · [Список участков](src/views/Andon/WorkPlaceList.vue#L1535)
- Jss ведёт со списка мест на `ProductionPanel`. Bor ведёт на `OperatorWorkPlace` и открывает другой экран входа. Для снимков SNAP есть отдельный `ShiftInterfaceCopy`. Проверки в браузере выполнены на образе с конфигурацией Jss. [Переход к месту](src/views/Andon/WorkPlaceList.vue#L1535) · [Маршруты](src/router/index.js)
- В `getCircleIteration` адрес зависит от `source`. Выбирается `POST /master_workplace/get_circle_iteration` или `POST /master_workplace/get_period_results_snapshot`. Обе формы есть в HTTP-указателе. [Vuex](src/store/modules/shift-interface/getCircleIteration.js#L36)

## Проверка действий в браузере

Playwright и Chrome открывали Docker-демо на `127.0.0.1:8082`. У каждого сценария был отдельный браузерный контекст. Сетевые запросы к другим адресам блокировались. Во всех четырёх сценариях список таких запросов и список ошибок страницы были пустыми.

| Действие | Запросы и форма ответа демо | Наблюдение |
| --- | --- | --- |
| Переименовать лейаут и сбросить данные | `POST /andon/updateNewLayout` принимает `FormData` с `id`, `title`, `file` и отдаёт `{message}`. `GET /andon/getLayoutList` возвращает массив лейаутов. Сброс выполняется на клиенте | Название изменилось, осталось после перезагрузки и восстановилось после сброса |
| Добавить лейаут с изображением | `POST /andon/saveImageLayout` принимает файл и отдаёт `{file}`. `POST /andon/saveNewLayout` получает `{title, image}` и отдаёт `{message}` | Шестой лейаут появился в списке |
| Сохранить название графика смен | `POST /shift-schedule/update` получает `{id, title, items, area_ids, move_areas}` и отдаёт `{id, title, items, areas}` | Новый заголовок остался после перезагрузки |
| Найти и отредактировать простой | Поиск работает локально после `GET /downtime-directory/list`. Сохранение вызывает `POST /downtime-directory/update` | Фильтр оставил одну строку. Сохранение вывело сообщение HTTP 501 об отсутствующем сценарии |

```text
[receipt] tier: 3 | tool: Playwright / Chrome | target: Docker-демо
[receipt] command: node verify.cjs
[receipt] output: три изменения состояния подтверждены, сохранение простоя вернуло ожидаемое сообщение об отсутствующем обработчике, внешних запросов и ошибок страницы нет
[receipt] verdict: confirms
```

По исходнику также видны два расхождения. При правке изображения существующего лейаута интерфейс передаёт `FormData.file`, а `saveLayout` читает `body.image`. При конфликте графиков экран ждёт `conflicts` или `areas` в ответе HTTP 409, а мок возвращает только `message`. [Форма лейаута](src/views/Andon/LayoutsList.vue#L234) · [Графики смен](src/views/Andon/ShiftSchedule.vue#L552) · [Обработчики демо](src/mock-data/demoApi.js)

## HTTP-указатель

Пути записаны относительно базы клиента. Колонка с полями показывает ключи объектов, передаваемых в вызовах. Когда объект строится отдельно, его поля можно посмотреть по ссылке на вызов. Параметры адреса помечены `:имя`. HTTP 501 означает, что текущий адаптер не выбирает обработчик для этого адреса. Совпадение пути само по себе не подтверждает форму ответа.

### Журнал событий

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /andon_monitoring/logs_scrap_nrft` | `area_id`, `data_end`, `date`, `layout_id`, `limit`, `page`, `type` | Есть | [src/views/technical-information/LogInfo.vue:174](src/views/technical-information/LogInfo.vue#L174) |

### Журнал заявок на точки контроля

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /andon-control-point-audit/force-confirm` | `comment`, `confirmation_id`, `x_percent`, `y_percent` | 501 | [src/views/Andon/ControlPointAuditView.vue:890](src/views/Andon/ControlPointAuditView.vue#L890) |
| `POST /andon-control-point-audit/trail` | `confirmation_id` | 501 | [src/views/Andon/ControlPointAuditView.vue:663](src/views/Andon/ControlPointAuditView.vue#L663) |

### Лейауты, контрольные точки и простои

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /andon/add_comment_2_downtime` | — | 501 | [src/store/services/api/production-panel/productionPanelService.js:263](src/store/services/api/production-panel/productionPanelService.js#L263) |
| `POST /andon/add_del_problem_parent_layout` | `area_id`, `problem` | 501 | [src/components/settingUpnformation/SettingInformationCards.vue:210](src/components/settingUpnformation/SettingInformationCards.vue#L210) |
| `POST /andon/add_history_get_area` | `history`, `id` | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:167](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L167) |
| `POST /andon/add_id_maitanence_to_areasAndon` | `id`, `maitanence_id` | 501 | [src/store/services/api/control-points/controlPointsService.js:119](src/store/services/api/control-points/controlPointsService.js#L119) |
| `POST /andon/add_panel_timers` | `layouts_id`, `title` | 501 | [src/components/tables/AndonQntTimers.vue:324](src/components/tables/AndonQntTimers.vue#L324) |
| `POST /andon/all_history_get_area` | `area`, `layouts`, `page`, `page_qnt`, `problem`, `time_end`, `time_start` | 501 | [src/views/Andon/ListDowntimeActions.vue:233](src/views/Andon/ListDowntimeActions.vue#L233) |
| `POST /andon/attachLayoutToParent` | `children_id`, `parent_id` | 501 | [src/components/layoutsGroup/AddLayoutToGroupDialog.vue:176](src/components/layoutsGroup/AddLayoutToGroupDialog.vue#L176) |
| `POST /andon/cancel_maint_problem_andon` | `id` | 501 | [src/store/services/api/production-panel/productionPanelService.js:324](src/store/services/api/production-panel/productionPanelService.js#L324) |
| `POST /andon/changePointStatus` | `id`, `status` | 501 | [src/store/services/api/control-points/controlPointsService.js:61](src/store/services/api/control-points/controlPointsService.js#L61) |
| `POST /andon/changeResponsibleArea` | `id`, `users` | 501 | [src/store/services/api/control-points/controlPointsService.js:173](src/store/services/api/control-points/controlPointsService.js#L173) |
| `POST /andon/changeStatusByProblemTest` | `id`, `show_timer`, `status` | Есть | [src/store/services/api/production-panel/productionPanelService.js:233](src/store/services/api/production-panel/productionPanelService.js#L233) |
| `POST /andon/controlPointConfirmations/cancel` | `id` | 501 | [src/components/layoutInterface/PendingControlPointConfirmationsPanel.vue:192](src/components/layoutInterface/PendingControlPointConfirmationsPanel.vue#L192) |
| `POST /andon/controlPointConfirmations/confirm` | `id`, `x_percent`, `y_percent` | 501 | [src/views/Andon/CustomChoosenLayout.vue:804](src/views/Andon/CustomChoosenLayout.vue#L804) |
| `POST /andon/del_panel_timers` | `id` | 501 | [src/components/tables/AndonQntTimers.vue:353](src/components/tables/AndonQntTimers.vue#L353) |
| `POST /andon/del_problem_parent` | `id` | 501 | [src/components/settingUpnformation/SettingInformationCards.vue:240](src/components/settingUpnformation/SettingInformationCards.vue#L240) |
| `POST /andon/delChildren_areas` | `id` | 501 | [src/views/Andon/SettingUpInformation.vue:285](src/views/Andon/SettingUpInformation.vue#L285) |
| `POST /andon/deleteProblem` | `id` | 501 | [src/store/services/api/control-points/controlPointsService.js:147](src/store/services/api/control-points/controlPointsService.js#L147) |
| `POST /andon/downtimeMailingAdd` | `email`, `notify_end`, `notify_start`, `problem_id` | 501 | [src/store/services/api/control-points/controlPointsService.js:216](src/store/services/api/control-points/controlPointsService.js#L216) |
| `POST /andon/downtimeMailingDelete` | `id` | 501 | [src/store/services/api/control-points/controlPointsService.js:226](src/store/services/api/control-points/controlPointsService.js#L226) |
| `POST /andon/downtimeMailingGetByArea` | `area_id` | 501 | [src/store/services/api/control-points/controlPointsService.js:209](src/store/services/api/control-points/controlPointsService.js#L209) |
| `POST /andon/edit_status_Children_areas` | `id`, `status` | 501 | [src/views/Andon/SettingUpInformation.vue:272](src/views/Andon/SettingUpInformation.vue#L272) |
| `POST /andon/edit_timers_problem_graph` | `id`, `id_downtime`, `time_end`, `time_start` | 501 | [src/components/tables/ProblemTable.vue:377](src/components/tables/ProblemTable.vue#L377) |
| `POST /andon/get_area_2_id_title` | `id` | Есть | [src/store/services/api/revision-np/revisionNpService.js:164](src/store/services/api/revision-np/revisionNpService.js#L164) |
| `POST /andon/get_panel_timers` | `area_id_filter`, `layouts_id`, `time_end`, `time_start` | 501 | [src/components/tables/AndonQntTimers.vue:301](src/components/tables/AndonQntTimers.vue#L301) |
| `POST /andon/get_problem_parent` | `area_id` | 501 | [src/views/Andon/SettingUpInformation.vue:165](src/views/Andon/SettingUpInformation.vue#L165) |
| `POST /andon/get_timers_problem_graph` | `area_id` | 501 | [src/views/Andon/Report.vue:540](src/views/Andon/Report.vue#L540) |
| `POST /andon/getAllTimersByPointIdByDate` | `date`, `id` | Есть | [src/views/Andon/Report.vue:485](src/views/Andon/Report.vue#L485) |
| `POST /andon/getAndonQnt_timers` | `area_id`, `time_end`, `time_start` | 501 | [src/components/tables/AndonQntTimers.vue:401](src/components/tables/AndonQntTimers.vue#L401) |
| `POST /andon/getAreaLayouts` | `layout_id` | 501 | [src/components/tables/AndonQntTimers.vue:261](src/components/tables/AndonQntTimers.vue#L261) |
| `POST /andon/getChildren_areas` | `parent_id`, `status` | Есть | [src/views/Andon/SettingUpInformation.vue:303](src/views/Andon/SettingUpInformation.vue#L303) |
| `POST /andon/getChildren_layouts` | `headers`, `parent_id` | Есть | [src/views/Andon/LayoutsGroupToList.vue:263](src/views/Andon/LayoutsGroupToList.vue#L263) |
| `POST /andon/getControlPoinsByLayoutId` | `id` | Есть | [src/views/Andon/Report.vue:429](src/views/Andon/Report.vue#L429) |
| `POST /andon/getControlPoinsByLayoutIdWithColor` | `id` | Есть | [src/views/Andon/ChoosenLayout.vue:519](src/views/Andon/ChoosenLayout.vue#L519) |
| `POST /andon/getControlPoinsList` | `id`, `status` | Есть | [src/views/Andon/WorkPlaceList.vue:1143](src/views/Andon/WorkPlaceList.vue#L1143) |
| `POST /andon/getDataDowntimes` | `area_id` | Есть | [src/views/Andon/DownTimesAuto.vue:317](src/views/Andon/DownTimesAuto.vue#L317) |
| `POST /andon/getImageGroup` | `id` | Есть | [src/views/Andon/SettingUpInformation.vue:188](src/views/Andon/SettingUpInformation.vue#L188) |
| `POST /andon/getLayoutById` | `id` | Есть | [src/views/Andon/LayoutInterface.vue:172](src/views/Andon/LayoutInterface.vue#L172) |
| `GET /andon/getLayoutList` | — | Есть | [src/views/Andon/ShiftReportProgress.vue:148](src/views/Andon/ShiftReportProgress.vue#L148) |
| `POST /andon/getLineNameToMaterialoldid` | `materialoldid` | 501 | [src/views/Andon/ChoosenLayout.vue:441](src/views/Andon/ChoosenLayout.vue#L441) |
| `GET /andon/getParent_layouts` | — | Есть | [src/views/Andon/LayoutsGroup.vue:366](src/views/Andon/LayoutsGroup.vue#L366) |
| `POST /andon/getProblemListByArea` | `point_id` | Есть | [src/views/Andon/Report.vue:454](src/views/Andon/Report.vue#L454) |
| `POST /andon/getProblemTimersByLayout` | `filter`, `layout_id`, `time_end`, `time_start` | 501 | [src/components/charts/MainChartProblems.vue:148](src/components/charts/MainChartProblems.vue#L148) |
| `POST /andon/getTimeDataForChart` | `area_id`, `time_end`, `time_start` | 501 | [src/components/charts/TimeChart.vue:117](src/components/charts/TimeChart.vue#L117) |
| `POST /andon/getTimersByArea` | `area_id`, `time_end`, `time_start` | 501 | [src/components/tables/ProblemTable.vue:301](src/components/tables/ProblemTable.vue#L301) |
| `POST /andon/getTimersByLayout` | `filter`, `layout_id`, `time_end`, `time_start` | 501 | [src/components/charts/MainChartAreas.vue:144](src/components/charts/MainChartAreas.vue#L144) |
| `POST /andon/history_get_area` | `area` | Есть | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:60](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L60) |
| `POST /andon/mailing_MW_delete` | `id` | 501 | [src/store/services/api/control-points/controlPointsService.js:202](src/store/services/api/control-points/controlPointsService.js#L202) |
| `POST /andon/mailing_MW_get2area` | `area_id` | 501 | [src/store/services/api/control-points/controlPointsService.js:189](src/store/services/api/control-points/controlPointsService.js#L189) |
| `POST /andon/mailing_MW_insert` | `area_id`, `mail` | 501 | [src/store/services/api/control-points/controlPointsService.js:194](src/store/services/api/control-points/controlPointsService.js#L194) |
| `POST /andon/maint_problem` | `id` | Есть | [src/store/services/api/production-panel/productionPanelService.js:278](src/store/services/api/production-panel/productionPanelService.js#L278) |
| `POST /andon/moveProblem` | `id`, `position` | 501 | [src/store/services/api/control-points/controlPointsService.js:153](src/store/services/api/control-points/controlPointsService.js#L153) |
| `POST /andon/newProblemByArea` | `id_downtime`, `point_id`, `users` | 501 | [src/store/services/api/control-points/controlPointsService.js:138](src/store/services/api/control-points/controlPointsService.js#L138) |
| `POST /andon/operation_double_area` | `area_id` | 501 | [src/components/tables/AndonQntTimers.vue:281](src/components/tables/AndonQntTimers.vue#L281) |
| `POST /andon/operation_double_layouts` | `layout_id` | 501 | [src/components/tables/AndonQntTimers.vue:378](src/components/tables/AndonQntTimers.vue#L378) |
| `POST /andon/responsibleArea` | `point_id` | 501 | [src/store/services/api/control-points/controlPointsService.js:164](src/store/services/api/control-points/controlPointsService.js#L164) |
| `POST /andon/saveImageLayout` | — | Есть | [src/views/Andon/NewLayout.vue:123](src/views/Andon/NewLayout.vue#L123) |
| `POST /Andon/saveNewcontrolPoint` | `area_title`, `layout_id`, `structure_area`, `x_percent`, `y_percent` | 501 | [src/views/Andon/LayoutInterface.vue:235](src/views/Andon/LayoutInterface.vue#L235) |
| `POST /andon/saveNewcontrolPoint_parent` | `area_id`, `children_layout_id`, `problem`, `title`, `x_percent`, `y_percent` | 501 | [src/views/Andon/SettingUpInformation.vue:226](src/views/Andon/SettingUpInformation.vue#L226) |
| `POST /andon/saveNewLayout` | `image`, `title` | Есть | [src/views/Andon/NewLayout.vue:133](src/views/Andon/NewLayout.vue#L133) |
| `POST /andon/SaveParentLayout` | — | 501 | [src/views/Andon/LayoutsGroup.vue:234](src/views/Andon/LayoutsGroup.vue#L234) |
| `POST /andon/set_logical_way` | `id_area`, `way` | 501 | [src/store/services/api/control-points/controlPointsService.js:72](src/store/services/api/control-points/controlPointsService.js#L72) |
| `POST /andon/Set_rootcase_problem_comment_maint` | — | 501 | [src/store/services/api/production-panel/productionPanelService.js:248](src/store/services/api/production-panel/productionPanelService.js#L248) |
| `POST /andon/set_sbs_flag` | `flag_sbs`, `id_area` | 501 | [src/store/services/api/control-points/controlPointsService.js:89](src/store/services/api/control-points/controlPointsService.js#L89) |
| `POST /andon/SetTimeMain_start` | `id` | 501 | [src/store/services/api/production-panel/productionPanelService.js:308](src/store/services/api/production-panel/productionPanelService.js#L308) |
| `POST /andon/SetTimeMain_wait` | `id` | 501 | [src/store/services/api/production-panel/productionPanelService.js:294](src/store/services/api/production-panel/productionPanelService.js#L294) |
| `POST /andon/update_shift_working_hours` | `id_area`, `shift_working_hours` | 501 | [src/store/services/api/control-points/controlPointsService.js:81](src/store/services/api/control-points/controlPointsService.js#L81) |
| `POST /andon/update_status_activity_area` | `id` | Есть | [src/views/Andon/DefectsList.vue:737](src/views/Andon/DefectsList.vue#L737) |
| `POST /andon/updateControlPointPosition` | `id`, `x_percent`, `y_percent` | Есть | [src/views/Andon/ChoosenLayout.vue:617](src/views/Andon/ChoosenLayout.vue#L617) |
| `POST /andon/updateControlPointPosition_parent` | `id`, `x_percent`, `y_percent` | 501 | [src/views/Andon/CustomChoosenLayout.vue:917](src/views/Andon/CustomChoosenLayout.vue#L917) |
| `POST /andon/updateNewLayout` | — | Есть | [src/views/Andon/LayoutsList.vue:242](src/views/Andon/LayoutsList.vue#L242) |
| `POST /andon/updateParentLayout` | — | 501 | [src/views/Andon/LayoutsGroup.vue:282](src/views/Andon/LayoutsGroup.vue#L282) |

### Интеграции участков

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `GET /area-integrations/area/:areaId` | — | 501 | [src/api/area-integrations/areaIntegrationsService.js:10](src/api/area-integrations/areaIntegrationsService.js#L10) |
| `POST /area-integrations/save` | `area_id`, `settings`, `systems` | 501 | [src/api/area-integrations/areaIntegrationsService.js:16](src/api/area-integrations/areaIntegrationsService.js#L16) |

### Авторизация и пользователи

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /Auth/ack_release_version` | — | 501 | [src/store/modules/state-ui/updateInformer.js:30](src/store/modules/state-ui/updateInformer.js#L30) |
| `POST /Auth/CheckAuth` | `interface` | Есть | [src/views/Andon/ProgressReport.vue:996](src/views/Andon/ProgressReport.vue#L996) |
| `POST /Auth/deleteUser` | `user_id` | 501 | [src/views/Auth/NewUser.vue:586](src/views/Auth/NewUser.vue#L586) |
| `POST /Auth/editUser` | `flag_defects_admin`, `fullname`, `login`, `password`, `role`, `user_id` | 501 | [src/views/Auth/NewUser.vue:621](src/views/Auth/NewUser.vue#L621) |
| `POST /Auth/getAppsUsers` | `app_id` | Есть | [src/views/Auth/NewUser.vue:570](src/views/Auth/NewUser.vue#L570) |
| `POST /Auth/Login` | `login`, `password` | Есть | [src/views/Auth/LoginModern.vue:44](src/views/Auth/LoginModern.vue#L44) |
| `POST /Auth/Login_guest` | — | Есть | [src/views/Auth/LoginModern.vue:81](src/views/Auth/LoginModern.vue#L81) |
| `POST /Auth/LoginSKUD` | — | 501 | [src/views/Auth/Login2.vue:147](src/views/Auth/Login2.vue#L147) |
| `POST /auth/logout` | — | Есть | [src/views/Andon/ProductionPanel.vue:1467](src/views/Andon/ProductionPanel.vue#L1467) |
| `POST /Auth/release_notes` | — | Есть | [src/components/general-ui/AllReleasesDialogGlass.vue:132](src/components/general-ui/AllReleasesDialogGlass.vue#L132) |
| `POST /Auth/reset_password` | `password`, `user_id` | 501 | [src/views/Auth/NewUser.vue:519](src/views/Auth/NewUser.vue#L519) |
| `POST /Auth/saveNewUser` | `app_id`, `flag_defects_admin`, `fullname`, `login`, `password`, `role` | 501 | [src/views/Auth/NewUser.vue:546](src/views/Auth/NewUser.vue#L546) |

### Автоматические простои

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /auto_downtime/get_interval_work_area` | `id_area` | Есть | [src/store/services/api/production-panel/productionPanelService.js:406](src/store/services/api/production-panel/productionPanelService.js#L406) |
| `POST /auto_downtime/list_auto_dt` | `id_shift` | Есть | [src/store/services/api/production-panel/productionPanelService.js:422](src/store/services/api/production-panel/productionPanelService.js#L422) |
| `POST /auto_downtime/save_auto_dt_work_place` | `dt`, `id_shift` | 501 | [src/store/services/api/production-panel/productionPanelService.js:448](src/store/services/api/production-panel/productionPanelService.js#L448) |
| `POST /auto_downtime/set_auto_dt` | — | 501 | [src/store/services/api/production-panel/productionPanelService.js:436](src/store/services/api/production-panel/productionPanelService.js#L436) |

### Сотрудники, качество и партии

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /ControlList/addWorkers` | — | 501 | [src/views/Andon/PersonalList.vue:210](src/views/Andon/PersonalList.vue#L210) |
| `POST /ControlList/DataForDefectsTable` | `area_id`, `date_end`, `date_start`, `layout_id` | Есть | [src/views/Andon/DefectsDataTable.vue:114](src/views/Andon/DefectsDataTable.vue#L114) |
| `POST /ControlList/delete_maxId_by_checklist_id` | `currentModel` | 501 | [src/views/Andon/DefectsList.vue:1495](src/views/Andon/DefectsList.vue#L1495) |
| `POST /ControlList/delWorkers` | `id` | 501 | [src/views/Andon/PersonalList.vue:290](src/views/Andon/PersonalList.vue#L290) |
| `POST /ControlList/editWorkers` | `department`, `id`, `job`, `name`, `patronymic`, `surname` | 501 | [src/views/Andon/PersonalList.vue:257](src/views/Andon/PersonalList.vue#L257) |
| `POST /ControlList/getChartDefectsByArticle` | `areas`, `article` | Есть | [src/views/Andon/ProgressReport.vue:844](src/views/Andon/ProgressReport.vue#L844) |
| `POST /ControlList/getDefectsByCheckList` | `checklist_id` | Есть | [src/views/Andon/ProgressReport.vue:867](src/views/Andon/ProgressReport.vue#L867) |
| `POST /ControlList/getmaterialname2articlelike` | `article` | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:120](src/store/services/api/shift-interface/shiftInterfaceService.js#L120) |
| `POST /ControlList/getTopDefectByArticle` | `depart_id`, `time_end`, `time_start` | Есть | [src/views/Andon/ProgressReport.vue:816](src/views/Andon/ProgressReport.vue#L816) |
| `POST /ControlList/getWorkers` | `headers` | Есть | [src/views/Andon/WorkPlaceList.vue:2384](src/views/Andon/WorkPlaceList.vue#L2384) |
| `POST /ControlList/Graphics_current_nrft` | `area`, `time_end`, `time_start` | 501 | [src/components/chartsDefects/GraphicsCurrentNrft.vue:106](src/components/chartsDefects/GraphicsCurrentNrft.vue#L106) |
| `POST /ControlList/Graphics_current_nrft_scrap` | `area`, `time_end`, `time_start` | 501 | [src/components/chartsDefects/GraphicsCurrentNrftScrap.vue:106](src/components/chartsDefects/GraphicsCurrentNrftScrap.vue#L106) |
| `POST /ControlList/Graphics_current_nrft_scrap_DWMY` | `DWMY`, `area`, `defect` | 501 | [src/components/chartsDefects/ChartCurrentNrftScrapDWMY.vue:107](src/components/chartsDefects/ChartCurrentNrftScrapDWMY.vue#L107) |
| `POST /ControlList/Graphics_current_scrap` | `area`, `time_end`, `time_start` | 501 | [src/components/chartsDefects/GraphicsCurrentScrap.vue:106](src/components/chartsDefects/GraphicsCurrentScrap.vue#L106) |
| `POST /ControlList/Graphics_NSL` | `area`, `time_end`, `time_start` | 501 | [src/components/chartsDefects/GraphicsNsl.vue:106](src/components/chartsDefects/GraphicsNsl.vue#L106) |
| `POST /ControlList/Graphics_table_scrap` | `area`, `department`, `time_end`, `time_start` | 501 | [src/components/tables/GraphicsTableScrap.vue:54](src/components/tables/GraphicsTableScrap.vue#L54) |
| `POST /ControlList/list_defects` | `prod_area_id` | Есть | [src/views/Andon/ProgressReport.vue:882](src/views/Andon/ProgressReport.vue#L882) |
| `POST /ControlList/massive_scrap_nrft_defect` | `id_area`, `id_defect`, `id_model`, `quant`, `type_area`, `type_defect` | 501 | [src/views/Andon/DefectsList.vue:1551](src/views/Andon/DefectsList.vue#L1551) |
| `POST /ControlList/openChartByAreaUI` | `area_id`, `time_end`, `time_start` | Есть | [src/views/Andon/ProgressReport.vue:855](src/views/Andon/ProgressReport.vue#L855) |
| `POST /ControlList/reportChecklistsByArea` | `depart_id`, `time_end`, `time_start` | Есть | [src/views/Andon/ProgressReport.vue:830](src/views/Andon/ProgressReport.vue#L830) |
| `POST /ControlList/scrap_nrft_defect` | — | Есть | [src/views/Andon/DefectsList.vue:842](src/views/Andon/DefectsList.vue#L842) |
| `POST /ControlList/work_batch_close` | `area_id`, `inwork` | 501 | [src/views/Andon/DefectsList.vue:1627](src/views/Andon/DefectsList.vue#L1627) |
| `POST /ControlList/work_batch_open` | `area_id`, `innext` | 501 | [src/views/Andon/DefectsList.vue:1611](src/views/Andon/DefectsList.vue#L1611) |

### Справочник дефектов

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /defects/defects_1lvl_add` | `title` | 501 | [src/store/services/api/second-level-defects/defectsAdministration.js:29](src/store/services/api/second-level-defects/defectsAdministration.js#L29) |
| `POST /defects/defects_1lvl_delete` | `id` | 501 | [src/store/services/api/second-level-defects/defectsAdministration.js:112](src/store/services/api/second-level-defects/defectsAdministration.js#L112) |
| `POST /defects/defects_1lvl_get` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:258](src/store/services/api/shift-interface/shiftInterfaceService.js#L258) |
| `POST /defects/defects_1lvl_update` | — | 501 | [src/store/services/api/second-level-defects/defectsAdministration.js:98](src/store/services/api/second-level-defects/defectsAdministration.js#L98) |
| `POST /defects/defects_2lvl_add` | — | 501 | [src/store/services/api/second-level-defects/defectsAdministration.js:87](src/store/services/api/second-level-defects/defectsAdministration.js#L87) |
| `POST /defects/defects_2lvl_delete` | `id` | 501 | [src/store/services/api/second-level-defects/defectsAdministration.js:58](src/store/services/api/second-level-defects/defectsAdministration.js#L58) |
| `POST /defects/defects_2lvl_get` | — | Есть | [src/store/services/api/revision-np/revisionNpService.js:208](src/store/services/api/revision-np/revisionNpService.js#L208) |
| `POST /defects/defects_2lvl_get2id_1lvl` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:263](src/store/services/api/shift-interface/shiftInterfaceService.js#L263) |
| `POST /defects/defects_2lvl_update` | — | 501 | [src/store/services/api/second-level-defects/defectsAdministration.js:43](src/store/services/api/second-level-defects/defectsAdministration.js#L43) |
| `POST /defects/defects_edit_area` | — | 501 | [src/store/services/api/control-points/controlPointsService.js:29](src/store/services/api/control-points/controlPointsService.js#L29) |
| `POST /defects/defects_get_area` | — | 501 | [src/store/services/api/control-points/controlPointsService.js:23](src/store/services/api/control-points/controlPointsService.js#L23) |
| `POST /defects/defects_get_area_2lvl` | — | Есть | [src/store/services/api/production-panel/productionPanelService.js:467](src/store/services/api/production-panel/productionPanelService.js#L467) |

### Техническая документация

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /documentation/get_file_instruction_article_search` | `text` | 501 | [src/views/Andon/TechnicalLists.vue:159](src/views/Andon/TechnicalLists.vue#L159) |
| `POST /documentation/get_file_instruction_name_search` | `text` | Есть | [src/views/Andon/TechnicalLists.vue:147](src/views/Andon/TechnicalLists.vue#L147) |
| `POST /documentation/get_file_instruction_name_search_drawings_bk` | `text` | 501 | [src/views/Andon/TechnicalDrawingsBk.vue:137](src/views/Andon/TechnicalDrawingsBk.vue#L137) |
| `POST /documentation/get_file_instruction_name_search_packing_schemes` | `text` | 501 | [src/views/Andon/PackingInstructions.vue:147](src/views/Andon/PackingInstructions.vue#L147) |
| `POST /documentation/get_file_instruction_pdf` | `img_url`, `type_doc` | 501 | [src/views/Andon/TechnicalLists.vue:174](src/views/Andon/TechnicalLists.vue#L174) |

### Справочник простоев

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /downtime-directory/create` | — | 501 | [src/api/downtime-directory/downtimeDirectoryService.js:16](src/api/downtime-directory/downtimeDirectoryService.js#L16) |
| `POST /downtime-directory/delete` | `id` | 501 | [src/api/downtime-directory/downtimeDirectoryService.js:28](src/api/downtime-directory/downtimeDirectoryService.js#L28) |
| `GET /downtime-directory/list` | — | Есть | [src/api/downtime-directory/downtimeDirectoryService.js:10](src/api/downtime-directory/downtimeDirectoryService.js#L10) |
| `POST /downtime-directory/update` | — | 501 | [src/api/downtime-directory/downtimeDirectoryService.js:22](src/api/downtime-directory/downtimeDirectoryService.js#L22) |

### Чтение через прокси ТОиР

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /GET/maitanence/getWorkersByPosition` | — | Есть | [src/store/services/api/production-panel/productionPanelService.js:338](src/store/services/api/production-panel/productionPanelService.js#L338) |

### Интеграция ТОиР и телефония

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /maitanence/get_production_areas_maitanence` | `id` | 501 | [src/views/Andon/LayoutInterface.vue:153](src/views/Andon/LayoutInterface.vue#L153) |
| `POST /maitanence/get_production_lines_maitanence` | `id` | 501 | [src/views/Andon/LayoutInterface.vue:136](src/views/Andon/LayoutInterface.vue#L136) |
| `POST /maitanence/get_productions_maitanence` | `headers` | 501 | [src/views/Andon/LayoutInterface.vue:125](src/views/Andon/LayoutInterface.vue#L125) |
| `POST /maitanence/get_sip_external` | — | Есть | [src/api/downtime-directory/downtimeDirectoryService.js:35](src/api/downtime-directory/downtimeDirectoryService.js#L35) |

### Наработка, смены и отчёты мастера

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /master_workplace/addModel2Shift` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:75](src/store/services/api/shift-interface/shiftInterfaceService.js#L75) |
| `POST /master_workplace/addShift2Area` | `area_id`, `…` | 501 | [src/views/Andon/MasterReport.vue:644](src/views/Andon/MasterReport.vue#L644) |
| `POST /master_workplace/calc_model_shift_day_week` | — | 501 | [src/store/services/api/shift-interface/shiftInterfaceService.js:291](src/store/services/api/shift-interface/shiftInterfaceService.js#L291) |
| `POST /master_workplace/close_work_batch_model_in_out` | `id`, `in_value`, `out_value` | Есть | [src/views/Andon/DefectsList.vue:1648](src/views/Andon/DefectsList.vue#L1648) |
| `POST /master_workplace/del_Model2id` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:89](src/store/services/api/shift-interface/shiftInterfaceService.js#L89) |
| `POST /master_workplace/delete_end_form` | `shift_id`, `stage` | 501 | [src/components/shift-interface-legacy/DialogChangingCircle.vue:1421](src/components/shift-interface-legacy/DialogChangingCircle.vue#L1421) |
| `POST /master_workplace/delete_last_circle` | — | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:231](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L231) |
| `POST /master_workplace/delete_related_model` | — | 501 | [src/store/services/api/shift-interface/shiftInterfaceService.js:191](src/store/services/api/shift-interface/shiftInterfaceService.js#L191) |
| `POST /master_workplace/delete_shift_time_distribution` | `id`, `id_shift` | 501 | [src/components/shift-interface/dialogs/DialogTimeDistribution.vue:332](src/components/shift-interface/dialogs/DialogTimeDistribution.vue#L332) |
| `POST /master_workplace/deleteShift` | `id` | 501 | [src/store/services/api/master-report/masterReportService.js:233](src/store/services/api/master-report/masterReportService.js#L233) |
| `POST /master_workplace/edit_position_circle` | — | 501 | [src/components/shift-interface-legacy/DialogChangingCircle.vue:1654](src/components/shift-interface-legacy/DialogChangingCircle.vue#L1654) |
| `POST /master_workplace/editModel2id` | — | 501 | [src/store/modules/shift-interface/updateModelData.js:16](src/store/modules/shift-interface/updateModelData.js#L16) |
| `POST /master_workplace/editSettingsFormSpeed` | — | 501 | [src/views/Andon/DefectsList.vue:720](src/views/Andon/DefectsList.vue#L720) |
| `POST /master_workplace/editShift2Area` | `area_id`, `id`, `…` | 501 | [src/views/Andon/MasterReport.vue:690](src/views/Andon/MasterReport.vue#L690) |
| `POST /master_workplace/get_area_list_2_model_work` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:103](src/store/services/api/shift-interface/shiftInterfaceService.js#L103) |
| `POST /master_workplace/get_circle_iteration` | `shift_id` | 501 | [src/store/modules/shift-interface/getCircleIteration.js:90](src/store/modules/shift-interface/getCircleIteration.js#L90) |
| `POST /master_workplace/get_down_time_day` | — | Есть | [src/store/services/api/master-report/masterReportService.js:63](src/store/services/api/master-report/masterReportService.js#L63) |
| `POST /master_workplace/get_down_time_plan_day` | — | Есть | [src/store/services/api/master-report/masterReportService.js:91](src/store/services/api/master-report/masterReportService.js#L91) |
| `POST /master_workplace/get_down_time_plan_shift` | — | Есть | [src/store/services/api/master-report/masterReportService.js:105](src/store/services/api/master-report/masterReportService.js#L105) |
| `POST /master_workplace/get_down_time_plan_week` | — | Есть | [src/store/services/api/master-report/masterReportService.js:77](src/store/services/api/master-report/masterReportService.js#L77) |
| `POST /master_workplace/get_down_time_shift` | — | Есть | [src/store/services/api/master-report/masterReportService.js:35](src/store/services/api/master-report/masterReportService.js#L35) |
| `POST /master_workplace/get_down_time_week` | — | Есть | [src/store/services/api/master-report/masterReportService.js:49](src/store/services/api/master-report/masterReportService.js#L49) |
| `POST /master_workplace/get_downtime_2_day` | `area_id`, `day` | 501 | [src/store/modules/master-report/masterReport.js:285](src/store/modules/master-report/masterReport.js#L285) |
| `POST /master_workplace/get_nrft_2_day` | `area_id`, `day` | 501 | [src/store/modules/master-report/masterReport.js:309](src/store/modules/master-report/masterReport.js#L309) |
| `POST /master_workplace/get_nrft_day` | — | Есть | [src/store/services/api/master-report/masterReportService.js:175](src/store/services/api/master-report/masterReportService.js#L175) |
| `POST /master_workplace/get_nrft_shift` | — | Есть | [src/store/services/api/master-report/masterReportService.js:189](src/store/services/api/master-report/masterReportService.js#L189) |
| `POST /master_workplace/get_nrft_week` | — | Есть | [src/store/services/api/master-report/masterReportService.js:161](src/store/services/api/master-report/masterReportService.js#L161) |
| `POST /master_workplace/get_period_results_snapshot` | `shift_id` | 501 | [src/store/modules/shift-interface/getCircleIteration.js:71](src/store/modules/shift-interface/getCircleIteration.js#L71) |
| `POST /master_workplace/get_previos_model_shift` | `id_area` | Есть | [src/store/services/api/master-report/masterReportService.js:203](src/store/services/api/master-report/masterReportService.js#L203) |
| `POST /master_workplace/get_scrap_2_day` | `area_id`, `day` | 501 | [src/store/modules/master-report/masterReport.js:261](src/store/modules/master-report/masterReport.js#L261) |
| `POST /master_workplace/get_scrap_2_week` | — | 501 | [src/store/modules/master-report/getScrapToWeek.js:24](src/store/modules/master-report/getScrapToWeek.js#L24) |
| `POST /master_workplace/get_scrap_day` | — | Есть | [src/store/services/api/master-report/masterReportService.js:133](src/store/services/api/master-report/masterReportService.js#L133) |
| `POST /master_workplace/get_scrap_shift` | — | Есть | [src/store/services/api/master-report/masterReportService.js:147](src/store/services/api/master-report/masterReportService.js#L147) |
| `POST /master_workplace/get_scrap_week` | — | Есть | [src/store/services/api/master-report/masterReportService.js:119](src/store/services/api/master-report/masterReportService.js#L119) |
| `POST /master_workplace/get_shift_interface_copy_defect_totals` | `id_shift` | 501 | [src/store/modules/shift-interface/shiftInterfaceCopyDefects.js:77](src/store/modules/shift-interface/shiftInterfaceCopyDefects.js#L77) |
| `POST /master_workplace/get_shift_interface_copy_defects` | `id_shift`, `snapshot_column_key` | 501 | [src/store/modules/shift-interface/shiftInterfaceCopyDefects.js:49](src/store/modules/shift-interface/shiftInterfaceCopyDefects.js#L49) |
| `POST /master_workplace/get_shift_time_distribution` | `id_shift` | 501 | [src/components/shift-interface/dialogs/DialogTimeDistribution.vue:256](src/components/shift-interface/dialogs/DialogTimeDistribution.vue#L256) |
| `POST /master_workplace/get_snap_last_influx_recipe` | `area_id` | 501 | [src/views/Andon/DefectsList.vue:508](src/views/Andon/DefectsList.vue#L508) |
| `POST /master_workplace/getArticleBudgetDefaults` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:305](src/store/services/api/shift-interface/shiftInterfaceService.js#L305) |
| `POST /master_workplace/getModel2id` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:61](src/store/services/api/shift-interface/shiftInterfaceService.js#L61) |
| `POST /master_workplace/getModel2Shift` | `id_shift` | Есть | [src/views/Andon/DefectsList.vue:1004](src/views/Andon/DefectsList.vue#L1004) |
| `POST /master_workplace/getModel2Shift_lite` | `id_shift` | Есть | [src/views/Andon/DefectsList.vue:992](src/views/Andon/DefectsList.vue#L992) |
| `POST /master_workplace/getModel2Shift2SAP` | — | 501 | [src/store/services/api/shift-interface/shiftInterfaceService.js:177](src/store/services/api/shift-interface/shiftInterfaceService.js#L177) |
| `POST /master_workplace/getSettingsFormSpeed` | — | Есть | [src/views/Andon/DefectsList.vue:702](src/views/Andon/DefectsList.vue#L702) |
| `POST /master_workplace/getShift2Area_day` | `area_id`, `day`, `id_week` | Есть | [src/views/Andon/MasterReport.vue:733](src/views/Andon/MasterReport.vue#L733) |
| `POST /master_workplace/getShift2Area_shift` | `area_id`, `day`, `id_day` | Есть | [src/views/Andon/MasterReport.vue:760](src/views/Andon/MasterReport.vue#L760) |
| `POST /master_workplace/getShift2Area_week` | `area_id`, `year` | Есть | [src/views/Andon/ShiftReportProgress.vue:129](src/views/Andon/ShiftReportProgress.vue#L129) |
| `POST /master_workplace/insert_end_form` | — | 501 | [src/components/shift-interface-legacy/DialogChangingCircle.vue:1364](src/components/shift-interface-legacy/DialogChangingCircle.vue#L1364) |
| `POST /master_workplace/insert_mt_end_form` | — | 501 | [src/components/shift-interface-legacy/DialogChangingCircle.vue:1278](src/components/shift-interface-legacy/DialogChangingCircle.vue#L1278) |
| `POST /master_workplace/insert_mt_reset_form` | — | 501 | [src/components/shift-interface-legacy/DialogChangingCircle.vue:1145](src/components/shift-interface-legacy/DialogChangingCircle.vue#L1145) |
| `POST /master_workplace/insert_mt_start_form` | — | 501 | [src/components/shift-interface-legacy/DialogChangingCircle.vue:1252](src/components/shift-interface-legacy/DialogChangingCircle.vue#L1252) |
| `POST /master_workplace/insert_previos_model_2_shift` | `data_h`, `id_shift`, `model_arr` | 501 | [src/store/services/api/master-report/masterReportService.js:225](src/store/services/api/master-report/masterReportService.js#L225) |
| `POST /master_workplace/list_defects_area` | `id_area` | Есть | [src/store/services/api/revision-np/revisionNpService.js:190](src/store/services/api/revision-np/revisionNpService.js#L190) |
| `POST /master_workplace/MassOpenShift2Area` | — | 501 | [src/views/Andon/WorkPlaceList.vue:2435](src/views/Andon/WorkPlaceList.vue#L2435) |
| `POST /master_workplace/model_work_2_fix_work_batch_status` | `area_id` | Есть | [src/store/services/api/production-panel/productionPanelService.js:167](src/store/services/api/production-panel/productionPanelService.js#L167) |
| `POST /master_workplace/refresh_snap_period_snapshot` | `id_shift` | 501 | [src/views/Andon/ShiftInterfaceCopy.vue:332](src/views/Andon/ShiftInterfaceCopy.vue#L332) |
| `POST /master_workplace/related_model_edit` | `Series_Development`, `id_model`, `id_shift` | 501 | [src/store/modules/shift-interface/getRelatedModelEdit.js:16](src/store/modules/shift-interface/getRelatedModelEdit.js#L16) |
| `POST /master_workplace/related_model_new` | `Series_Development`, `id_shift` | 501 | [src/store/modules/shift-interface/getRelatedModelNew.js:16](src/store/modules/shift-interface/getRelatedModelNew.js#L16) |
| `POST /master_workplace/save_box_form_iteration` | — | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:239](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L239) |
| `POST /master_workplace/save_circle_iteration` | — | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:223](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L223) |
| `POST /master_workplace/save_shift_interface_copy_defects` | — | 501 | [src/store/modules/shift-interface/shiftInterfaceCopyDefects.js:99](src/store/modules/shift-interface/shiftInterfaceCopyDefects.js#L99) |
| `POST /master_workplace/send_email_work_group` | — | 501 | [src/store/modules/shift-interface/sendEmailWorkGroup.js:17](src/store/modules/shift-interface/sendEmailWorkGroup.js#L17) |
| `POST /master_workplace/status_array_shift_batch` | `area_id` | Есть | [src/views/Andon/OperatorWorkPlace.vue:1873](src/views/Andon/OperatorWorkPlace.vue#L1873) |
| `POST /master_workplace/statusSwitchShift` | — | Есть | [src/store/services/api/shift-interface/shiftInterfaceService.js:229](src/store/services/api/shift-interface/shiftInterfaceService.js#L229) |
| `POST /master_workplace/updateShiftOperators` | `id_shift`, `operatorIds` | 501 | [src/components/shift-interface/dialogs/ShiftOperatorsDialog.vue:241](src/components/shift-interface/dialogs/ShiftOperatorsDialog.vue#L241) |
| `POST /master_workplace/upsert_shift_time_distribution` | — | 501 | [src/components/shift-interface/dialogs/DialogTimeDistribution.vue:297](src/components/shift-interface/dialogs/DialogTimeDistribution.vue#L297) |
| `POST /master_workplace/work_batch_model_finish` | — | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:287](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L287) |
| `POST /master_workplace/work_batch_model_resume` | — | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:279](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L279) |
| `POST /master_workplace/work_batch_model_start` | — | 501 | [src/store/services/api/operator-workplace/operatorWorkplaceService.js:271](src/store/services/api/operator-workplace/operatorWorkplaceService.js#L271) |

### Расстановка операторов

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /operators-dialog/operators_dialog_view` | `filters`, `layout_id` | 501 | [src/store/services/api/work-place-list/workPlaceListService.js:7](src/store/services/api/work-place-list/workPlaceListService.js#L7) |

### Действия через прокси ТОиР

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /POST/maitanence/getEquipmentsListStruct` | `prod_area_id` | Есть | [src/store/services/api/production-panel/productionPanelService.js:351](src/store/services/api/production-panel/productionPanelService.js#L351) |

### Групповой пересмотр НП

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /revision_np_full/revision_np_ok_sum_get` | `area_id`, `endDate`, `layout_id`, `startDate` | Есть | [src/store/services/api/revision-np/revisionNpService.js:217](src/store/services/api/revision-np/revisionNpService.js#L217) |
| `POST /revision_np_full/revision_np_shift_defects` | `shift_id` | Есть | [src/store/services/api/revision-np/revisionNpService.js:235](src/store/services/api/revision-np/revisionNpService.js#L235) |

### Пересмотр НП

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /revision_np/revision_np_get` | `area_id`, `endDate`, `flag_revision_check`, `layout_id`, `limit`, `page`, `startDate` | Есть | [src/store/services/api/revision-np/revisionNpService.js:42](src/store/services/api/revision-np/revisionNpService.js#L42) |
| `POST /revision_np/revision_np_history_get` | `revision_np_id` | Есть | [src/store/services/api/revision-np/revisionNpService.js:63](src/store/services/api/revision-np/revisionNpService.js#L63) |
| `POST /revision_np/revision_np_set_defects` | `comment`, `gp`, `id`, `id_defect`, `nrft_editor`, `revision`, `scrap` | 501 | [src/store/services/api/revision-np/revisionNpService.js:83](src/store/services/api/revision-np/revisionNpService.js#L83) |
| `POST /revision_np/revision_np_set_defects_typical` | `comment`, `gp`, `id_defects_nrft`, `nrft_editor`, `revision`, `scrap` | 501 | [src/store/services/api/revision-np/revisionNpService.js:110](src/store/services/api/revision-np/revisionNpService.js#L110) |
| `POST /revision_np/revision_np_set_defects_typical_insert` | `area_id`, `article`, `date`, `layout_id`, `master_id`, `master_name`, `model`, `nrft`, `nrft_id`, `quant_nrft`, `where` | 501 | [src/store/services/api/revision-np/revisionNpService.js:140](src/store/services/api/revision-np/revisionNpService.js#L140) |

### SAP, модели и артикулы

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /sap_ep6/CreateArticleModel` | — | 501 | [src/views/Andon/AdministrationModelsArticles.vue:434](src/views/Andon/AdministrationModelsArticles.vue#L434) |
| `POST /sap_ep6/DeleteArttilceModel` | — | 501 | [src/views/Andon/AdministrationModelsArticles.vue:450](src/views/Andon/AdministrationModelsArticles.vue#L450) |
| `POST /sap_ep6/ReadArticleModel` | — | Есть | [src/views/Andon/AdministrationModelsArticles.vue:342](src/views/Andon/AdministrationModelsArticles.vue#L342) |
| `POST /sap_ep6/UpdateArticleModel` | — | 501 | [src/views/Andon/AdministrationModelsArticles.vue:399](src/views/Andon/AdministrationModelsArticles.vue#L399) |

### Настройки

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `GET /setting/current_info` | — | Есть | [src/views/technical-information/SystemInformation.vue:164](src/views/technical-information/SystemInformation.vue#L164) |

### Графики смен

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `GET /shift-schedule/areas` | — | Есть | [src/api/shift-schedule/shiftScheduleService.js:13](src/api/shift-schedule/shiftScheduleService.js#L13) |
| `POST /shift-schedule/create` | — | Есть | [src/api/shift-schedule/shiftScheduleService.js:19](src/api/shift-schedule/shiftScheduleService.js#L19) |
| `GET /shift-schedule/day-open/:areaId` | — | 501 | [src/api/shift-schedule/shiftScheduleService.js:41](src/api/shift-schedule/shiftScheduleService.js#L41) |
| `POST /shift-schedule/day-open/save` | `area_id`, `…` | 501 | [src/api/shift-schedule/shiftScheduleService.js:47](src/api/shift-schedule/shiftScheduleService.js#L47) |
| `POST /shift-schedule/delete` | `id`, `unassign_areas` | Есть | [src/api/shift-schedule/shiftScheduleService.js:30](src/api/shift-schedule/shiftScheduleService.js#L30) |
| `GET /shift-schedule/list` | — | Есть | [src/api/shift-schedule/shiftScheduleService.js:7](src/api/shift-schedule/shiftScheduleService.js#L7) |
| `POST /shift-schedule/update` | — | Есть | [src/api/shift-schedule/shiftScheduleService.js:25](src/api/shift-schedule/shiftScheduleService.js#L25) |

### Боковое меню

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `GET /sidebar` | — | Есть | [src/components/general-ui/SideBar.vue:83](src/components/general-ui/SideBar.vue#L83) |

### Каталог ПО

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `GET /software` | — | Есть | [src/api/software/softwareService.js:36](src/api/software/softwareService.js#L36) |

### Этикетки

| Запрос | Поля из литералов | Обработчик | Место вызова |
| --- | --- | --- | --- |
| `POST /tare-labels` | — | 501 | [src/store/services/api/production-panel/productionPanelService.js:525](src/store/services/api/production-panel/productionPanelService.js#L525) |
| `POST /tare-labels/:id/result` | — | 501 | [src/store/services/api/production-panel/productionPanelService.js:536](src/store/services/api/production-panel/productionPanelService.js#L536) |
