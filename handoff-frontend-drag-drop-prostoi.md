# Drag&drop типов простоя на ControlPoints — что готово на бэке

Для фронта. Экран `/LayoutsList/ControlPoints/:id`, вкладка **«Типы простоев»**
(`ControlPoints.vue`, список `problems_area` с `vuedraggable`).

Раньше порядок карточек жил только в `localStorage`
(`src/general-functions/downtimeTypesOrder.js`). Теперь — на сервере, общий для всех.
Бэк готов и протестирован, ждёт доработки фронта.

---

## 1. Новый эндпоинт: перенести один тип простоя

```
POST /api/andon/moveProblem
```

Авторизация — как у всех `/api/andon/*` (кука `auth_smart`, `httpServer` её уже шлёт).

### Тело запроса

```jsonc
{
  "id": 509,       // problem.id перетаскиваемой карточки
  "position": 2    // новый индекс в списке, 0-based (= evt.newIndex у vuedraggable)
}
```

- `id` — обязательно, id самой записи типа простоя.
- `position` — целевой индекс с нуля. `0` = стать первой карточкой.
  - вне диапазона — прижимается к краю (`-5` → 0, `999` → конец);
  - не число / не передано — карточка уходит в конец списка.
- `point_id` **слать не нужно** — бэк берёт его из строки по `id`.

### Ответ `200`

```json
{
  "message": "Тип простоя перемещён",
  "moved": true,
  "point_id": 14,
  "position": 2,     // фактический индекс после клампа
  "total": 16        // всего активных карточек у этой точки
}
```

### Ошибки

| Код | Тело | Когда |
|-----|------|-------|
| `400` | `{ "message": "Ожидается id типа простоя" }` | нет `id` в теле |
| `400` | `{ "moved": false, "reason": "bad_id" }` | `id` не положительное целое |
| `404` | `{ "moved": false, "reason": "not_found" }` | записи с таким `id` нет |
| `500` | `{ "message": "server err" }` | внутренняя ошибка |

### Поведение

Одна транзакция: вынули `id` из текущего порядка → вставили на `position` →
перенумеровали `sort_order` всем активным типам точки `1..N`. Параллельные вызовы
безопасны. Слать одно перемещение на каждый `drop`, не весь список.

---

## 2. Список приходит уже отсортированным

`POST /api/andon/getProblemListByArea` (тот же вызов `{ point_id }`, что и сейчас)
теперь возвращает элементы **в сохранённом порядке** (`sort_order ASC NULLS LAST, id DESC`).
Клиентская пересортировка больше не нужна.

Так же отсортированы все прочие места, где бэк отдаёт список типов простоя (экран
оператора, кастомные лейауты, `/api/ControlList/*`, `/api/andon/get_problem_parent`).

---

## 3. Новый тип простоя добавляется ПЕРВЫМ

`POST /api/andon/newProblemByArea` — новый тип простоя встаёт в начало списка
(остальные сдвигаются вниз). Тело запроса и ответ не менялись. Если после добавления
фронт перезапрашивает `getProblemListByArea` — новый элемент придёт первым сам.

---

## 4. Что поменять на фронте (`src/views/Andon/ControlPoints.vue`)

1. **`onDowntimeTypesReorder`** — вместо записи в localStorage слать `moveProblem`.
   `vuedraggable` к моменту события `@end` уже переставил массив `problems_area`,
   так что `evt.newIndex` — это и есть целевая позиция:
   ```js
   async onDowntimeTypesReorder(evt) {
     const moved = this.problems_area[evt.newIndex]
     try {
       await httpServer.post("/andon/moveProblem", {
         id: moved.id,
         position: evt.newIndex,
       })
     } catch (e) {
       // откат: перезапросить список
       this.showProblemListByArea(this.activePointId, this.save_index)
     }
   }
   ```

2. **`sortDowntimeTypes`** больше не нужен. Заменить
   `this.problems_area = this.sortDowntimeTypes(res.data, id)` →
   `this.problems_area = res.data` (во всех местах — `showProblemListByArea`,
   `closeDialogAddOptions` и т.д.).

3. **Удалить** `src/general-functions/downtimeTypesOrder.js` и его импорты
   (`readSavedDowntimeTypeOrder`, `writeSavedDowntimeTypeOrder`,
   `applySavedDowntimeTypeOrder`).

Больше на фронте по этой задаче ничего не требуется.

---

## 5. Статус

Бэк **готов и протестирован вживую** (dev, `point_id=1`, 16 типов простоя):

- `getProblemListByArea` отдаёт по `sort_order` — ✅
- `moveProblem`: в начало / середину / конец, кламп границ, `position` строкой,
  ошибки `400` (нет id) и `404` (нет записи) — ✅
- `newProblemByArea` кладёт новый тип первым, остальные сдвигаются — ✅
- всё в транзакциях, `sort_order` перенумеровывается плотно `1..N` — ✅

Требуется на стороне БД: применить миграцию
`db/migrations/20260831120000_andon-problems-sort-order.js`
(`pnpm run migrate:latest` в dev, `make migrate-prod` / `make migrate-bor` в проде) —
добавляет колонку `andon.andon_problems.sort_order` + индекс + бэкафилл текущего порядка.

Подробности реализации на бэке — `docs/reorder-problem-list-handoff.md`.
