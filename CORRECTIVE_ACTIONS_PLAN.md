# План: подключение «Корректирующих действий» на фронте

Источник — инструкция от бэкенда (см. переписку). Ничего нового вызывать не нужно: те же 4
существующих эндпоинта (`addModel2Shift`, `editModel2id`, `getModel2Shift`, `getModel2id`), у
запроса/ответа появилось необязательное поле-массив `corrective_actions`, привязанное к модели
(как `down_timers`/`array_defects`), а не к смене.

## Формат элемента массива (запрос = ответ)

```json
{
  "new_id_area": 12,
  "norm_plan": 100,
  "norm_fact": 85,
  "losses": 15,
  "description": "строка",
  "reason": "строка",
  "measures": "строка"
}
```

`new_id_area` — id участка, тот же справочник, что и `defects.new_id_area` (`areasData`,
`item-value="id"`, НЕ `area_title` — в отличие от `down_timers.area`, где привязка по названию).

## Где сейчас лежит заготовка

Черновой блок «Корректирующие действия» уже добавлен и закомментирован (коммит `a5af7b7`) в 4
файлах — во всех местах, куда подключён `down_timers`/`array_defects`:

- `src/components/shift-interface-legacy/dialogs/DialogAddNewModel.vue`
- `src/components/shift-interface-legacy/dialogs/DialogEditModel.vue`
- `src/components/shift-interface/dialogs/DialogAddNewModel.vue`
- `src/components/shift-interface/dialogs/DialogEditModel.vue`

Заготовка скопирована с полей блока «Простои» (вид простоя/время простоя/начало/окончание/
модели) — набор полей неверный, нужно переписать под `new_id_area / norm_plan / norm_fact /
losses / description / reason / measures`, а не просто раскомментировать.

Референс по маппингу локальных полей ↔ ключей payload'а — уже готовый блок «Дефекты» в тех же
файлах (`defects`/`array_defects`), он использует те же имена `new_id_area`/`reason`/`measures`/
`description`, что и `corrective_actions` — паттерн копируется 1-в-1:

- Загрузка из ответа (Edit-диалоги): `areaId: Number(defect.new_id_area) || null`, `root:
  defect.reason || ""`, `measures: defect.measures || ""`, `description: defect.description ||
  ""`.
- Сборка payload'а: `new_id_area: defect.areaId`, `reason: defect.root`, `measures:
  defect.measures`, `description: defect.description`.

Локальная форма поля для корректирующих действий (имя в `data`, не путать с ключом payload'а):
`{ id (локальный ключ v-for), areaId, normPlan, normFact, losses, description, reason, measures
}`.

**Важно про форматирование файлов**: где-то между сессиями часть файлов (минимум
`shift-interface-legacy/DialogAddNewModel.vue`) была переформатирована с табов на пробелы
(автоформатирование при коммите/мердже — не моя правка). Перед правкой каждого следующего файла
проверять фактический стиль отступов на месте (`cat -A` на пару строк вокруг блока), не полагаться
на память о предыдущих файлах — в разных файлах может отличаться.

## Пошаговый план

Выполняется строго по одному пункту, каждый отмечается `[x]` по факту сделанного и
проверенного (синтаксис-чек компилятором Vue после каждого файла).

### Общее для всех 4 файлов (шаблон правки, применяется к каждому файлу отдельным пунктом ниже)

Для каждого файла:
1. Раскомментировать блок (убрать `<!--`/`-->` вокруг разметки).
2. Переписать поля карточки:
   - Убрать: «Вид простоя», «Время простоя, мин.», «Начало простоя», «Окончание простоя»,
     «Модели» (не применимо к корректирующим действиям).
   - «Участок» — оставить, поправить `item-value` с `area_title` на `id`, `v-model` —
     `value.areaId` (было `value.area`).
   - Добавить «Норма план:» — `v-text-field type="number" v-model="value.normPlan"`.
   - Добавить «Норма факт:» — `v-text-field type="number" v-model="value.normFact"`.
   - «Потери в шт.» — оставить, `v-model="value.losses"` (без изменений).
   - «Описание» — оставить, `v-model="value.description"` (без изменений).
   - «Корневая причина» → переименовать в «Причина», `v-model="value.reason"` (было
     `value.rootCause`).
   - «Действия» — оставить надпись, `v-model="value.measures"` (было `value.measuresTaken`).
   - Тултипы-подсказки (`v-tooltip`/`downtimeFieldHints`) у полей, где они были скопированы с
     простоев, убрать вместе с остальной завязкой на простои — для корректирующих действий
     своих текстов подсказок нет.
3. Переписать `correctiveActionGroup()` (фабрика новой строки):
   ```js
   correctiveActionGroup() {
     return {
       id: Date.now() + Math.random(),
       areaId: null,
       normPlan: null,
       normFact: null,
       losses: null,
       description: "",
       reason: "",
       measures: "",
     }
   }
   ```
4. Проверить, что после раскомментирования между «Дефекты» и «Участки» остался ровно один
   `<v-divider>`.
5. `resetFormData`/`resetForm` уже сбрасывает `this.correctiveActions = []` (сделано в прошлой
   сессии) — проверить, что осталось на месте, не трогать иначе.

Плюс для Edit-диалогов (шаг 6) и для всех диалогов (шаг 7, payload):

6. **Только Edit-диалоги** — добавить загрузку из ответа рядом с `this.defects = ...`:
   ```js
   this.correctiveActions =
     data.corrective_actions?.map((ca, index) => ({
       id: Date.now() + Math.random() + index,
       areaId: Number(ca.new_id_area) || null,
       normPlan: ca.norm_plan ?? null,
       normFact: ca.norm_fact ?? null,
       losses: ca.losses ?? null,
       description: ca.description || "",
       reason: ca.reason || "",
       measures: ca.measures || "",
     })) || [];
   ```
7. **Все 4 диалога** — добавить сборку payload'а рядом с `defects:`/`down_timers:` в объекте,
   который уходит в `$emit`:
   ```js
   corrective_actions: this.correctiveActions.map((ca) => ({
     new_id_area: ca.areaId,
     norm_plan: ca.normPlan,
     norm_fact: ca.normFact,
     losses: ca.losses,
     description: ca.description,
     reason: ca.reason,
     measures: ca.measures,
   })),
   ```

### Чек-лист выполнения

- [x] **1.** `shift-interface-legacy/dialogs/DialogAddNewModel.vue` — шаги 1-5, 7 (Add-диалог,
      загрузки из ответа нет). Сделано: блок раскомментирован (заменён по номерам строк из-за
      смешанных пробелов/табов в файле), поля переписаны, фабрика переписана,
      `corrective_actions` добавлен в payload `saveModelData` рядом с `down_timers`, один
      разделитель между «Дефекты» и «Участки», `resetForm` уже сбрасывал массив. Синтаксис-чек
      Vue-компилятором пройден, `render` содержит новые поля и не содержит `correctiveActions`
      вне видимой части.
- [x] **2.** `shift-interface-legacy/dialogs/DialogEditModel.vue` — шаги 1-7. Сделано: блок
      раскомментирован (сплайс по номерам строк), поля переписаны (стиль колонок `flex-col-min` -
      именно он используется в этом файле, не `d-flex flex-column`, как в AddNewModel), фабрика
      переписана, добавлена загрузка `this.correctiveActions` из `data.corrective_actions` рядом
      с `this.defects`, `corrective_actions` добавлен в payload рядом с `down_timers`, один
      разделитель, `resetFormData` уже сбрасывал массив. Отдельно всплыл и исправлен побочный
      баг: сплайс по строкам скрестил CRLF (родной перевод строк файла) с LF (из временного
      файла блока) - нормализовал весь файл обратно к CRLF, синтаксис-чек и число CRLF-строк
      проверены явно.
- [x] **3.** `shift-interface/dialogs/DialogAddNewModel.vue` — шаги 1-5, 7. Сделано: этот файл
      использует табы (не пробелы, как legacy) и стиль колонок `d-flex flex-column` (как в
      legacy AddNewModel). До правки в файле реально были две подряд идущие видимые дивайдер-
      полосы (баг из скриншота пользователя, тут его никто не чинил вручную) — заменой строк
      695-974 разом (обе полосы + всё между ними) на новый блок (полоса + контент + полоса)
      это само исправилось. Фабрика и payload (`saveModelData`) переписаны. Синтаксис-чек и
      CRLF-консистентность проверены явно.
- [x] **4.** `shift-interface/dialogs/DialogEditModel.vue` — шаги 1-7. Сделано: табы + стиль
      `flex-col-min` (как в legacy DialogEditModel.vue). До правки тут тоже была видимая двойная
      полоса (как в п.3) — исправилась той же заменой обоих дивайдеров разом. Загрузка из ответа
      добавлена рядом с `defects`, payload — рядом с `down_timers`. Синтаксис-чек и
      CRLF-консистентность проверены явно.
- [x] **5.** Синтаксис-проверка всех 4 файлов компилятором Vue разом — пройдена, ошибок нет.
      `git diff --stat`: `DialogAddNewModel.vue` (legacy) 474 строки, `DialogEditModel.vue`
      (legacy) 174, `DialogAddNewModel.vue` (новый) 171, `DialogEditModel.vue` (новый) 122 —
      итого 4 файла, +308/-633 строк.
- [x] **6.** Сообщено пользователю: перед реальным использованием на деве нужно прогнать
      `pnpm run migrate:latest` в `pc_andon_backend` — сам не запускаю, это его/бэкендера зона.
      Подтверждено пользователем: миграция уже накатана, таблица
      `andon_master_workplace.corrective_actions` есть — можно проверять руками end-to-end.
- [x] **7.** Финальное резюме дано пользователю в чате.

## Явно вне скопа этого плана

- Никаких новых бэкенд-роутов/файлов — по инструкции их нет.
- Не трогаю логику `down_timers`/`defects`/`area_in_out` — только добавляю параллельную ветку.
- Не добавляю «Объединить»/«Разделить» для корректирующих действий — этой механики никогда не
  было в заготовке для этого блока (она про авто-обнаруженные простои).
- Миграцию на бэкенде не запускаю (см. пункт 6 чек-листа) — это со стороны пользователя.
