# План рефакторинга UI

Формат: работаем поэтапно. Отмечаю пункт `[x]` по завершении и после вашего
подтверждения, вы проверяете и подтверждаете переход к следующему этапу.
Правки вносятся точечно, без лишних правок вне текущего этапа.

## Этап 1 — единый вид карточек лэйаутов/групп, отказ от Vuetify в карточках, адаптивная grid ✅

- [x] Создан переиспользуемый компонент карточки `src/components/general-ui/LayoutCard.vue`
      (без Vuetify: div/img/button + CSS). Заголовок — 1 строка с ellipsis + `title`
      для полного текста при наведении, иконка редактирования, до 3 кнопок-действий.
- [x] Добавлен общий CSS-класс адаптивной grid-сетки `.cards-grid` (в `src/styles/global.css`)
      взамен трёх продублированных инлайн-стилей.
- [x] Подключено в `src/views/Andon/LayoutsGroupToList.vue`.
- [x] Подключено в `src/views/Andon/LayoutsList.vue`.
- [x] Подключено в `src/views/Andon/LayoutsGroup.vue`.
- [x] Логика кликов, видимость кнопок по `role`, роутинг не изменились.

---

## Этап 2 — единый компонент шапки страницы (заголовок + кнопка "Вернуться") ✅

### Проблема (зафиксировано по коду)

Заголовок страницы и кнопка "Вернуться" были реализованы по-разному в разных
местах, единого источника правды не было: старый `PageTitle.vue` (без кнопки
"Назад", без слота действий), `GoBackButton.vue` на Vuetify, ~15 файлов с
ручным дублированием `@click="$router.go(-1)"`, ещё 3 файла со своей копией
класса `.page-title`. Ширина заголовка нигде не была адаптивной (фиксированные
`width="90%"`/`cols="11"` и т.п.) — критично для планшетов на производстве.

### Решение

- [x] Создан `src/components/general-ui/PageHeader.vue` (без Vuetify):
      проп `title` (String), `showBack` (Boolean, default `true`), слот
      `actions` для правой стороны шапки, гибкая ширина заголовка
      (`flex: 1 1 240px`, ellipsis, `text-align: left`, без обрезки на
      планшетах).
- [x] `src/components/general-ui/GoBackButton.vue` переписан на чистый CSS/HTML
      (было `v-btn`), используется и отдельно, и внутри `PageHeader`.
- [x] Дополнительно выделен `src/components/general-ui/TitlePill.vue` —
      сама тёмная плашка-заголовок, используется внутри `PageHeader`, а также
      напрямую в составных шапках с несколькими блоками
      (`WorkpieceDetail.vue`, `ShiftInfoLabel.vue` в shift-interface и
      shift-interface-legacy), где название не сводится к простому
      `title: String`. В этих файлах заменена только кнопка "Назад" + сами
      плашки, остальное содержимое (сведения о смене/операторах/наработке)
      не трогалось.
- [x] Волна 1 — `LayoutsGroup.vue`, `LayoutsGroupToList.vue`, `LayoutsList.vue`
      (кнопка "Добавить..." перенесена в один ряд с заголовком через слот
      `actions`, синхронно с Этапом 4).
- [x] Волна 2 — `WorkPlaceList.vue`, `ContolPointsHeader.vue`, `RevisionNp.vue`
      (заменён локальный класс `.page-title`).
- [x] Волна 3 — `TechnicalLists.vue`, `TechnicalDrawingsBk.vue`,
      `PackingInstructions.vue`, `InputControlMaterials.vue`, `DetailedInfo.vue`,
      `DefectsAdministration.vue`, `Report.vue`, `ShiftReportProgress.vue`,
      `ListDowntimeActions.vue`, `NewUser.vue` (+ убран задублированный
      `<SideBar />`), `AdministrationModelsArticles.vue`,
      `SystemInformation.vue`, `LogInfo.vue`, `PersonalList.vue` (удалены
      осиротевшие `HeaderNavigation.vue`/`AddWorkerButton.vue`),
      `SettingUpInformation.vue`, `NewLayout.vue`, `ProgressReport.vue`,
      `MasterReport.vue`/`OperatorWorkPlace.vue`/`DefectsList.vue` (только
      кнопка "Назад" через общий `WorkpieceDetail.vue`, убраны мёртвые
      неиспользуемые импорты `GoBackButton`).

**Сознательно НЕ трогалось** (другой UI-паттерн, по прямому решению
пользователя): `ChoosenLayout.vue`, `CustomChoosenLayout.vue` (полноэкранный
просмотр 3D-лэйаута, плавающая fab-кнопка "назад"), `ProductionPanelHeader.vue`
(специализированный тулбар панели производства с несколькими навигационными
ссылками — не сводится к заголовку).

---

## Этап 4 — единая кнопка "Добавить..." ✅

### Проблема

Кнопка вида "Добавить..." (текст + иконка `+`) была продублирована как
копипаста минимум в 10 файлах через сырой Vuetify (`v-btn` + `v-img`), плюс
отдельный `AddWorkerButton.vue`, захардкодивший тот же Vuetify-код под один
конкретный текст вместо параметризуемого компонента.

- [x] Создан `src/components/general-ui/AddButton.vue` (чистый CSS, проп
      `label`, `click` emit, без обводки/hover, крупный размер, "+" нарисован
      через CSS псевдоэлементы — не зависит от метрик шрифта, всегда ровно по
      центру). Естественная точка использования — слот `actions` компонента
      `PageHeader`.
- [x] Волна 1 (синхронно с Этапом 2, волна 1) — `LayoutsList.vue`,
      `LayoutsGroup.vue`.
- [x] `NewUser.vue`, `AdministrationModelsArticles.vue`, `PersonalList.vue`
      (сделано попутно с Этапом 2, волна 3; старый `AddWorkerButton.vue`
      удалён, заменён на `AddButton`).
- [x] Волна 2 — `SettingUpInformation.vue` ("Добавить контрольную точку"),
      `ContolPointsHeader.vue` ("Добавить участок"), `DownTimesAuto.vue`
      ("Добавить информацию о простое"), `AndonQntTimers.vue` ("Добавить
      простой"), `DialogRevisionNp.vue` ("Добавить брак"), `ControlPoints.vue`
      — тут при проверке страницы `/LayoutsList/ControlPoints/:id` нашлись ещё
      2 таких же кнопки внутри самого файла ("Новый тип простоев" и "Добавить
      email", последняя была на вложенном `v-btn fab` с `mdi-plus`) — тоже
      переведены на `AddButton`, заодно убран мёртвый CSS-класс
      `.downtime-button`.

---

## Этап 3 — единый файл цветовых переменных (не начат)

### Проблема

Частично уже есть `src/constans/colors.js` (например, `accentBackgroundColor`
и `cardBackground` — разные имена под одно и то же значение `#2D2D2D`), но
инлайн `#2D2D2D`/`#2d2d2d` в обход этого файла встречается более чем в 90
файлах компонентов/экранов.

### Решение

- [ ] Собрать список всех используемых hex-цветов в проекте.
- [ ] Спроектировать новую палитру с человекопонятными именами (черновик —
      на согласование), с алиасами для обратной совместимости со старыми
      именами.
- [ ] Обновить `src/constans/colors.js` под новую палитру.
- [ ] Волна 1 — перевести на новые переменные компоненты из этапов 1–2/4
      (`LayoutCard.vue`, `PageHeader.vue`, `GoBackButton.vue`, `TitlePill.vue`,
      `AddButton.vue`).
- [ ] Волна 2+ — остальные файлы, по мере уточнения от вас.

---

## Как продолжаем

Фактический порядок работы: Этап 1 → Этап 2 → Этап 4 (готово) →
**следующий шаг: Этап 3** (единый файл цветовых переменных, ещё не начат).

Каждый шаг — с вашим подтверждением. Если нужно поменять порядок — скажите,
поправлю план перед стартом работы.
