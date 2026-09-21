<template>
  <div class="shift-schedule-page">
    <div class="page-shell">
      <v-progress-linear v-if="loading" indeterminate color="#2d2d2d" />

      <v-alert v-if="errorMessage" type="error" dense text class="schedule-alert">
        {{ errorMessage }}
      </v-alert>

      <section
        v-for="(schedule, scheduleIndex) in schedules"
        :key="schedule.key"
        class="shift-section"
      >
        <div class="schedule-head">
          <div class="field-block">
            <div class="field-label">Название:</div>
            <v-text-field
              v-model="schedule.title"
              outlined
              dense
              hide-details
              placeholder="Например: 3 смены по 8 ч"
              background-color="#FFFFFF"
              class="schedule-input"
            />
          </div>

          <div class="field-block">
            <div class="field-label">Участки:</div>
            <v-autocomplete
              v-model="schedule.areaIds"
              :items="areaOptions(schedule)"
              multiple
              small-chips
              deletable-chips
              outlined
              dense
              hide-details
              no-data-text="Участки не найдены"
              background-color="#FFFFFF"
              class="schedule-input schedule-input--areas"
              :menu-props="{ offsetY: true }"
            />
          </div>
        </div>

        <div
          v-for="(item, itemIndex) in schedule.items"
          :key="item.key"
          class="shift-row"
        >
          <div class="shift-row-grid">
            <div class="field-block">
              <div class="field-label">Смена:</div>
              <v-select
                v-model="item.shift"
                :items="shiftOptions(item)"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input"
                :menu-props="{ offsetY: true }"
              />
            </div>

            <div class="field-block">
              <div class="field-label">Начало:</div>
              <v-text-field
                v-model="item.timeStart"
                type="time"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input schedule-input--time"
              />
            </div>

            <div class="field-block">
              <div class="field-label">Окончание:</div>
              <v-text-field
                v-model="item.timeEnd"
                type="time"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input schedule-input--time"
              />
            </div>

            <div class="field-block">
              <div class="field-label">Длительность:</div>
              <div class="duration-value">{{ shiftDuration(item) }}</div>
            </div>

            <div class="field-block field-block--days">
              <div class="field-label">
                Дни недели:
                <span v-if="item.days.length === 0" class="field-hint">каждый день</span>
              </div>
              <v-btn-toggle
                v-model="item.days"
                multiple
                dense
                class="days-toggle"
                active-class="days-toggle__day--active"
              >
                <v-btn
                  v-for="day in days"
                  :key="day.value"
                  :value="day.value"
                  small
                  class="days-toggle__day"
                >
                  {{ day.text }}
                </v-btn>
              </v-btn-toggle>
            </div>

            <v-btn
              depressed
              class="remove-item-btn"
              :disabled="schedule.items.length === 1"
              @click="removeItem(schedule, itemIndex)"
            >
              Удалить смену
            </v-btn>
          </div>
        </div>

        <ul v-if="scheduleConflicts(schedule).length" class="schedule-conflicts">
          <li v-for="conflict in scheduleConflicts(schedule)" :key="conflict">
            {{ conflict }}
          </li>
        </ul>

        <div class="shift-actions">
          <div class="shift-actions__left">
            <template v-if="scheduleIndex === schedules.length - 1">
              <v-btn icon class="circle-action-btn" @click="addSchedule">
                <v-icon size="24">mdi-plus</v-icon>
              </v-btn>
              <span class="inline-action-label">Новый график</span>
            </template>

            <v-btn icon class="circle-action-btn" @click="addItem(schedule)">
              <v-icon size="24">mdi-plus</v-icon>
            </v-btn>
            <span class="inline-action-label">Дополнительная смена</span>
          </div>

          <div class="shift-actions__right">
            <span v-if="isDirty(schedule)" class="unsaved-hint">
              Есть несохранённые изменения
            </span>

            <v-btn
              depressed
              class="save-shift-btn"
              :loading="schedule.saving"
              :disabled="scheduleConflicts(schedule).length > 0"
              @click="saveSchedule(schedule.key)"
            >
              Сохранить
            </v-btn>

            <v-btn
              depressed
              class="delete-shift-btn"
              :loading="schedule.deleting"
              @click="removeSchedule(schedule.key)"
            >
              Удалить график
            </v-btn>
          </div>
        </div>
      </section>
    </div>

    <BaseDialog
      v-model="confirm.open"
      :width="480"
      compact-header
      @closeDialog="closeConfirm"
    >
      <template #header>{{ confirm.title }}</template>

      <p class="confirm-message">{{ confirm.message }}</p>
      <ul v-if="confirm.lines.length" class="confirm-lines">
        <li v-for="line in confirm.lines" :key="line">{{ line }}</li>
      </ul>

      <template #footer>
        <v-btn depressed class="confirm-cancel-btn" @click="closeConfirm">
          Отмена
        </v-btn>
        <v-btn depressed class="save-shift-btn" @click="runConfirmAction">
          {{ confirm.confirmText }}
        </v-btn>
      </template>
    </BaseDialog>
  </div>
</template>

<script>
import BaseDialog from "@/components/base-components/BaseDialog.vue";
import {
  fetchShiftSchedules,
  fetchShiftScheduleAreas,
  createShiftSchedule,
  updateShiftSchedule,
  deleteShiftSchedule,
} from "@/api/shift-schedule/shiftScheduleService";
import {
  SHIFT_NUMBERS,
  dayTitle,
  findFreeSlot,
  findItemConflicts,
  freeShiftNumber,
  nextItemPlacement,
} from "@/general-functions/shiftScheduleIntervals";

const DAYS = [
  { value: 1, text: "пн" },
  { value: 2, text: "вт" },
  { value: 3, text: "ср" },
  { value: 4, text: "чт" },
  { value: 5, text: "пт" },
  { value: 6, text: "сб" },
  { value: 7, text: "вс" },
];

// длительность новой смены по умолчанию
const DEFAULT_SHIFT_MINUTES = 8 * 60;

let keySequence = 1;

function nextKey(prefix) {
  const key = `${prefix}-${keySequence}`;
  keySequence += 1;
  return key;
}

// "ЧЧ:ММ" + минуты -> "ЧЧ:ММ" по кругу суток
function addMinutes(time, minutes) {
  const [hours, mins] = time.split(":").map(Number);
  const total = (((hours * 60 + mins + minutes) % 1440) + 1440) % 1440;
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

// "ЧЧ:ММ" -> минуты от начала суток, null - время не заполнено
function timeToMinutes(time) {
  const match = typeof time === "string" ? time.match(/^(\d{2}):(\d{2})/) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

// длительность смены в минутах (как time_shift смены: 480, 720); окончание меньше
// начала - смена заканчивается на следующий день
function formatShiftDuration(timeStart, timeEnd) {
  const start = timeToMinutes(timeStart);
  const end = timeToMinutes(timeEnd);
  if (start === null || end === null || start === end) return "—";

  const minutes = end > start ? end - start : end + 1440 - start;
  return `${minutes} мин`;
}

function mapServerItem(item) {
  return {
    key: nextKey("item"),
    id: item.id,
    shift: item.shift,
    timeStart: item.time_start,
    timeEnd: item.time_end,
    // null на сервере - "каждый день", на экране это пустой выбор дней
    days: item.days_of_week || [],
  };
}

function toPayloadItem(item) {
  return {
    id: item.id,
    shift: item.shift,
    time_start: item.timeStart,
    time_end: item.timeEnd,
    days_of_week: item.days.length ? [...item.days].sort((a, b) => a - b) : null,
  };
}

// сохранённое состояние графика (название и смены) - для признака несохранённых изменений;
// сохранённые участки - в savedAreas
function snapshotOf(schedule) {
  return {
    title: schedule.title.trim(),
    items: JSON.stringify(schedule.items.map(toPayloadItem)),
  };
}

function sortedIds(ids) {
  return JSON.stringify([...ids].sort((a, b) => a - b));
}

function mapServerSchedule(schedule) {
  const areas = schedule.areas || [];
  const localSchedule = {
    key: nextKey("schedule"),
    id: schedule.id,
    title: schedule.title,
    areaIds: areas.map((area) => area.id_area),
    // назначения, сохранённые на сервере, - для подписей, подтверждения удаления
    // и признака несохранённых изменений
    savedAreas: areas,
    items: (schedule.items || []).map(mapServerItem),
    saving: false,
    deleting: false,
  };
  localSchedule.saved = snapshotOf(localSchedule);
  return localSchedule;
}

export default {
  name: "ShiftSchedule",
  components: { BaseDialog },
  data() {
    return {
      days: DAYS,
      areas: [],
      schedules: [],
      loading: false,
      errorMessage: "",
      confirm: {
        open: false,
        title: "",
        message: "",
        lines: [],
        confirmText: "",
        action: null,
      },
    };
  },
  async created() {
    this.loading = true;
    try {
      await Promise.all([this.loadAreas(), this.loadSchedules()]);
    } finally {
      this.loading = false;
    }
  },
  methods: {
    async loadAreas() {
      try {
        this.areas = await fetchShiftScheduleAreas();
      } catch (error) {
        this.areas = [];
        this.errorMessage = "Не удалось получить список участков";
      }
    },
    async loadSchedules() {
      try {
        const schedules = await fetchShiftSchedules();
        this.schedules = schedules.length
          ? schedules.map(mapServerSchedule)
          : [this.createSchedule()];
      } catch (error) {
        this.errorMessage = "Не удалось получить список графиков";
      }
    },
    findSchedule(key) {
      return this.schedules.find((schedule) => schedule.key === key) || null;
    },
    // участок, назначенный другому графику, подписан его названием - при сохранении
    // экран спросит, переносить ли участок
    areaOptions(schedule) {
      const options = this.areas.map((area) => ({
        value: area.id,
        text:
          area.id_schedule && area.id_schedule !== schedule.id
            ? `${area.area_title} («${area.schedule_title}»)`
            : area.area_title,
      }));
      // назначение на участок, которого нет среди активных, всё равно показываем
      const known = new Set(this.areas.map((area) => area.id));
      schedule.savedAreas
        .filter((area) => !known.has(area.id_area))
        .forEach((area) =>
          options.push({
            value: area.id_area,
            text: area.area_title || `Участок ${area.id_area}`,
          })
        );
      return options;
    },
    // первая смена нового графика: 08:00-16:00, каждый день
    createItem() {
      return {
        key: nextKey("item"),
        id: null,
        shift: 1,
        timeStart: "08:00",
        timeEnd: addMinutes("08:00", DEFAULT_SHIFT_MINUTES),
        days: [],
      };
    },
    // Следующая смена графика встаёт с окончания последней (перешла через полночь - уже на
    // следующий день) и только на свободное время: смены графика не пересекаются на ленте
    // недели. Возвращает { item } или { error } - свободного времени или номера смены нет.
    createNextItem(schedule) {
      const items = schedule.items.map(toPayloadItem);
      const placement = nextItemPlacement(items[items.length - 1]);
      const daysText = placement.days
        ? placement.days.map(dayTitle).join(", ")
        : "каждый день";

      // сначала номер: если в эти дни уже есть смены 1, 2 и 3, четвёртой быть не может,
      // сколько бы свободного времени ни оставалось
      const shift = freeShiftNumber(
        items,
        placement.days,
        items[items.length - 1].shift + 1
      );
      if (shift === null) {
        return {
          error: `В эти дни (${daysText}) уже заданы все три смены - 1, 2 и 3`,
        };
      }

      const slot = findFreeSlot(
        items,
        placement.days,
        placement.timeStart,
        DEFAULT_SHIFT_MINUTES
      );
      if (slot.blockedBy) {
        const { day, timeStart, timeEnd } = slot.blockedBy;
        return {
          error:
            `Свободного времени нет (${daysText}): ${dayTitle(day)} ${timeStart}–${timeEnd} ` +
            "уже занято. Сократите другую смену или выберите другие дни",
        };
      }

      return {
        item: {
          key: nextKey("item"),
          id: null,
          shift,
          timeStart: slot.timeStart,
          timeEnd: slot.timeEnd,
          days: placement.days ? [...placement.days] : [],
        },
      };
    },
    // В списке только допустимые номера. Сохранённый раньше недопустимый номер (смена 4)
    // добавляется в опции своей строки - иначе поле выглядело бы пустым; сохранить его не даст
    // scheduleConflicts.
    shiftOptions(item) {
      return SHIFT_NUMBERS.includes(item.shift)
        ? SHIFT_NUMBERS
        : [...SHIFT_NUMBERS, item.shift];
    },
    // недопустимый номер, пересечения смен и повтор номера в один день - те же сообщения, что вернул бы сервер
    scheduleConflicts(schedule) {
      return findItemConflicts(schedule.items.map(toPayloadItem));
    },
    createSchedule() {
      const schedule = {
        key: nextKey("schedule"),
        id: null,
        title: "",
        areaIds: [],
        savedAreas: [],
        items: [this.createItem()],
        saving: false,
        deleting: false,
      };
      // нетронутая новая форма изменённой не считается
      schedule.saved = snapshotOf(schedule);
      return schedule;
    },
    shiftDuration(item) {
      return formatShiftDuration(item.timeStart, item.timeEnd);
    },
    isDirty(schedule) {
      return (
        schedule.title.trim() !== schedule.saved.title ||
        sortedIds(schedule.areaIds) !==
          sortedIds(schedule.savedAreas.map((area) => area.id_area)) ||
        JSON.stringify(schedule.items.map(toPayloadItem)) !== schedule.saved.items
      );
    },
    addSchedule() {
      this.schedules.push(this.createSchedule());
    },
    addItem(schedule) {
      const { item, error } = this.createNextItem(schedule);
      if (error) {
        this.$toast.error(error);
        return;
      }
      schedule.items.push(item);
    },
    removeItem(schedule, itemIndex) {
      // в графике должна остаться хотя бы одна смена - удаляется весь график отдельной кнопкой
      if (schedule.items.length === 1) return;
      schedule.items.splice(itemIndex, 1);
    },
    validateSchedule(schedule) {
      if (!schedule.title || !schedule.title.trim()) {
        return "Введите название графика";
      }
      const emptyIndex = schedule.items.findIndex(
        (item) => !item.timeStart || !item.timeEnd
      );
      if (emptyIndex !== -1) {
        return `Строка ${emptyIndex + 1}: укажите время начала и окончания`;
      }
      return this.scheduleConflicts(schedule)[0] || "";
    },
    async saveSchedule(key, { moveAreas = false } = {}) {
      const schedule = this.findSchedule(key);
      if (!schedule) return;

      const validationMessage = this.validateSchedule(schedule);
      if (validationMessage) {
        this.$toast.error(validationMessage);
        return;
      }

      const payload = {
        title: schedule.title.trim(),
        items: schedule.items.map(toPayloadItem),
        area_ids: schedule.areaIds,
        move_areas: moveAreas,
      };

      schedule.saving = true;
      try {
        const saved = schedule.id
          ? await updateShiftSchedule({ id: schedule.id, ...payload })
          : await createShiftSchedule(payload);

        const localSchedule = mapServerSchedule(saved);
        localSchedule.key = schedule.key;
        const index = this.schedules.indexOf(schedule);
        if (index !== -1) this.schedules.splice(index, 1, localSchedule);
        this.dropMovedAreas(localSchedule);

        this.$toast.success("График сохранён");
        await this.loadAreas();
      } catch (error) {
        const data = error?.response?.data;
        if (error?.response?.status === 409 && data?.conflicts?.length) {
          this.openConfirm({
            title: "Перенести участки?",
            message:
              "Эти участки уже назначены другим графикам. После сохранения они перейдут в этот график:",
            lines: data.conflicts.map(
              (conflict) => `${conflict.area_title} - сейчас в «${conflict.schedule_title}»`
            ),
            confirmText: "Перенести и сохранить",
            action: () => this.saveSchedule(key, { moveAreas: true }),
          });
        } else {
          this.$toast.error(data?.message || "Не удалось сохранить график");
        }
      } finally {
        schedule.saving = false;
      }
    },
    // участки, перенесённые в сохранённый график, убираем из остальных графиков на экране
    dropMovedAreas(savedSchedule) {
      const savedAreaIds = new Set(savedSchedule.areaIds);
      this.schedules.forEach((other) => {
        if (other.key === savedSchedule.key) return;
        const movedIds = other.savedAreas
          .map((area) => area.id_area)
          .filter((areaId) => savedAreaIds.has(areaId));
        if (movedIds.length === 0) return;
        other.savedAreas = other.savedAreas.filter((area) => !movedIds.includes(area.id_area));
        other.areaIds = other.areaIds.filter((areaId) => !movedIds.includes(areaId));
      });
    },
    removeSchedule(key) {
      const schedule = this.findSchedule(key);
      if (!schedule) return;

      if (!schedule.id) {
        this.dropLocalSchedule(key);
        return;
      }

      const areaTitles = schedule.savedAreas.map((area) => area.area_title);
      this.openDeleteConfirm(schedule, areaTitles);
    },
    openDeleteConfirm(schedule, areaTitles) {
      this.openConfirm({
        title: "Удалить график?",
        message: areaTitles.length
          ? `График «${schedule.title}» назначен участкам - у них не останется графика смен:`
          : `График «${schedule.title}» будет удалён.`,
        lines: areaTitles,
        confirmText: "Удалить",
        action: () =>
          this.deleteSchedule(schedule.key, { unassignAreas: areaTitles.length > 0 }),
      });
    },
    async deleteSchedule(key, { unassignAreas }) {
      const schedule = this.findSchedule(key);
      if (!schedule) return;

      schedule.deleting = true;
      try {
        await deleteShiftSchedule({ id: schedule.id, unassignAreas });
        this.dropLocalSchedule(key);
        this.$toast.success("График удалён");
        await this.loadAreas();
      } catch (error) {
        const data = error?.response?.data;
        // пока экран был открыт, графику назначили участки - спрашиваем ещё раз
        if (error?.response?.status === 409 && data?.areas?.length) {
          this.openDeleteConfirm(
            schedule,
            data.areas.map((area) => area.area_title)
          );
        } else {
          this.$toast.error(data?.message || "Не удалось удалить график");
        }
      } finally {
        schedule.deleting = false;
      }
    },
    dropLocalSchedule(key) {
      if (this.schedules.length === 1) {
        this.schedules = [this.createSchedule()];
        return;
      }
      this.schedules = this.schedules.filter((schedule) => schedule.key !== key);
    },
    openConfirm({ title, message, lines = [], confirmText, action }) {
      this.confirm = { open: true, title, message, lines, confirmText, action };
    },
    closeConfirm() {
      this.confirm.open = false;
      this.confirm.action = null;
    },
    async runConfirmAction() {
      const action = this.confirm.action;
      this.closeConfirm();
      if (action) await action();
    },
  },
};
</script>

<style scoped>
.shift-schedule-page {
  min-height: calc(100vh - 32px);
  background: #ffffff;
}

.page-shell {
  width: 100%;
}

.shift-section {
  padding: 18px 32px 12px;
  border-top: 1px solid #cfcfcf;
}

.schedule-head {
  display: grid;
  grid-template-columns: 252px minmax(320px, 1fr);
  column-gap: 14px;
  align-items: end;
  margin-bottom: 14px;
}

.shift-row + .shift-row {
  margin-top: 8px;
}

.shift-row-grid {
  display: grid;
  grid-template-columns: 110px 120px 120px 110px max-content 1fr;
  column-gap: 14px;
  align-items: end;
}

.field-block {
  min-width: 0;
}

.field-label {
  margin-bottom: 5px;
  color: #222;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.2;
}

.duration-value {
  display: flex;
  align-items: center;
  height: 34px;
  color: #222;
  font-size: 14px;
  white-space: nowrap;
}

.field-hint {
  margin-left: 6px;
  color: #8b8b8b;
  font-weight: 400;
}

.schedule-input {
  margin-top: 0;
  padding-top: 0;
}

.schedule-input::v-deep .v-input__slot {
  min-height: 34px !important;
  margin-bottom: 0 !important;
  border-color: #cbcbcb !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
}

.schedule-input::v-deep input,
.schedule-input::v-deep .v-select__selection {
  font-size: 14px;
  color: #222;
}

.schedule-input::v-deep .v-text-field__details,
.schedule-input::v-deep .v-messages {
  display: none;
}

.schedule-input::v-deep .v-select__slot .v-input__append-inner {
  margin-top: 6px;
}

.schedule-input::v-deep .v-icon {
  color: #9a9a9a !important;
}

.schedule-input--time::v-deep .v-input__slot {
  padding: 0 8px !important;
}

.schedule-input--areas::v-deep .v-select__selections {
  padding: 2px 0 !important;
}

.days-toggle {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
}

.days-toggle__day {
  min-width: 38px !important;
  height: 34px !important;
  padding: 0 8px !important;
  background: #ffffff !important;
  color: #4f4f4f !important;
  font-size: 13px;
  text-transform: none;
  letter-spacing: 0;
}

.days-toggle__day--active {
  background: #2d2d2d !important;
  color: #ffffff !important;
}

.remove-item-btn {
  justify-self: end;
  min-width: 160px !important;
  height: 34px !important;
  padding: 0 16px !important;
  background: #efefef !important;
  color: #4f4f4f !important;
  font-size: 14px;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  box-shadow: none !important;
}

/* последнюю смену графика удалить нельзя - кнопка неактивна */
.remove-item-btn.v-btn--disabled {
  background: #f6f6f6 !important;
  color: #b5b5b5 !important;
}

.shift-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 14px;
}

.shift-actions__left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.shift-actions__right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.unsaved-hint {
  margin-right: 6px;
  color: #b26a00;
  font-size: 13px;
  font-weight: 500;
}

.schedule-conflicts {
  margin: 4px 0 10px;
  padding: 8px 12px 8px 28px;
  border-radius: 4px;
  background: #ffebee;
  color: #b71c1c;
  font-size: 13px;
  font-weight: 500;
}

.schedule-alert {
  margin: 18px 32px 0;
}

.circle-action-btn {
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  background: #efefef !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2) !important;
}

.inline-action-label {
  margin-right: 20px;
  color: #2c2c2c;
  font-size: 13px;
}

.save-shift-btn {
  background: #2d2d2d !important;
  color: #ffffff !important;
}

.delete-shift-btn {
  min-width: 252px !important;
  height: 34px !important;
  padding: 0 18px !important;
  background: #efefef !important;
  color: #4f4f4f !important;
  font-size: 14px;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  box-shadow: none !important;
}

.confirm-cancel-btn {
  background: #efefef !important;
  color: #4f4f4f !important;
}

.confirm-message {
  margin-bottom: 8px;
  color: #222;
  font-size: 14px;
}

.confirm-lines {
  margin: 0;
  color: #222;
  font-size: 14px;
}

@media (max-width: 1280px) {
  .shift-section {
    padding: 18px 20px 12px;
  }

  .schedule-head {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 12px;
  }

  .shift-row-grid {
    grid-template-columns: repeat(4, minmax(90px, 1fr));
    row-gap: 12px;
  }

  .field-block--days {
    grid-column: 1 / -1;
  }

  .remove-item-btn {
    justify-self: start;
  }

  .shift-actions {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 768px) {
  .shift-section {
    padding: 16px;
  }

  .shift-row-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .days-toggle {
    flex-wrap: wrap;
  }

  .remove-item-btn {
    width: 100%;
  }

  .shift-actions__left {
    align-items: flex-start;
  }

  .delete-shift-btn {
    width: 100%;
    min-width: 0 !important;
  }
}
</style>
