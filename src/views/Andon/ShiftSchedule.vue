<template>
  <div class="shift-schedule-page">
    <div class="page-shell">
      <v-alert v-if="!loading && areas.length === 0" type="warning" dense text class="schedule-alert">
        Нет участков с интеграцией ISTM (flag_stm). Управление сменами недоступно.
      </v-alert>

      <v-alert v-if="errorMessage" type="error" dense text class="schedule-alert">
        {{ errorMessage }}
      </v-alert>

      <section
        v-for="(shift, shiftIndex) in shifts"
        v-show="areas.length > 0"
        :key="shift.key"
        class="shift-section"
      >
        <div
          v-for="(row, rowIndex) in shift.rows"
          :key="row.key"
          class="shift-row"
        >
          <div class="shift-row-grid">
            <div v-if="rowIndex === 0" class="field-block field-block--name">
              <div class="field-label">Название:</div>
              <v-text-field
                v-model="shift.name"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input schedule-input--name"
              />
            </div>
            <div
              v-else
              class="field-block field-block--name field-block--spacer"
            ></div>

            <div class="field-block">
              <div class="field-label">Участок:</div>
              <v-select
                v-model="row.area"
                :items="areas"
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
              <v-select
                v-model="row.startDay"
                :items="days"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input"
                :menu-props="{ offsetY: true }"
              />
            </div>

            <div class="field-block field-block--time">
              <div class="field-label">Время:</div>
              <v-text-field
                v-model="row.startTime"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input schedule-input--time"
              />
            </div>

            <div class="field-block">
              <div class="field-label">Окончание:</div>
              <v-select
                v-model="row.endDay"
                :items="days"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input"
                :menu-props="{ offsetY: true }"
              />
            </div>

            <div class="field-block field-block--time">
              <div class="field-label">Время:</div>
              <v-text-field
                v-model="row.endTime"
                outlined
                dense
                hide-details
                background-color="#FFFFFF"
                class="schedule-input schedule-input--time"
              />
            </div>
          </div>

          <v-btn
            icon
            class="remove-row-btn"
            @click="removeRow(shiftIndex, rowIndex)"
          >
            <v-icon size="18">mdi-close-box-outline</v-icon>
          </v-btn>
        </div>

        <div class="shift-actions">
          <div class="shift-actions__left">
            <template v-if="shiftIndex === shifts.length - 1">
              <v-btn icon class="circle-action-btn" @click="addNewShift">
                <v-icon size="24">mdi-plus</v-icon>
              </v-btn>
              <span class="inline-action-label">Новая смена</span>
            </template>

            <v-btn
              icon
              class="circle-action-btn"
              @click="addAdditionalRow(shiftIndex)"
            >
              <v-icon size="24">mdi-plus</v-icon>
            </v-btn>
            <span class="inline-action-label">Дополнительная смена</span>
          </div>

          <div class="shift-actions__right">
            <v-btn
              depressed
              class="save-shift-btn"
              :loading="shift.saving"
              @click="saveShift(shiftIndex)"
            >
              Сохранить
            </v-btn>

            <v-btn
              depressed
              class="delete-shift-btn"
              @click="removeShift(shiftIndex)"
            >
              Удалить всю смену
            </v-btn>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import {
  fetchShiftTemplates,
  createShiftTemplate,
  updateShiftTemplate,
  deleteShiftTemplate,
  fetchStmAreas,
} from "@/api/shift-schedule/shiftScheduleService";

let shiftKeySequence = 1;
let rowKeySequence = 1;

function nextShiftKey() {
  const currentKey = shiftKeySequence;
  shiftKeySequence += 1;
  return `shift-${currentKey}`;
}

function nextRowKey() {
  const currentKey = rowKeySequence;
  rowKeySequence += 1;
  return `row-${currentKey}`;
}

// "HH:mm:ss" -> "HH:mm" (время из PostgreSQL приходит с секундами)
function formatTime(value) {
  return typeof value === "string" ? value.slice(0, 5) : value;
}

export default {
  name: "ShiftSchedule",
  data() {
    return {
      days: [
        "Понедельник",
        "Вторник",
        "Среда",
        "Четверг",
        "Пятница",
        "Суббота",
        "Воскресенье",
      ],
      areas: [],
      shifts: [],
      loading: false,
      errorMessage: "",
    };
  },
  async created() {
    this.loading = true;
    try {
      await this.loadAreas();
      await this.loadShifts();
    } finally {
      this.loading = false;
    }
  },
  methods: {
    dayToNumber(label) {
      return this.days.indexOf(label) + 1;
    },
    numberToDay(number) {
      return this.days[number - 1];
    },
    async loadAreas() {
      try {
        const areas = await fetchStmAreas();
        this.areas = areas.map((area) => ({
          text: area.area_title,
          value: area.id,
        }));
      } catch (error) {
        this.areas = [];
        this.errorMessage = "Не удалось получить список участков";
      }
    },
    async loadShifts() {
      try {
        const templates = await fetchShiftTemplates();
        if (templates.length) {
          this.shifts = templates.map((template) => this.mapServerShiftToLocal(template));
        } else {
          this.resetForm();
        }
      } catch (error) {
        this.errorMessage = "Не удалось получить список смен";
      }
    },
    mapServerShiftToLocal(serverShift) {
      const rows = (serverShift.rows || []).map((row) => ({
        key: nextRowKey(),
        id: row.id,
        area: row.area_id,
        startDay: this.numberToDay(row.start_day),
        startTime: formatTime(row.start_time),
        endDay: this.numberToDay(row.end_day),
        endTime: formatTime(row.end_time),
      }));

      return {
        key: nextShiftKey(),
        id: serverShift.id,
        name: serverShift.name,
        saving: false,
        rows: rows.length ? rows : [this.createRow(0)],
      };
    },
    createRow(index = 0) {
      const startIndex = index % this.days.length;
      const endIndex = (index + 1) % this.days.length;

      return {
        key: nextRowKey(),
        id: null,
        area: this.areas[0]?.value ?? null,
        startDay: this.days[startIndex],
        startTime: "08:00",
        endDay: this.days[endIndex],
        endTime: "17:00",
      };
    },
    createShift() {
      return {
        key: nextShiftKey(),
        id: null,
        name: `Смена ${this.shifts.length + 1 || 1}`,
        saving: false,
        rows: [this.createRow(0)],
      };
    },
    resetForm() {
      this.shifts = [this.createShift()];
    },
    addNewShift() {
      this.shifts.push(this.createShift());
    },
    addAdditionalRow(shiftIndex) {
      const shift = this.shifts[shiftIndex];
      if (!shift) return;

      shift.rows.push(this.createRow(shift.rows.length));
    },
    removeRow(shiftIndex, rowIndex) {
      const shift = this.shifts[shiftIndex];
      if (!shift) return;

      if (shift.rows.length === 1) {
        this.removeShift(shiftIndex);
        return;
      }

      shift.rows.splice(rowIndex, 1);
    },
    async removeShift(shiftIndex) {
      const shift = this.shifts[shiftIndex];
      if (!shift) return;

      this.errorMessage = "";

      if (shift.id) {
        try {
          await deleteShiftTemplate(shift.id);
        } catch (error) {
          this.errorMessage =
            error?.response?.data?.message || "Не удалось удалить смену";
          return;
        }
      }

      if (this.shifts.length === 1) {
        this.resetForm();
        return;
      }

      this.shifts.splice(shiftIndex, 1);
    },
    async saveShift(shiftIndex) {
      const shift = this.shifts[shiftIndex];
      if (!shift) return;

      this.errorMessage = "";

      if (!shift.name || !shift.name.trim()) {
        this.errorMessage = "Введите название смены";
        return;
      }

      const payload = {
        name: shift.name.trim(),
        rows: shift.rows.map((row) => ({
          area_id: row.area,
          start_day: this.dayToNumber(row.startDay),
          start_time: row.startTime,
          end_day: this.dayToNumber(row.endDay),
          end_time: row.endTime,
        })),
      };

      shift.saving = true;
      try {
        const serverShift = shift.id
          ? await updateShiftTemplate(shift.id, payload)
          : await createShiftTemplate(payload);

        const localShift = this.mapServerShiftToLocal(serverShift);
        localShift.key = shift.key;
        this.shifts.splice(shiftIndex, 1, localShift);
      } catch (error) {
        this.errorMessage =
          error?.response?.data?.message || "Не удалось сохранить смену";
      } finally {
        shift.saving = false;
      }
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

.shift-row + .shift-row {
  margin-top: 8px;
}

.shift-row {
  position: relative;
  padding-right: 26px;
}

.shift-row-grid {
  display: grid;
  grid-template-columns: 252px 252px 252px 84px 252px 84px;
  column-gap: 14px;
  align-items: end;
}

.field-block {
  min-width: 0;
}

.field-block--name {
  width: 252px;
}

.field-block--time {
  width: 84px;
}

.field-block--spacer {
  visibility: hidden;
}

.field-label {
  margin-bottom: 5px;
  color: #222;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.2;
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

.remove-row-btn {
  position: absolute;
  top: 25px;
  right: 0;
  width: 18px !important;
  height: 18px !important;
  min-width: 18px !important;
  padding: 0 !important;
  color: #8b8b8b !important;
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
  gap: 10px;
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

@media (max-width: 1600px) {
  .shift-row-grid {
    grid-template-columns:
      minmax(220px, 1fr) minmax(220px, 1fr) minmax(220px, 1fr)
      84px minmax(220px, 1fr) 84px 22px;
  }
}

@media (max-width: 1280px) {
  .shift-section {
    padding: 18px 20px 12px;
  }

  .shift-row-grid {
    grid-template-columns: repeat(2, minmax(220px, 1fr));
    row-gap: 12px;
  }

  .field-block--name,
  .field-block--time {
    width: auto;
  }

  .field-block--spacer {
    display: none;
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

  .remove-row-btn {
    top: 0;
    right: 0;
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
