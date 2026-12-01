<template>
  <div>
    <v-row>
      <v-col class="text-subtitle-2 text-uppercase">
        <div class="pl-3">
          <div v-for="(layout, index) in layouts" :key="index">
            <v-row class="text-left font-weight-bold" dense>
              <v-col>
                <PageHeader :title="`Перечень участков - ${layout.title}`" />
              </v-col>
            </v-row>
            <EmptyState message="Список пуст" v-if="!layout.areas[0].length" />
            <div class="workplace-grid">
              <div
                v-for="(area, index) in layout.areas[0]"
                :key="index"
                class="workplace-link"
                @click="handleAreaClick(layout, area)"
              >
                <div
                  class="workplace-card white--text text-uppercase"
                  :style="{ backgroundColor: accentBackground }"
                >
                  {{ area.area_title }}
                </div>
              </div>
            </div>
          </div>
          <div v-if="!isDemoMode">
            <v-divider class="mt-2 mb-2"></v-divider>

            <div class="d-flex justify-end align-center">
              <div
                class="init-group-shift-btn mr-2"
                style="background-color: #607d8b"
                @click="openOperatorsDialog"
              >
                Расстановка операторов
              </div>
              <div
                ref="groupRevisionNpButton"
                class="init-group-shift-btn mr-2"
                @click="goToGroupRevisionNp"
              >
                Групповое пересмотр {{ terms.gen }}
              </div>
              <div class="init-group-shift-btn" @click="openGroupShiftDialog">
                Групповое открытие смен
              </div>
            </div>
          </div>
        </div>
      </v-col>
    </v-row>

    <BaseDialog
      v-model="isOperatorsDialogOpen"
      @closeDialog="closeOperatorsDialog"
      class="text-caption"
    >
      <template #header>
        <span class="text-subtitle-1">Расстановка операторов</span>
      </template>

      <div
        class="operators-dialog-content"
        style="position: relative"
        @scroll.passive="handleOperatorsDialogContentScroll"
      >
        <div class="operators-dialog-actions">
          <div class="operators-help-wrapper">
            <v-btn
              id="tour-operators-help"
              icon
              small
              color="#718896"
              class="dialog-action-btn"
              @click.stop="toggleOperatorsHelpMenu"
              title="Инструкция и тур"
            >
              <v-icon>mdi-help-circle-outline</v-icon>
            </v-btn>

            <div v-if="isOperatorsHelpMenuOpen" class="operators-help-menu">
              <v-list dense>
                <v-list-item @click="openOperatorsInstruction">
                  <v-list-item-icon class="mr-3">
                    <v-icon small color="#718896"
                      >mdi-file-document-outline</v-icon
                    >
                  </v-list-item-icon>
                  <v-list-item-content>
                    <v-list-item-title class="text-caption font-weight-bold"
                      >Открыть инструкцию</v-list-item-title
                    >
                  </v-list-item-content>
                </v-list-item>

                <v-list-item @click="startOperatorsDialogTour">
                  <v-list-item-icon class="mr-3">
                    <v-icon small color="#718896">mdi-map-marker-path</v-icon>
                  </v-list-item-icon>
                  <v-list-item-content>
                    <v-list-item-title class="text-caption font-weight-bold"
                      >Запустить тур</v-list-item-title
                    >
                  </v-list-item-content>
                </v-list-item>
              </v-list>
            </div>
          </div>

          <v-btn
            id="tour-operators-refresh"
            icon
            small
            color="#718896"
            class="dialog-action-btn"
            :loading="isOperatorsDialogLoading"
            :disabled="isOperatorsDialogLoading"
            @click="refreshOperatorsData"
            title="Обновить данные"
          >
            <v-icon>mdi-refresh</v-icon>
          </v-btn>
        </div>

        <!-- Смены за сегодня -->
        <div id="tour-operators-filters" class="operators-dialog-filters">
          <div
            v-if="isOperatorsDialogFiltersDisabled"
            class="operators-dialog-filters__loading"
          >
            Данные загружаются, фильтры скоро станут доступны
          </div>

          <div class="operators-dialog-filter">
            <div class="operators-dialog-filter__label">Дата</div>
            <CustomCalendar
              ref="operatorsDateFilter"
              v-model="operatorsDialogFilters.date"
              :disabled="isOperatorsDialogFiltersDisabled"
              width="100%"
            />
          </div>

          <div class="operators-dialog-filter">
            <div class="operators-dialog-filter__label">Участок</div>
            <v-autocomplete
              ref="operatorsAreaFilter"
              v-model="operatorsDialogFilters.areaId"
              :items="operatorsDialogAreaFilterOptions"
              item-text="area_title"
              item-value="id"
              dense
              outlined
              clearable
              hide-details
              :loading="operatorsDialogFilterLoadingColor"
              :disabled="isOperatorsDialogFiltersDisabled"
              :menu-props="operatorsDialogMenuProps"
              class="operators-dialog-select"
              no-data-text="Нет данных"
              placeholder="Все участки"
            />
          </div>

          <div class="operators-dialog-filter">
            <div class="operators-dialog-filter__label">Сотрудник</div>
            <v-autocomplete
              ref="operatorsEmployeeFilter"
              v-model="operatorsDialogFilters.operatorId"
              :items="getOperatorsDialogOperatorOptions"
              :item-text="(item) => item.full_name || ''"
              item-value="id"
              dense
              outlined
              clearable
              hide-details
              :loading="operatorsDialogFilterLoadingColor"
              :disabled="isOperatorsDialogFiltersDisabled"
              :menu-props="operatorsDialogMenuProps"
              class="operators-dialog-select"
              no-data-text="Нет данных"
              placeholder="Все сотрудники"
            >
              <template #selection="{ item }">
                {{ item?.full_name || "" }}
              </template>
              <template #item="{ item }">
                <div class="operator-option">
                  <div class="font-weight-bold text-caption">
                    {{ item.full_name }}
                  </div>
                  <div class="caption grey--text text--darken-1 text-caption">
                    {{ item.job }}
                  </div>
                </div>
              </template>
            </v-autocomplete>
          </div>

          <v-btn
            small
            depressed
            color="#718896"
            class="operators-dialog-filter-reset white--text"
            :disabled="
              !hasOperatorsDialogFilters || isOperatorsDialogFiltersDisabled
            "
            title="Сбросить фильтры"
            @click="resetOperatorsDialogFilters"
          >
            Сброс
          </v-btn>
        </div>

        <div id="tour-operators-today-section" class="section-title">
          Смены за сегодня &middot {{ new Date().toLocaleDateString() }}
        </div>
        <div
          v-if="isOperatorsDialogLoading"
          class="d-flex flex-column align-center justify-center"
          style="min-height: 300px"
        >
          <v-progress-circular
            :value="operatorsDialogProgress"
            color="#718896"
            size="50"
            width="4"
          >
            <span
              class="text-caption font-weight-medium"
              style="font-size: 11px !important"
              >{{ operatorsDialogProgress }}%</span
            >
          </v-progress-circular>
          <div class="text-caption grey--text mt-2 font-italic">
            Загрузка данных участков...
          </div>
        </div>
        <div
          v-else-if="!todayAreasData.length"
          class="text-center my-4 grey--text text-caption"
        >
          Нет смен за сегодня
        </div>
        <div v-else class="operators-grid">
          <div
            v-for="(area, index) in todayAreasData"
            :key="'active-' + area.id + '-' + index"
            class="operator-area-card"
          >
            <div class="area-card-header">
              <div class="header-text-container">
                <div class="font-weight-bold text-uppercase area-title">
                  {{ area.area_title }}
                </div>
                <div v-if="area.shiftLabel" class="area-subtitle">
                  {{ area.shiftLabel }}
                </div>
                <div v-else-if="area.layouts_title" class="area-subtitle">
                  {{ area.layouts_title }}
                </div>
              </div>
              <div
                class="area-status"
                :class="area.isActive ? 'status-active' : 'status-inactive'"
              ></div>
            </div>
            <div class="area-card-body">
              <div
                class="model-info mb-2 text-caption grey--text text--darken-2"
              >
                <template v-if="getCardModels(area).length">
                  <div class="model-info__summary">
                    {{ getCardModels(area).length }}
                    {{ getModelsCountLabel(getCardModels(area).length) }}
                  </div>
                  <div
                    v-for="(model, modelIndex) in getCardModels(area)"
                    :key="getModelKey(model, modelIndex)"
                    class="model-info__row"
                    :class="{
                      'model-info__row--active': isModelInWork(area, model),
                    }"
                  >
                    <span class="model-info__index">
                      {{ String(modelIndex + 1).padStart(2, "0") }}
                    </span>
                    <span class="model-info__title">{{
                      getModelTitle(model)
                    }}</span>
                    <span
                      v-if="isModelInWork(area, model)"
                      class="model-info__badge"
                    >
                      В работе
                    </span>
                  </div>
                </template>
                <div v-else class="model-info__empty">
                  Нет активной наработки
                </div>
              </div>
              <v-divider class="mb-2"></v-divider>
              <div class="operators-list">
                <div
                  v-if="!area.operators.length"
                  class="grey--text text-caption font-italic"
                >
                  Операторы не назначены
                </div>
                <div v-else class="d-flex flex-column gap-1">
                  <div
                    v-for="(op, opIdx) in area.operators"
                    :key="opIdx"
                    class="operator-item"
                  >
                    <v-avatar
                      size="28"
                      color="#718896"
                      class="mr-2 white--text initials-avatar"
                    >
                      <span class="initials-text">{{
                        getInitials(op.name)
                      }}</span>
                    </v-avatar>
                    <div
                      class="d-flex flex-column"
                      style="min-width: 0; line-height: 1.2"
                    >
                      <span
                        class="text-truncate font-weight-medium"
                        style="font-size: 12px; color: #2d2d2d"
                        >{{ op.name }}</span
                      >
                      <span
                        class="text-truncate grey--text"
                        style="font-size: 11px"
                        >{{ op.role }}</span
                      >
                    </div>
                  </div>
                </div>
              </div>
              <div
                v-if="area.shifts && area.shifts.length"
                class="mt-auto pt-4"
              >
                <div class="shift-action-row">
                  <v-btn
                    small
                    block
                    depressed
                    class="shift-details-trigger-btn"
                    @click="
                      openShiftDetailsPreview(
                        area.singleShift
                          ? area.singleShift.id
                          : area.shifts[0].id,
                        getShiftPreviewTitle(area),
                        area,
                      )
                    "
                  >
                    Посмотреть детали смены
                  </v-btn>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Активные наработки -->
        <div id="tour-operators-active-section" class="section-title mt-6">
          Активные наработки
        </div>
        <div
          v-if="isOperatorsDialogLoading"
          class="d-flex flex-column align-center justify-center"
          style="min-height: 300px"
        >
          <v-progress-circular
            :value="operatorsDialogProgress"
            color="#718896"
            size="50"
            width="4"
          >
            <span
              class="text-caption font-weight-medium"
              style="font-size: 11px !important"
              >{{ operatorsDialogProgress }}%</span
            >
          </v-progress-circular>
          <div class="text-caption grey--text mt-2 font-italic">
            Загрузка данных участков...
          </div>
        </div>
        <div
          v-else-if="!activeNonTodayAreasData.length"
          class="text-center my-4 grey--text text-caption"
        >
          Нет активных наработок не за сегодня
        </div>
        <div v-else class="operators-grid">
          <div
            v-for="(area, index) in activeNonTodayAreasData"
            :key="'nontoday-' + area.id + '-' + index"
            class="operator-area-card"
          >
            <div class="area-card-header">
              <div class="header-text-container">
                <div class="font-weight-bold text-uppercase area-title">
                  {{ area.area_title }}
                </div>
                <div v-if="area.shiftLabel" class="area-subtitle">
                  {{ area.shiftLabel }}
                </div>
                <div v-else-if="area.layouts_title" class="area-subtitle">
                  {{ area.layouts_title }}
                </div>
              </div>
              <div
                class="area-status"
                :class="area.isActive ? 'status-active' : 'status-inactive'"
              ></div>
            </div>
            <div class="area-card-body">
              <div
                class="model-info mb-2 text-caption grey--text text--darken-2"
              >
                <template v-if="getCardModels(area).length">
                  <div class="model-info__summary">
                    {{ getCardModels(area).length }}
                    {{ getModelsCountLabel(getCardModels(area).length) }}
                  </div>
                  <div
                    v-for="(model, modelIndex) in getCardModels(area)"
                    :key="getModelKey(model, modelIndex)"
                    class="model-info__row"
                    :class="{
                      'model-info__row--active': isModelInWork(area, model),
                    }"
                  >
                    <span class="model-info__index">
                      {{ String(modelIndex + 1).padStart(2, "0") }}
                    </span>
                    <span class="model-info__title">{{
                      getModelTitle(model)
                    }}</span>
                    <span
                      v-if="isModelInWork(area, model)"
                      class="model-info__badge"
                    >
                      В работе
                    </span>
                  </div>
                </template>
                <div v-else class="model-info__empty">
                  Модели в смене отсутствуют
                </div>
              </div>
              <v-divider class="mb-2"></v-divider>
              <div class="operators-list">
                <div
                  v-if="!area.operators.length"
                  class="grey--text text-caption font-italic"
                >
                  Операторы не назначены
                </div>
                <div v-else class="d-flex flex-column gap-1">
                  <div
                    v-for="(op, opIdx) in area.operators"
                    :key="opIdx"
                    class="operator-item"
                  >
                    <v-avatar
                      size="28"
                      color="#718896"
                      class="mr-2 white--text initials-avatar"
                    >
                      <span class="initials-text">{{
                        getInitials(op.name)
                      }}</span>
                    </v-avatar>
                    <div
                      class="d-flex flex-column"
                      style="min-width: 0; line-height: 1.2"
                    >
                      <span
                        class="text-truncate font-weight-medium"
                        style="font-size: 12px; color: #2d2d2d"
                        >{{ op.name }}</span
                      >
                      <span
                        class="text-truncate grey--text"
                        style="font-size: 11px"
                        >{{ op.role }}</span
                      >
                    </div>
                  </div>
                </div>
              </div>
              <div
                v-if="area.shifts && area.shifts.length"
                class="mt-auto pt-4"
              >
                <div class="shift-action-row">
                  <v-btn
                    small
                    block
                    depressed
                    class="shift-details-trigger-btn"
                    @click="
                      openShiftDetailsPreview(
                        area.singleShift
                          ? area.singleShift.id
                          : area.shifts[0].id,
                        getShiftPreviewTitle(area),
                        area,
                      )
                    "
                  >
                    Посмотреть детали смены
                  </v-btn>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Завершённые наработки -->
        <div id="tour-operators-completed-section" class="section-title mt-6">
          Завершённые наработки
        </div>
        <div
          v-if="isOperatorsDialogLoading"
          class="d-flex flex-column align-center justify-center"
          style="min-height: 200px"
        >
          <v-progress-circular
            :value="operatorsDialogProgress"
            color="#718896"
            size="50"
            width="4"
          >
            <span
              class="text-caption font-weight-medium"
              style="font-size: 11px !important"
              >{{ operatorsDialogProgress }}%</span
            >
          </v-progress-circular>
          <div class="text-caption grey--text mt-2 font-italic">
            Загрузка истории...
          </div>
        </div>
        <div
          v-else-if="!completedAreasData.length"
          class="text-center my-4 grey--text text-caption"
        >
          Нет завершённых наработок
        </div>
        <div v-else class="operators-grid">
          <div
            v-for="area in completedAreasData"
            :key="'hist-' + area.id + '-' + area.shiftId"
            class="operator-area-card"
          >
            <div class="area-card-header area-card-header--closed">
              <div class="header-text-container">
                <div class="font-weight-bold text-uppercase area-title">
                  {{ area.area_title }}
                </div>
                <div class="area-subtitle">
                  {{ area.shiftLabel }}
                </div>
              </div>
            </div>
            <div class="area-card-body">
              <div
                class="model-info mb-2 text-caption grey--text text--darken-2"
              >
                <template v-if="getCardModels(area).length">
                  <div class="model-info__summary">
                    {{ getCardModels(area).length }}
                    {{ getModelsCountLabel(getCardModels(area).length) }}
                  </div>
                  <div
                    v-for="(model, modelIndex) in getCardModels(area)"
                    :key="getModelKey(model, modelIndex)"
                    class="model-info__row"
                    :class="{
                      'model-info__row--active': isModelInWork(area, model),
                    }"
                  >
                    <span class="model-info__index">
                      {{ String(modelIndex + 1).padStart(2, "0") }}
                    </span>
                    <span class="model-info__title">{{
                      getModelTitle(model)
                    }}</span>
                    <span
                      v-if="isModelInWork(area, model)"
                      class="model-info__badge"
                    >
                      В работе
                    </span>
                  </div>
                </template>
                <div v-else class="model-info__empty">Нет моделей</div>
              </div>
              <v-divider class="mb-2"></v-divider>
              <div class="operators-list">
                <div
                  v-if="!area.operators.length"
                  class="grey--text text-caption font-italic"
                >
                  Нет данных
                </div>
                <div v-else class="d-flex flex-column gap-1">
                  <div
                    v-for="(op, opIdx) in area.operators"
                    :key="opIdx"
                    class="operator-item"
                  >
                    <v-avatar
                      size="28"
                      color="#9E9E9E"
                      class="mr-2 white--text initials-avatar"
                    >
                      <span class="initials-text">{{
                        getInitials(op.name)
                      }}</span>
                    </v-avatar>
                    <div
                      class="d-flex flex-column"
                      style="min-width: 0; line-height: 1.2"
                    >
                      <span
                        class="text-truncate font-weight-medium"
                        style="font-size: 12px; color: #2d2d2d"
                        >{{ op.name }}</span
                      >
                      <span
                        class="text-truncate grey--text"
                        style="font-size: 11px"
                        >{{ op.role }}</span
                      >
                    </div>
                  </div>
                </div>
              </div>
              <div class="mt-auto pt-4">
                <v-btn
                  small
                  block
                  depressed
                  class="shift-link-btn"
                  @click="
                    openShiftDetailsPreview(
                      area.shiftId,
                      getShiftPreviewTitle(area),
                      area,
                    )
                  "
                >
                  Посмотреть детали смены
                </v-btn>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="group-dialog-footer group-dialog-footer--compact">
          <v-btn
            style="background-color: #8a8a8a"
            text
            class="white--text footer-btn footer-btn--cancel"
            @click="closeOperatorsDialog"
          >
            Закрыть
          </v-btn>
        </div>
      </template>
    </BaseDialog>

    <BaseDialog
      v-model="isGroupShiftDialogOpen"
      @closeDialog="closeGroupShiftDialog"
      class="text-caption"
    >
      <template #header>
        <span class="text-subtitle-1">Групповое открытие смен</span>
      </template>

      <div>
        <div class="group-shift-table">
          <div class="table-row table-header" :style="groupShiftGridStyle">
            <div class="table-cell cell-area">Участок</div>
            <div class="table-cell cell-operator">Оператор</div>
            <div class="table-cell cell-models">Модели</div>
            <div class="table-cell cell-time">Время смены</div>
          </div>

          <div
            class="table-row"
            :style="groupShiftGridStyle"
            v-for="row in groupShiftRows"
            :key="row.areaId"
          >
            <div class="table-cell cell-area font-weight-medium">
              <v-tooltip bottom>
                <template #activator="{ on, attrs }">
                  <span v-bind="attrs" v-on="on" class="group-shift-area-title">
                    {{ row.areaTitle }}
                  </span>
                </template>
                <span>{{ row.areaTitle }}</span>
              </v-tooltip>
            </div>
            <div class="table-cell cell-operator">
              <div class="group-shift-operators">
                <div
                  v-for="(operatorId, operatorIdx) in row.operatorIds"
                  :key="`${row.areaId}-operator-${operatorIdx}`"
                  class="group-shift-operator-row"
                >
                  <v-autocomplete
                    :value="row.operatorIds[operatorIdx]"
                    :items="getGroupShiftOperatorItems(row.areaId, operatorIdx)"
                    :item-text="(item) => item.full_name || ''"
                    item-value="id"
                    dense
                    outlined
                    hide-details
                    clearable
                    :loading="operatorOptionsLoading"
                    no-data-text="Нет данных"
                    placeholder="Выберите оператора"
                    class="group-shift-operator-input"
                    @input="
                      (value) => setRowOperator(row.areaId, operatorIdx, value)
                    "
                  >
                    <template #selection="{ item }">
                      {{ item?.full_name || "" }}
                    </template>
                    <template #item="{ item }">
                      <div class="operator-option">
                        <div class="font-weight-bold text-caption">
                          {{ item.full_name }}
                        </div>
                        <div
                          class="caption grey--text text--darken-1 text-caption"
                        >
                          {{ item.job }}
                        </div>
                      </div>
                    </template>
                  </v-autocomplete>
                  <v-btn
                    v-if="row.operatorIds.length > 1"
                    icon
                    small
                    class="group-shift-operator-remove"
                    aria-label="Удалить оператора"
                    @click="removeRowOperator(row.areaId, operatorIdx)"
                  >
                    <v-icon small>mdi-close</v-icon>
                  </v-btn>
                </div>
                <v-btn
                  text
                  small
                  class="group-shift-add-operator px-0"
                  :disabled="row.operatorIds.length >= maxOperatorsPerShiftRow"
                  @click="addRowOperator(row.areaId)"
                >
                  <v-icon small left>mdi-plus</v-icon>
                  Добавить оператора
                </v-btn>
              </div>
            </div>
            <div class="table-cell cell-models">
              <div class="group-shift-models">
                <div
                  v-for="(model, modelIdx) in row.models"
                  :key="`${row.areaId}-model-${modelIdx}`"
                  class="group-shift-model-row"
                >
                  <v-autocomplete
                    :key="groupShiftModelKey(row.areaId, modelIdx)"
                    :value="row.models[modelIdx]"
                    :items="getGroupShiftModelItems(row.areaId, modelIdx)"
                    item-text="materialoldid"
                    dense
                    outlined
                    hide-details
                    clearable
                    return-object
                    :no-filter="isLocation"
                    :loading="
                      isLocation &&
                      isGroupShiftModelSearchLoading(row.areaId, modelIdx)
                    "
                    :no-data-text="groupShiftModelNoDataText"
                    :placeholder="groupShiftModelPlaceholder"
                    :search-input="
                      getGroupShiftModelSearch(row.areaId, modelIdx)
                    "
                    class="group-shift-model-input"
                    @update:search-input="
                      (value) =>
                        onGroupShiftModelSearchInput(
                          row.areaId,
                          modelIdx,
                          value,
                        )
                    "
                    @focus="onGroupShiftModelFocus(row.areaId, modelIdx)"
                    @click:clear="
                      clearGroupShiftModelField(row.areaId, modelIdx)
                    "
                    @input="
                      (value) =>
                        onGroupShiftModelChange(row.areaId, modelIdx, value)
                    "
                  >
                    <template #selection="{ item }">
                      <span
                        class="group-shift-model-selection"
                        :title="formatGroupShiftModelLabel(item)"
                      >
                        {{ formatGroupShiftModelLabel(item) }}
                      </span>
                    </template>
                    <template #item="{ item }">
                      <div class="model-option">
                        <div class="font-weight-bold">
                          {{ item.materialoldid }}
                        </div>
                        <div class="caption grey--text text--darken-1">
                          {{ item.materialname }}
                        </div>
                        <div class="caption grey--text text--darken-2">
                          <span
                            :class="[
                              item.type_article === 'Серия'
                                ? 'series-type'
                                : 'other-type',
                            ]"
                          >
                            {{ item.type_article }}</span
                          >
                        </div>
                      </div>
                    </template>
                  </v-autocomplete>
                  <v-btn
                    v-if="row.models.length > 1"
                    icon
                    small
                    class="group-shift-model-remove"
                    aria-label="Удалить модель"
                    @click="removeRowModel(row.areaId, modelIdx)"
                  >
                    <v-icon small>mdi-close</v-icon>
                  </v-btn>
                </div>
                <v-btn
                  text
                  small
                  class="group-shift-add-model px-0"
                  :disabled="row.models.length >= maxModelsPerShiftRow"
                  @click="addRowModel(row.areaId)"
                >
                  <v-icon small left>mdi-plus</v-icon>
                  Добавить модель
                </v-btn>
              </div>
            </div>
            <div class="table-cell cell-time">
              <v-text-field
                v-model="row.shiftTime"
                dense
                outlined
                hide-details
                type="number"
                min="0"
                placeholder="Введите время смены, мин"
              />
            </div>
          </div>
        </div>

        <div class="group-shift-extra">
          <div class="extra-field">
            <div class="extra-field__label text-left">Мастер</div>
            <v-autocomplete
              v-model="selectedMasterId"
              :items="masterOptions"
              :item-text="(item) => item.full_name || ''"
              item-value="id"
              dense
              outlined
              hide-details
              :loading="masterOptionsLoading"
              no-data-text="Нет данных"
              placeholder="Выберите мастера"
            >
              <template #selection="{ item }">
                {{ item?.full_name || "" }}
              </template>
              <template #item="{ item }">
                <div class="operator-option">
                  <div class="font-weight-bold text-caption">
                    {{ item.full_name }}
                  </div>
                  <div class="caption grey--text text--darken-1 text-caption">
                    {{ item.job }}
                  </div>
                </div>
              </template>
            </v-autocomplete>
          </div>

          <div class="extra-field">
            <div class="extra-field__label text-left">Дата</div>

            <CustomCalendar v-model="selectedShiftDate" />
          </div>

          <div class="extra-field">
            <div class="extra-field__label text-left">Смена</div>
            <v-autocomplete
              v-model="selectedShiftNumber"
              :items="shiftOptions"
              item-text="label"
              item-value="value"
              dense
              outlined
              hide-details
              placeholder="Выберите смену"
            />
          </div>
        </div>
      </div>

      <template #footer>
        <div class="group-dialog-footer">
          <v-btn
            style="background-color: #8a8a8a"
            text
            class="white--text footer-btn footer-btn--cancel"
            @click="handleGroupShiftCancel"
          >
            Отменить
          </v-btn>
          <v-btn
            style="background-color: #718896"
            class="ml-2 white--text footer-btn"
            :disabled="isGroupShiftSubmitDisabled"
            @click="handleGroupShiftSubmit"
          >
            Создать
          </v-btn>
        </div>
      </template>
    </BaseDialog>

    <div
      v-if="isShiftDetailsDialogOpen"
      class="shift-details-panel"
      :style="{ zIndex: shiftDetailsPanelZIndex }"
    >
      <div class="shift-details-panel__surface">
        <div class="shift-details-panel__header">
          <div class="shift-details-card__title-wrap">
            <div class="shift-details-card__eyebrow">Детали смены</div>
            <div class="shift-details-card__title">
              {{ shiftDetailsDialogTitle }}
            </div>
            <div
              v-if="shiftDetailsDialogSubtitle"
              class="shift-details-card__subtitle"
            >
              {{ shiftDetailsDialogSubtitle }}
            </div>
            <div
              v-if="shiftDetailsDialogPersons.length"
              class="shift-details-card__meta"
            >
              <div
                v-for="person in shiftDetailsDialogPersons"
                :key="person.label"
                class="shift-details-card__meta-item"
              >
                <span class="shift-details-card__meta-label">
                  {{ person.label }}:
                </span>
                <span class="shift-details-card__meta-value">
                  {{ person.value }}
                </span>
              </div>
            </div>
          </div>
          <div class="shift-details-card__actions">
            <v-btn
              small
              text
              class="shift-details-card__open-btn"
              @click="openShiftDetailsPage"
            >
              Открыть смену
            </v-btn>
            <v-btn icon small @click="closeShiftDetailsDialog">
              <v-icon>mdi-close</v-icon>
            </v-btn>
          </div>
        </div>

        <div class="shift-details-card__body">
          <ShiftInterface
            v-if="isShiftDetailsDialogOpen && selectedShiftDetailsId"
            :key="`shift-details-${selectedShiftDetailsId}`"
            :shift-id="selectedShiftDetailsId"
            store-namespace="getModelToShiftPreview"
            :hide-header="true"
            @shiftClosed="handleShiftDetailsClosed"
          />
        </div>
      </div>
    </div>
    <AppSnackbar
      :showSnackbar.sync="snackbar"
      backgroundSnackbarMessage="error"
      :textSnackbarMessage="String(error_message || '')"
    />
  </div>
</template>

<script>
import { httpServer } from "@/api/httpClient";
import { BASE_LOCATION, DEMO_MODE, externalAppUrl } from "@/config/appEnv";
import { getTerms } from "@/constants/terminology";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { mapGetters } from "vuex";

import PageHeader from "@/components/general-ui/PageHeader.vue";

import BaseDialog from "@/components/base-components/BaseDialog.vue";
import CalendarLine from "@/components/CalendarLine.vue";
import CustomCalendar from "@/components/CustomCalendar.vue";
import EmptyState from "@/components/general-ui/EmptyState.vue";
import ShiftInterface from "@/views/Andon/ShiftInterface.vue";
import { getNextOverlayZIndex } from "@/utils/overlayZIndex";

import {
  accentBackground,
  accentBackgroundColor,
  buttonCanselBackground,
} from "@/constans/colors.js";

export default {
  data() {
    return {
      save_area_id: null,
      save_material_name: "",
      accentBackground,
      buttonCanselBackground,
      accentBackgroundColor,
      layouts: [],
      interfaceNumber: 3,
      snackbar: false,
      error_message: "",

      showHiddenButton: false,
      interface_properties: {
        interface_number: 0,
        role: "",
      },

      isOperatorsDialogOpen: false,
      operatorsDialogLoaded: false,
      operatorsDialogData: null,
      operatorsDialogRefreshing: false,
      operatorsDialogProgress: 0,
      operatorsDialogProgressTimer: null,
      operatorsAbortController: null,
      isOperatorsHelpMenuOpen: false,
      operatorsDialogFilters: {
        date: null,
        areaId: null,
        operatorId: null,
      },
      isShiftDetailsDialogOpen: false,
      selectedShiftDetailsId: null,
      selectedShiftDetailsTitle: "",
      shiftDetailsPanelZIndex: null,

      isGroupShiftDialogOpen: false,
      groupShiftRows: [],
      groupShiftDefaultModelSlots: 3,
      groupShiftDefaultOperatorSlots: 1,
      maxModelsPerShiftRow: 20,
      maxOperatorsPerShiftRow: 10,
      groupShiftModelOptionsByKey: {},
      groupShiftModelCatalog: [],
      groupShiftModelCatalogLoading: false,
      groupShiftModelEmptyItems: [],
      modelOptionsLoading: false,
      groupShiftModelSearch: {},
      groupShiftModelSearchTimer: null,
      groupShiftModelSearchActiveKey: null,
      groupShiftModelSelectingKey: null,
      groupShiftModelClearingKey: null,
      operatorOptions: [],
      operatorOptionsLoading: false,
      masterOptions: [],
      masterOptionsLoading: false,
      selectedMasterId: null,
      selectedShiftDate: null,
      selectedShiftNumber: null,
      customCalendarDate: null,
      groupRevisionNpOkSum: 0,
      terms: getTerms(),
      shiftOptions: [
        { label: "1 смена", value: 1 },
        { label: "2 смена", value: 2 },
        { label: "3 смена", value: 3 },
      ],
    };
  },
  mounted() {
    this.save_area_id = this.$route.params.id;
    document.addEventListener("click", this.handleOperatorsHelpOutsideClick);
    this.applyGroupRevisionNpButtonLabel();

    httpServer
      .post(
        "/andon/getControlPoinsList",
        {
          id: this.$route.params.id,
          status: "active",
        },
        {
          headers: {
            Authorization: "Bearer " + localStorage.jwt,
          },
        },
      )
      .then(async (res) => {
        this.layouts = res.data;
        if (!DEMO_MODE) await this.refreshGroupRevisionNpSummary();
      })
      .catch((error) => {
        console.log(error);
      });
  },
  computed: {
    isDemoMode() {
      return DEMO_MODE;
    },
    ...mapGetters("operatorsDialogView", [
      "getOperatorsDialogToday",
      "getOperatorsDialogActiveNonToday",
      "getOperatorsDialogCompleted",
      "getOperatorsDialogOperatorOptions",
      "getOperatorsDialogOperatorOptionsLoading",
      "getOperatorsDialogMeta",
      "getOperatorsDialogLoading",
      "getOperatorsDialogError",
    ]),
    /**
     * @computed getLocation
     * @description получение env переменной для определения локации
     */
    isLocation() {
      const location = BASE_LOCATION;
      return location === "Bor";
    },
    groupShiftRowsStatus() {
      let hasValidRow = false;
      let hasInvalidRow = false;
      this.groupShiftRows.forEach((row) => {
        const hasOperatorSelected = (row.operatorIds || []).some((operatorId) =>
          Boolean(operatorId),
        );
        const operatorTouched = (row.operatorIds || []).some((operatorId) =>
          Boolean(operatorId),
        );
        const shiftTimeFilled =
          row.shiftTime !== "" &&
          row.shiftTime !== null &&
          row.shiftTime !== undefined;
        const hasModelSelected = (row.models || []).some((model) =>
          Boolean(model),
        );
        const hasAnyFieldFilled =
          operatorTouched || shiftTimeFilled || hasModelSelected;
        const isComplete =
          hasOperatorSelected && shiftTimeFilled && hasModelSelected;

        if (isComplete) {
          hasValidRow = true;
        }

        if (hasAnyFieldFilled && !isComplete) {
          hasInvalidRow = true;
        }
      });

      return {
        hasValidRow,
        hasInvalidRow,
      };
    },
    isGroupShiftSubmitDisabled() {
      const { hasValidRow, hasInvalidRow } = this.groupShiftRowsStatus;

      return (
        hasInvalidRow ||
        !hasValidRow ||
        !this.selectedMasterId ||
        !this.selectedShiftDate ||
        !this.selectedShiftNumber
      );
    },
    groupShiftGridStyle() {
      return {
        gridTemplateColumns:
          "minmax(0, 1.1fr) minmax(0, 1.3fr) minmax(0, 2fr) minmax(0, 1.2fr)",
      };
    },
    groupShiftMinArticleLength() {
      return this.isLocation ? 7 : 1;
    },
    groupShiftModelPlaceholder() {
      return this.isLocation
        ? `Введите артикул (от ${this.groupShiftMinArticleLength} символов)`
        : "Выберите или найдите парт-номер";
    },
    groupShiftModelNoDataText() {
      if (!this.isLocation) {
        if (this.groupShiftModelCatalogLoading) {
          return "Загрузка справочника...";
        }
        return this.groupShiftModelCatalog.length
          ? "Нет совпадений"
          : "Справочник моделей пуст";
      }
      return `Введите не менее ${this.groupShiftMinArticleLength} символов артикула`;
    },
    operatorsDialogAreaFilterOptions() {
      const options = [];

      (Array.isArray(this.layouts) ? this.layouts : []).forEach((layout) => {
        const areas = Array.isArray(layout?.areas?.[0]) ? layout.areas[0] : [];
        areas.forEach((area) => {
          if (area?.id && area?.area_title) {
            options.push({
              id: area.id,
              area_title: area.area_title,
            });
          }
        });
      });

      return options;
    },
    operatorsDialogMenuProps() {
      return {
        attach: ".operators-dialog-content",
        contentClass: "operators-dialog-select-menu",
        maxHeight: 260,
        offsetY: true,
      };
    },
    hasOperatorsDialogFilters() {
      return Boolean(
        this.operatorsDialogFilters.date ||
          this.operatorsDialogFilters.areaId ||
          this.operatorsDialogFilters.operatorId,
      );
    },
    isOperatorsDialogFiltersDisabled() {
      return (
        this.isOperatorsDialogLoading ||
        !this.operatorsDialogLoaded ||
        this.getOperatorsDialogOperatorOptionsLoading
      );
    },
    operatorsDialogFilterLoadingColor() {
      return this.isOperatorsDialogFiltersDisabled ? "#7C919E" : false;
    },
    firstAreaIdForRevision() {
      const firstLayout = Array.isArray(this.layouts) ? this.layouts[0] : null;
      const firstAreasGroup = Array.isArray(firstLayout?.areas)
        ? firstLayout.areas[0]
        : null;
      const firstArea = Array.isArray(firstAreasGroup)
        ? firstAreasGroup[0]
        : null;
      return firstArea?.id || null;
    },
    firstLayoutIdForRevisionSum() {
      const firstLayout = Array.isArray(this.layouts) ? this.layouts[0] : null;
      return firstLayout?.id || null;
    },
    groupRevisionNpButtonLabel() {
      return `Групповое пересмотр ${this.terms.gen} (${this.groupRevisionNpOkSum})`;
    },
    todayAreasData() {
      if (
        Array.isArray(this.getOperatorsDialogToday) &&
        this.getOperatorsDialogToday.length
      ) {
        return this.getOperatorsDialogToday;
      }

      return Array.isArray(this.operatorsDialogData?.today)
        ? this.operatorsDialogData.today
        : [];
    },
    activeNonTodayAreasData() {
      if (
        Array.isArray(this.getOperatorsDialogActiveNonToday) &&
        this.getOperatorsDialogActiveNonToday.length
      ) {
        return this.getOperatorsDialogActiveNonToday;
      }

      return Array.isArray(this.operatorsDialogData?.activeNonToday)
        ? this.operatorsDialogData.activeNonToday
        : [];
    },
    completedAreasData() {
      if (
        Array.isArray(this.getOperatorsDialogCompleted) &&
        this.getOperatorsDialogCompleted.length
      ) {
        return this.getOperatorsDialogCompleted;
      }

      return Array.isArray(this.operatorsDialogData?.completed)
        ? this.operatorsDialogData.completed
        : [];
    },
    previewShiftLabelObject() {
      return (
        this.$store.getters["getModelToShiftPreview/getModelInfoLabelObject"] ||
        {}
      );
    },
    shiftDetailsDialogTitle() {
      if (
        this.previewShiftLabelObject.area_title &&
        this.previewShiftLabelObject.shift !== undefined &&
        this.previewShiftLabelObject.shift !== null &&
        this.previewShiftLabelObject.shift !== ""
      ) {
        return `${this.previewShiftLabelObject.area_title} - смена ${this.previewShiftLabelObject.shift}`;
      }

      if (this.selectedShiftDetailsTitle) {
        return this.selectedShiftDetailsTitle;
      }

      if (this.selectedShiftDetailsId) {
        return `Смена ID ${this.selectedShiftDetailsId}`;
      }

      return "Просмотр смены";
    },
    shiftDetailsDialogSubtitle() {
      if (
        this.previewShiftLabelObject.date &&
        this.previewShiftLabelObject.shift
      ) {
        return `${new Date(
          this.previewShiftLabelObject.date,
        ).toLocaleDateString()} - Смена ${this.previewShiftLabelObject.shift}`;
      }

      return this.selectedShiftDetailsMeta.shiftLabel || "";
    },
    shiftDetailsDialogPersons() {
      const items = [];
      const master =
        this.previewShiftLabelObject.master ||
        this.selectedShiftDetailsMeta.master;
      const operator =
        this.previewShiftLabelObject.operator ||
        this.previewShiftLabelObject.id_operator_jss ||
        this.selectedShiftDetailsMeta.operator;

      if (master) {
        items.push({
          label: "Мастер",
          value: master,
        });
      }

      if (operator) {
        items.push({
          label: "Оператор",
          value: operator,
        });
      }

      return items;
    },
    hasOperatorsDialogResponse() {
      return (
        Boolean(
          this.getOperatorsDialogMeta || this.operatorsDialogData?.meta,
        ) ||
        this.todayAreasData.length > 0 ||
        this.activeNonTodayAreasData.length > 0 ||
        this.completedAreasData.length > 0
      );
    },
    isOperatorsDialogLoading() {
      return (
        this.operatorsDialogRefreshing ||
        (this.getOperatorsDialogLoading &&
          !this.operatorsDialogLoaded &&
          !this.hasOperatorsDialogResponse)
      );
    },
  },
  watch: {
    layouts: {
      handler(newLayouts) {
        this.syncGroupShiftRows(newLayouts);
      },
      immediate: true,
    },
    operatorsDialogFilters: {
      handler() {
        this.handleOperatorsDialogFilterChange();
      },
      deep: true,
    },
    isShiftDetailsDialogOpen(value) {
      if (value) {
        // Панель может открываться как напрямую, так и из уже открытого
        // диалога «Расстановка операторов» (BaseDialog) - динамический
        // z-index гарантирует, что она окажется поверх того, что уже
        // открыто, вне зависимости от порядка.
        this.shiftDetailsPanelZIndex = getNextOverlayZIndex();
      } else {
        this.selectedShiftDetailsId = null;
        this.selectedShiftDetailsTitle = "";
      }
    },
  },
  beforeDestroy() {
    document.removeEventListener("click", this.handleOperatorsHelpOutsideClick);
    this.stopOperatorsDialogProgress();
    if (this.groupShiftModelSearchTimer) {
      clearTimeout(this.groupShiftModelSearchTimer);
      this.groupShiftModelSearchTimer = null;
    }
    if (this.operatorsAbortController) {
      this.operatorsAbortController.abort();
      this.operatorsAbortController = null;
    }
  },
  methods: {
    applyGroupRevisionNpButtonLabel() {
      const button = this.$refs.groupRevisionNpButton;
      if (!button) return;
      button.textContent = this.groupRevisionNpButtonLabel;
    },
    async refreshGroupRevisionNpSummary() {
      const layoutId = this.firstLayoutIdForRevisionSum;
      if (!layoutId) {
        this.groupRevisionNpOkSum = 0;
        this.$nextTick(() => {
          this.applyGroupRevisionNpButtonLabel();
        });
        return;
      }

      try {
        this.groupRevisionNpOkSum = await this.$store.dispatch(
          "revisionNp/fetchOkSum",
          { layoutId, areaId: "" },
        );
      } catch (error) {
        console.error(
          `Не удалось получить сумму годного для группового пересмотра ${this.terms.gen}:`,
          error,
        );
        this.groupRevisionNpOkSum = 0;
      } finally {
        this.$nextTick(() => {
          this.applyGroupRevisionNpButtonLabel();
        });
      }
    },
    startOperatorsDialogProgress() {
      this.stopOperatorsDialogProgress();
      this.operatorsDialogRefreshing = true;
      this.operatorsDialogProgress = 5;
      this.operatorsDialogProgressTimer = window.setInterval(() => {
        if (this.operatorsDialogProgress < 90) {
          this.operatorsDialogProgress = Math.min(
            90,
            this.operatorsDialogProgress + 5,
          );
        }
      }, 250);
    },
    stopOperatorsDialogProgress() {
      if (this.operatorsDialogProgressTimer) {
        window.clearInterval(this.operatorsDialogProgressTimer);
        this.operatorsDialogProgressTimer = null;
      }
    },
    normalizeAreaValue(value) {
      return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
    },
    isContainerRepairRedirect(layout, area) {
      const layoutTitle = this.normalizeAreaValue(layout?.title);
      const areaTitle = this.normalizeAreaValue(area?.area_title);

      return layoutTitle === "br-l4" && areaTitle === "печь №4";
    },
    handleAreaClick(layout, area) {
      if (this.isContainerRepairRedirect(layout, area)) {
        window.open(externalAppUrl("container-repair"), "_blank", "noopener");
        return;
      }

      this.$router.push({
        // Новый объединённый экран (см. UNIFIED_WORKPLACE_MIGRATION_PLAN.md) используется везде,
        // КРОМЕ локации Bor - там по явной просьбе пользователя остаётся старый интерфейс
        // (OperatorWorkPlace), его роут/компонент не тронут и продолжает работать как раньше.
        name: this.isLocation ? "OperatorWorkPlace" : "ProductionPanel",
        params: {
          id: area.id,
          areaTitle: area.area_title,
          saveAreaId: this.save_area_id,
        },
      });
    },
    goToGroupRevisionNp() {
      const targetAreaId = this.firstAreaIdForRevision;
      if (!targetAreaId) {
        this.$toast?.error?.("Не найден id первого участка");
        return;
      }
      this.$router.push(
        "/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/" +
          targetAreaId,
      );
    },
    navigateToOperatorWorkPlace(area) {
      this.$store.dispatch("updateAreaId", area.id);
      this.$router.push(`/operatorWorkPlace/${area.id}`);
    },
    async openOperatorsDialog() {
      this.isOperatorsDialogOpen = true;
      this.loadOperatorsDialogOperatorOptions();
      await this.refreshOperatorsData();
    },
    async loadOperatorsDialogOperatorOptions() {
      try {
        await this.$store.dispatch(
          "operatorsDialogView/fetchOperatorsDialogOperatorOptions",
        );
      } catch (error) {
        console.error("Не удалось загрузить операторов для фильтра:", error);
      }
    },
    handleOperatorsDialogFilterChange() {
      if (!this.isOperatorsDialogOpen) return;
      this.refreshOperatorsData();
    },
    resetOperatorsDialogFilters() {
      this.operatorsDialogFilters = {
        date: null,
        areaId: null,
        operatorId: null,
      };
    },
    handleOperatorsDialogContentScroll() {
      this.$refs.operatorsDateFilter?.closeCalendar?.();
      this.$refs.operatorsAreaFilter?.blur?.();
      this.$refs.operatorsEmployeeFilter?.blur?.();
    },
    normalizeOperatorsDialogFilterIds(value) {
      if (value === null || value === undefined || value === "") {
        return [];
      }

      const values = Array.isArray(value) ? value : [value];
      return values
        .filter((item) => item !== null && item !== undefined && item !== "")
        .map((item) => String(item));
    },
    buildOperatorsDialogFilters() {
      return {
        date: this.operatorsDialogFilters.date || null,
        area_ids: this.normalizeOperatorsDialogFilterIds(
          this.operatorsDialogFilters.areaId,
        ),
        operator_ids: this.normalizeOperatorsDialogFilterIds(
          this.operatorsDialogFilters.operatorId,
        ),
      };
    },
    async refreshOperatorsData() {
      if (this.operatorsAbortController) {
        this.operatorsAbortController.abort();
      }

      this.operatorsDialogLoaded = false;
      this.operatorsDialogData = null;
      this.startOperatorsDialogProgress();

      const controller = new AbortController();
      this.operatorsAbortController = controller;
      const signal = controller.signal;
      try {
        const layoutId =
          (Array.isArray(this.layouts) && this.layouts.length
            ? this.layouts[0]?.id
            : null) || this.$route.params.id;

        if (!layoutId) {
          throw new Error(
            "Не найден layout_id для окна расстановки операторов",
          );
        }

        const data = await this.$store.dispatch(
          "operatorsDialogView/fetchOperatorsDialogView",
          {
            layoutId,
            filters: this.buildOperatorsDialogFilters(),
            signal,
          },
        );

        if (!signal.aborted) {
          this.operatorsDialogData = data;
          this.operatorsDialogProgress = 100;
          this.operatorsDialogLoaded = true;
        }
      } catch (error) {
        if (
          error?.name === "AbortError" ||
          error?.code === "ERR_CANCELED" ||
          error?.message === "canceled"
        ) {
          return;
        }
        console.error("Ошибка обновления данных расстановки:", error);
      } finally {
        if (this.operatorsAbortController === controller) {
          this.stopOperatorsDialogProgress();
          this.operatorsDialogRefreshing = false;
          this.operatorsAbortController = null;
        }
      }
    },
    closeOperatorsDialog() {
      this.isOperatorsDialogOpen = false;
      if (this.operatorsAbortController) {
        this.operatorsAbortController.abort();
        this.operatorsAbortController = null;
      }
      this.operatorsDialogLoaded = false;
      this.operatorsDialogData = null;
      this.operatorsDialogRefreshing = false;
      this.operatorsDialogProgress = 0;
      this.resetOperatorsDialogFilters();
      this.stopOperatorsDialogProgress();
      this.$store.dispatch("operatorsDialogView/resetOperatorsDialogView");
      this.isOperatorsHelpMenuOpen = false;
    },
    toggleOperatorsHelpMenu() {
      this.isOperatorsHelpMenuOpen = !this.isOperatorsHelpMenuOpen;
    },
    handleOperatorsHelpOutsideClick(event) {
      if (!this.isOperatorsHelpMenuOpen) return;

      const helpWrapper = this.$el.querySelector(".operators-help-wrapper");
      if (helpWrapper && helpWrapper.contains(event.target)) return;

      this.isOperatorsHelpMenuOpen = false;
    },
    openOperatorsInstruction() {
      this.isOperatorsHelpMenuOpen = false;
      window.open(
        "/instruction/placing-operators-instruction.pdf",
        "_blank",
        "noopener",
      );
    },
    startOperatorsDialogTour() {
      this.isOperatorsHelpMenuOpen = false;
      this.$nextTick(() => {
        window.setTimeout(() => {
          const steps = [
            {
              element: "#tour-operators-refresh",
              popover: {
                title: "Обновление данных",
                description:
                  "Нажмите эту кнопку, чтобы заново загрузить актуальные смены, модели и назначенных сотрудников.",
                side: "left",
                align: "start",
              },
            },
            {
              element: "#tour-operators-filters",
              popover: {
                title: "Фильтры",
                description:
                  "Здесь можно отобрать карточки по дате, участку и сотруднику. Фильтры становятся доступны после загрузки данных.",
                side: "bottom",
                align: "start",
              },
            },
            {
              element: "#tour-operators-today-section",
              popover: {
                title: "Смены за сегодня",
                description:
                  "В этом блоке отображаются смены, относящиеся к текущей дате.",
                side: "bottom",
                align: "start",
              },
            },
            {
              element: "#tour-operators-active-section",
              popover: {
                title: "Активные наработки",
                description:
                  "Здесь собраны открытые или актуальные смены, по которым есть рабочая информация.",
                side: "bottom",
                align: "start",
              },
            },
            {
              element: ".operators-grid .operator-area-card",
              popover: {
                title: "Карточка участка",
                description:
                  "Карточка показывает участок, смену, список моделей и назначенных сотрудников.",
                side: "top",
                align: "center",
              },
            },
            {
              element: ".operators-grid .operator-area-card .model-info",
              popover: {
                title: "Модели смены",
                description:
                  "В этом блоке отображаются модели смены. Модель в работе выделяется зеленым цветом и отметкой.",
                side: "top",
                align: "center",
              },
            },
            {
              element: ".operators-grid .operator-area-card .operators-list",
              popover: {
                title: "Мастер и оператор",
                description:
                  "Здесь отображаются назначенные сотрудники и их роли.",
                side: "top",
                align: "center",
              },
            },
            {
              element: ".operators-grid .operator-area-card .shift-link-btn",
              popover: {
                title: "Переход в смену",
                description:
                  "Кнопка открывает выбранную смену в новой вкладке.",
                side: "top",
                align: "center",
              },
            },
          ].filter((step) => document.querySelector(step.element));

          if (!steps.length) {
            this.$toast?.info?.("Нет доступных элементов для запуска тура");
            return;
          }

          const driverObj = driver({
            showProgress: true,
            nextBtnText: "Далее",
            prevBtnText: "Назад",
            doneBtnText: "Готово",
            steps,
          });

          driverObj.drive();
        }, 150);
      });
    },
    getInitials(name) {
      const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      return parts.length ? parts[0].substring(0, 1).toUpperCase() : "";
    },
    getCardModels(area) {
      if (Array.isArray(area?.models)) {
        return area.models.filter((model) => this.getModelTitle(model));
      }

      if (area?.current_model) {
        return String(area.current_model)
          .split("\n")
          .map((line) => line.replace(/^\d+\s+/, "").trim())
          .filter(Boolean)
          .map((title, index) => ({ id: `fallback-${index}`, title }));
      }

      return [];
    },
    getModelKey(model, index) {
      return model?.id || `${this.getModelTitle(model)}-${index}`;
    },
    getModelTitle(model) {
      if (typeof model === "string") {
        return model;
      }

      return model?.title || model?.model || "";
    },
    isModelInWork(area, model) {
      const modelId = this.normalizeModelId(model?.id);
      if (!modelId || !Array.isArray(area?.currentWorksModel)) {
        return false;
      }

      return area.currentWorksModel.some((workModel) => {
        const workModelIds = [
          workModel?.model_work_id,
          workModel?.data_model?.id,
          workModel?.id_model_work,
          workModel?.id,
        ]
          .map((value) => this.normalizeModelId(value))
          .filter(Boolean);

        return workModelIds.includes(modelId);
      });
    },
    normalizeModelId(value) {
      if (value === null || value === undefined || value === "") {
        return null;
      }

      return String(value);
    },
    getModelsCountLabel(count) {
      const mod10 = count % 10;
      const mod100 = count % 100;

      if (mod10 === 1 && mod100 !== 11) return "модель в смене";
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
        return "модели в смене";
      }
      return "моделей в смене";
    },
    getShiftPreviewTitle(area) {
      const areaTitle = area?.area_title || "Участок";
      const shiftLabel =
        area?.singleShift?.shift || area?.shifts?.[0]?.shift || "";

      return shiftLabel ? `${areaTitle} - смена ${shiftLabel}` : areaTitle;
    },
    getShiftPreviewMeta(area) {
      const operators = Array.isArray(area?.operators) ? area.operators : [];
      const master = operators.find((worker) =>
        String(worker?.role || "")
          .trim()
          .toLowerCase()
          .includes("мастер"),
      );
      const operator = operators.find(
        (worker) => worker && worker !== master && worker?.name,
      );
      const directMaster = area?.master || area?.title_master || "";
      const directOperator = area?.operator || area?.id_operator_jss || "";

      return {
        shiftLabel: area?.shiftLabel || "",
        master: master?.name || directMaster,
        operator: operator?.name || directOperator,
      };
    },
    openShiftDetailsPreview(shiftId, title = "", area = null) {
      if (!shiftId) return;

      const meta = this.getShiftPreviewMeta(area);
      this.selectedShiftDetailsId = shiftId;
      this.selectedShiftDetailsTitle = title || `Смена ${shiftId}`;
      this.selectedShiftDetailsMeta = meta;
      this.isShiftDetailsDialogOpen = true;
    },
    openShiftDetailsPage() {
      if (!this.selectedShiftDetailsId) return;

      const route = this.$router.resolve(
        `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/${this.selectedShiftDetailsId}`,
      );

      window.open(route.href, "_blank", "noopener");
    },
    closeShiftDetailsDialog() {
      this.isShiftDetailsDialogOpen = false;
      this.selectedShiftDetailsId = null;
      this.selectedShiftDetailsTitle = "";
      this.selectedShiftDetailsMeta = {
        shiftLabel: "",
        master: "",
        operator: "",
      };
      this.$store.dispatch("getModelToShiftPreview/resetPreviewShiftState");
    },
    handleShiftDetailsClosed() {
      this.closeShiftDetailsDialog();
      this.refreshOperatorsData();
    },
    openGroupShiftDialog() {
      this.groupShiftModelOptionsByKey = {};
      this.groupShiftModelCatalog = [];
      this.groupShiftModelSearch = {};
      this.groupShiftModelSearchActiveKey = null;
      this.resetGroupShiftForm();
      this.loadOperatorOptions();
      this.loadMasterOptions();
      this.isGroupShiftDialogOpen = true;
      if (!this.isLocation) {
        this.loadGroupShiftModelCatalog();
      }
    },
    closeGroupShiftDialog() {
      this.isGroupShiftDialogOpen = false;
    },
    handleGroupShiftCancel() {
      this.resetGroupShiftForm();
      this.closeGroupShiftDialog();
    },
    async handleGroupShiftSubmit() {
      const { hasValidRow, hasInvalidRow } = this.groupShiftRowsStatus;

      if (hasInvalidRow) {
        this.$toast.error("Заполните полностью каждую выбранную строку");
        return;
      }

      if (!hasValidRow) {
        this.$toast.error("Заполните хотя бы одну строку для открытия смены");
        return;
      }

      if (this.isGroupShiftSubmitDisabled) {
        this.$toast.error("Заполните мастера, дату и номер смены");
        return;
      }
      const payload = {
        masterId: this.selectedMasterId,
        shiftDate: this.selectedShiftDate,
        shiftNumber: this.selectedShiftNumber,
        rows: this.groupShiftRows
          .filter((row) => {
            const hasOperatorSelected = (row.operatorIds || []).some(
              (operatorId) => Boolean(operatorId),
            );
            const shiftTimeFilled =
              row.shiftTime !== "" &&
              row.shiftTime !== null &&
              row.shiftTime !== undefined;
            const hasModelSelected = (row.models || []).some((model) =>
              Boolean(model),
            );
            return hasOperatorSelected && shiftTimeFilled && hasModelSelected;
          })
          .map((row) => ({
            areaId: row.areaId,
            operatorIds: (row.operatorIds || []).filter((operatorId) =>
              Boolean(operatorId),
            ),
            models: (row.models || []).filter((model) => Boolean(model)),
            shiftTime: row.shiftTime,
          })),
      };

      console.log(payload);

      try {
        await this.simulateGroupShiftRequest(payload);
        this.$toast.success("Групповое открытие смены создано");
        this.closeGroupShiftDialog();
      } catch (error) {
        console.error("Ошибка отправки группового открытия смены", error);
        this.$toast.error(
          error?.message || "Не удалось создать групповое открытие смены",
        );
      }
    },
    createEmptyGroupShiftModels(count = this.groupShiftDefaultModelSlots) {
      return Array.from({ length: count }, () => null);
    },
    createEmptyGroupShiftOperators(
      count = this.groupShiftDefaultOperatorSlots,
    ) {
      return Array.from({ length: count }, () => null);
    },
    normalizeGroupShiftOperators(row) {
      if (Array.isArray(row?.operatorIds) && row.operatorIds.length) {
        return [...row.operatorIds];
      }
      if (row?.operatorId) {
        return [row.operatorId];
      }
      return this.createEmptyGroupShiftOperators();
    },
    normalizeGroupShiftModels(row) {
      if (Array.isArray(row?.models) && row.models.length) {
        return [...row.models];
      }
      const legacySelections = row?.modelSelections || {};
      const legacyKeys = Object.keys(legacySelections)
        .filter((key) => /^model\d+$/i.test(key))
        .sort((a, b) => {
          const na = parseInt(String(a).replace(/\D/g, ""), 10) || 0;
          const nb = parseInt(String(b).replace(/\D/g, ""), 10) || 0;
          return na - nb;
        });
      if (legacyKeys.length) {
        return legacyKeys.map((key) => legacySelections[key]);
      }
      return this.createEmptyGroupShiftModels();
    },
    groupShiftModelKey(areaId, modelIdx) {
      return `${areaId}-${modelIdx}`;
    },
    getGroupShiftModelSearch(areaId, modelIdx) {
      const key = this.groupShiftModelKey(areaId, modelIdx);
      return Object.prototype.hasOwnProperty.call(
        this.groupShiftModelSearch,
        key,
      )
        ? this.groupShiftModelSearch[key]
        : null;
    },
    getGroupShiftModelItems(areaId, modelIdx) {
      if (!this.isLocation) {
        const catalog = Array.isArray(this.groupShiftModelCatalog)
          ? this.groupShiftModelCatalog
          : [];
        const targetRow = this.groupShiftRows.find(
          (row) => row.areaId === areaId,
        );
        const selected = targetRow?.models?.[modelIdx];
        if (
          selected &&
          !catalog.some((item) => item.materialoldid === selected.materialoldid)
        ) {
          return [selected, ...catalog];
        }
        return catalog;
      }

      const key = this.groupShiftModelKey(areaId, modelIdx);
      const items = this.groupShiftModelOptionsByKey[key];
      return items && items.length ? items : this.groupShiftModelEmptyItems;
    },
    async loadGroupShiftModelCatalog() {
      if (this.groupShiftModelCatalogLoading) return;
      this.groupShiftModelCatalogLoading = true;
      try {
        const options = await this.$store.dispatch(
          "getModelByArticle/fetchModelByArticle",
          "",
        );
        this.groupShiftModelCatalog = Array.isArray(options) ? options : [];
      } catch (error) {
        console.error("Не удалось загрузить справочник моделей:", error);
        this.groupShiftModelCatalog = [];
      } finally {
        this.groupShiftModelCatalogLoading = false;
      }
    },
    clearGroupShiftModelField(areaId, modelIdx) {
      const key = this.groupShiftModelKey(areaId, modelIdx);
      this.groupShiftModelClearingKey = key;
      this.updateRowModel(areaId, modelIdx, null);
      if (this.isLocation) {
        this.setGroupShiftModelItems(areaId, modelIdx, []);
      }
      this.setGroupShiftModelSearch(areaId, modelIdx, null);
      this.$nextTick(() => {
        if (this.groupShiftModelClearingKey === key) {
          this.groupShiftModelClearingKey = null;
        }
      });
    },
    setGroupShiftModelItems(areaId, modelIdx, items) {
      const key = this.groupShiftModelKey(areaId, modelIdx);
      this.$set(
        this.groupShiftModelOptionsByKey,
        key,
        Array.isArray(items) ? items : [],
      );
    },
    clearGroupShiftModelItemsForArea(areaId) {
      Object.keys(this.groupShiftModelOptionsByKey).forEach((key) => {
        if (key.startsWith(`${areaId}-`)) {
          this.$delete(this.groupShiftModelOptionsByKey, key);
        }
      });
    },
    reindexGroupShiftModelFieldState(areaId, removedIdx) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow) return;

      const savedSearch = [];
      const savedItems = [];
      const prefix = `${areaId}-`;

      Object.keys(this.groupShiftModelSearch).forEach((key) => {
        if (!key.startsWith(prefix)) return;
        const idx = Number(key.slice(prefix.length));
        if (!Number.isNaN(idx))
          savedSearch[idx] = this.groupShiftModelSearch[key];
        this.$delete(this.groupShiftModelSearch, key);
      });
      Object.keys(this.groupShiftModelOptionsByKey).forEach((key) => {
        if (!key.startsWith(prefix)) return;
        const idx = Number(key.slice(prefix.length));
        if (!Number.isNaN(idx))
          savedItems[idx] = this.groupShiftModelOptionsByKey[key];
        this.$delete(this.groupShiftModelOptionsByKey, key);
      });

      targetRow.models.forEach((model, newIdx) => {
        const oldIdx = newIdx < removedIdx ? newIdx : newIdx + 1;
        if (savedSearch[oldIdx] !== undefined) {
          this.setGroupShiftModelSearch(areaId, newIdx, savedSearch[oldIdx]);
        }
        if (savedItems[oldIdx] !== undefined) {
          this.$set(
            this.groupShiftModelOptionsByKey,
            this.groupShiftModelKey(areaId, newIdx),
            savedItems[oldIdx],
          );
        } else if (model && this.isLocation) {
          this.setGroupShiftModelItems(areaId, newIdx, [model]);
        }
      });
    },
    setGroupShiftModelSearch(areaId, modelIdx, value) {
      const key = this.groupShiftModelKey(areaId, modelIdx);
      this.$set(this.groupShiftModelSearch, key, value);
    },
    clearGroupShiftModelSearchForArea(areaId) {
      Object.keys(this.groupShiftModelSearch).forEach((key) => {
        if (key.startsWith(`${areaId}-`)) {
          this.$delete(this.groupShiftModelSearch, key);
        }
      });
    },
    formatGroupShiftModelLabel(item) {
      if (!item) return "";
      const article = item.materialoldid || "";
      const name = (item.materialname || "").trim();
      if (article && name) return `${article} - ${name}`;
      return article || name;
    },
    resolveGroupShiftModelSelection(areaId, modelIdx, value) {
      if (value == null || value === "") return null;
      if (typeof value === "object") return value;
      const items = this.getGroupShiftModelItems(areaId, modelIdx);
      return items.find((item) => item.materialoldid === value) || null;
    },
    isGroupShiftModelSearchLoading(areaId, modelIdx) {
      return (
        this.modelOptionsLoading &&
        this.groupShiftModelSearchActiveKey ===
          this.groupShiftModelKey(areaId, modelIdx)
      );
    },
    updateRowModel(areaId, modelIdx, value) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow || !Array.isArray(targetRow.models)) return;
      this.$set(targetRow.models, modelIdx, value);
    },
    onGroupShiftModelFocus(areaId, modelIdx) {
      this.groupShiftModelSearchActiveKey = this.groupShiftModelKey(
        areaId,
        modelIdx,
      );
      if (!this.isLocation) {
        return;
      }

      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      const selected = targetRow?.models?.[modelIdx];
      const search = this.getGroupShiftModelSearch(areaId, modelIdx);
      const query = (search || "").trim();
      if (!selected && query.length < this.groupShiftMinArticleLength) {
        this.setGroupShiftModelItems(areaId, modelIdx, []);
      }
    },
    onGroupShiftModelChange(areaId, modelIdx, value) {
      const key = this.groupShiftModelKey(areaId, modelIdx);

      if (value == null || value === "") {
        if (this.groupShiftModelClearingKey === key) return;
        this.clearGroupShiftModelField(areaId, modelIdx);
        return;
      }

      const resolved = this.resolveGroupShiftModelSelection(
        areaId,
        modelIdx,
        value,
      );
      if (!resolved) return;

      this.groupShiftModelSelectingKey = key;
      this.updateRowModel(areaId, modelIdx, resolved);
      if (this.isLocation) {
        this.setGroupShiftModelItems(areaId, modelIdx, [resolved]);
      }
      this.$nextTick(() => {
        this.setGroupShiftModelSearch(areaId, modelIdx, null);
        this.groupShiftModelSelectingKey = null;
      });
    },
    getGroupShiftOperatorItems(areaId, operatorIdx) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      const selectedElsewhere = new Set(
        (targetRow?.operatorIds || []).filter(
          (operatorId, idx) => idx !== operatorIdx && Boolean(operatorId),
        ),
      );
      const currentValue = targetRow?.operatorIds?.[operatorIdx];

      return this.operatorOptions.filter(
        (operator) =>
          operator.id === currentValue || !selectedElsewhere.has(operator.id),
      );
    },
    setRowOperator(areaId, operatorIdx, value) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow || !Array.isArray(targetRow.operatorIds)) return;
      this.$set(targetRow.operatorIds, operatorIdx, value || null);
    },
    addRowOperator(areaId) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow || !Array.isArray(targetRow.operatorIds)) return;
      if (targetRow.operatorIds.length >= this.maxOperatorsPerShiftRow) return;
      targetRow.operatorIds.push(null);
    },
    removeRowOperator(areaId, operatorIdx) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow || !Array.isArray(targetRow.operatorIds)) return;
      if (targetRow.operatorIds.length <= 1) return;
      targetRow.operatorIds.splice(operatorIdx, 1);
    },
    addRowModel(areaId) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow || !Array.isArray(targetRow.models)) return;
      if (targetRow.models.length >= this.maxModelsPerShiftRow) return;
      const newIdx = targetRow.models.length;
      targetRow.models.push(null);
      this.setGroupShiftModelSearch(areaId, newIdx, null);
    },
    removeRowModel(areaId, modelIdx) {
      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      if (!targetRow || !Array.isArray(targetRow.models)) return;
      if (targetRow.models.length <= 1) return;
      targetRow.models.splice(modelIdx, 1);
      this.reindexGroupShiftModelFieldState(areaId, modelIdx);
    },
    onGroupShiftModelSearchInput(areaId, modelIdx, search) {
      const key = this.groupShiftModelKey(areaId, modelIdx);
      if (
        this.groupShiftModelSelectingKey === key ||
        this.groupShiftModelClearingKey === key
      ) {
        return;
      }

      this.setGroupShiftModelSearch(areaId, modelIdx, search);
      this.groupShiftModelSearchActiveKey = key;

      if (!this.isLocation) {
        return;
      }

      const targetRow = this.groupShiftRows.find(
        (row) => row.areaId === areaId,
      );
      const selected = targetRow?.models?.[modelIdx];
      const query = (search || "").trim();
      if (!query || query.length < this.groupShiftMinArticleLength) {
        if (!selected) {
          this.setGroupShiftModelItems(areaId, modelIdx, []);
        }
        return;
      }
      if (this.groupShiftModelSearchTimer) {
        clearTimeout(this.groupShiftModelSearchTimer);
      }
      this.groupShiftModelSearchTimer = setTimeout(() => {
        this.fetchGroupShiftModels(areaId, modelIdx, search);
      }, 300);
    },
    async fetchGroupShiftModels(areaId, modelIdx, search) {
      const activeKey = this.groupShiftModelKey(areaId, modelIdx);
      if (this.groupShiftModelSearchActiveKey !== activeKey) return;

      const query = (search || "").trim();
      if (!query || query.length < this.groupShiftMinArticleLength) {
        this.setGroupShiftModelItems(areaId, modelIdx, []);
        return;
      }
      this.modelOptionsLoading = true;
      try {
        const options = await this.$store.dispatch(
          "getModelByArticle/fetchModelByArticle",
          query,
        );
        if (this.groupShiftModelSearchActiveKey !== activeKey) return;
        this.setGroupShiftModelItems(
          areaId,
          modelIdx,
          Array.isArray(options) ? options : [],
        );
      } catch (error) {
        console.error("Не удалось найти модели:", error);
        if (this.groupShiftModelSearchActiveKey === activeKey) {
          this.setGroupShiftModelItems(areaId, modelIdx, []);
        }
      } finally {
        if (this.groupShiftModelSearchActiveKey === activeKey) {
          this.modelOptionsLoading = false;
        }
      }
    },
    async loadOperatorOptions() {
      if (this.operatorOptionsLoading || this.operatorOptions.length) return;
      this.operatorOptionsLoading = true;
      try {
        const { data } = await httpServer.post(
          "/ControlList/getWorkers",
          {},
          {
            headers: {
              Authorization: "Bearer " + localStorage.jwt,
            },
          },
        );
        const allWorkers = Array.isArray(data) ? data : [];
        this.operatorOptions = this.isLocation
          ? allWorkers.filter((worker) => worker.job === "Оператор")
          : allWorkers;
      } catch (error) {
        console.error("Не удалось загрузить операторов:", error);
        this.operatorOptions = [];
      } finally {
        this.operatorOptionsLoading = false;
      }
    },
    async loadMasterOptions() {
      if (this.masterOptionsLoading || this.masterOptions.length) return;
      this.masterOptionsLoading = true;
      try {
        const { data } = await httpServer.post(
          "/ControlList/getWorkers",
          {},
          {
            headers: {
              Authorization: "Bearer " + localStorage.jwt,
            },
          },
        );

        const allWorkers = Array.isArray(data) ? data : [];
        this.masterOptions = allWorkers.filter(
          (worker) => worker.job === "Мастер",
        );
      } catch (error) {
        console.error("Не удалось загрузить мастеров:", error);
        this.masterOptions = [];
      } finally {
        this.masterOptionsLoading = false;
      }
    },
    async simulateGroupShiftRequest(payload) {
      if (!payload.masterId || !payload.shiftDate || !payload.shiftNumber) {
        throw new Error("Заполните мастера, дату и смену");
      }

      try {
        await httpServer.post("/master_workplace/MassOpenShift2Area", payload);
        this.$toast.success("Данные успешно сохранены");
      } catch (error) {
        this.$toast.error(
          error?.response?.data?.message || "Ошибка массового открытия смен"
        );
      } finally {
      }
    },
    syncGroupShiftRows(layouts) {
      if (!Array.isArray(layouts) || !layouts.length) {
        this.groupShiftRows = [];
        return;
      }

      const existingRowsMap = this.groupShiftRows.reduce((acc, row) => {
        acc[row.areaId] = row;
        return acc;
      }, {});

      const preparedRows = [];
      layouts.forEach((layout) => {
        const areas = Array.isArray(layout?.areas?.[0]) ? layout.areas[0] : [];
        areas.forEach((area) => {
          const defaultRow = {
            areaId: area.id,
            areaTitle: area.area_title,
            operatorIds: this.createEmptyGroupShiftOperators(),
            models: this.createEmptyGroupShiftModels(),
            shiftTime: this.formatAreaShiftWorkingHours(
              area.shift_working_hours,
            ),
          };
          const existingRow = existingRowsMap[area.id];
          preparedRows.push(
            existingRow
              ? {
                  ...defaultRow,
                  ...existingRow,
                  operatorIds: this.normalizeGroupShiftOperators(existingRow),
                  models: this.normalizeGroupShiftModels(existingRow),
                }
              : defaultRow,
          );
        });
      });

      this.groupShiftRows = preparedRows;
    },
    formatAreaShiftWorkingHours(shiftWorkingHours) {
      return shiftWorkingHours != null && shiftWorkingHours !== ""
        ? String(shiftWorkingHours)
        : "";
    },
    getDefaultShiftTimeForArea(areaId) {
      for (const layout of this.layouts || []) {
        const areas = Array.isArray(layout?.areas?.[0]) ? layout.areas[0] : [];
        const area = areas.find((item) => item.id === areaId);
        if (area) {
          return this.formatAreaShiftWorkingHours(area.shift_working_hours);
        }
      }
      return "";
    },
    resetGroupShiftForm() {
      this.selectedMasterId = null;
      this.selectedShiftDate = null;
      this.selectedShiftNumber = null;

      this.groupShiftModelSearch = {};
      this.groupShiftModelOptionsByKey = {};
      this.groupShiftModelCatalog = [];
      this.groupShiftModelSearchActiveKey = null;
      this.groupShiftRows = this.groupShiftRows.map((row) => ({
        ...row,
        operatorIds: this.createEmptyGroupShiftOperators(),
        models: this.createEmptyGroupShiftModels(),
        shiftTime: this.getDefaultShiftTimeForArea(row.areaId),
      }));
    },
  },
  components: {
    EmptyState,
    PageHeader,
    BaseDialog,
    CalendarLine,
    CustomCalendar,
    ShiftInterface,
  },
};
</script>

<style scoped>
.no-underline {
  text-decoration: none !important;
}
.workplace-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 12px;
  margin-top: 10px;
}
.workplace-link {
  display: block;
}
.workplace-card {
  cursor: pointer;
  width: 100%;
  min-height: 90px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  text-align: center;
  padding: 20px 16px;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.group-shift-table {
  width: 100%;
  border: 1px solid #dbdbdb;
  border-radius: 4px;
}
.table-row {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.3fr) minmax(0, 2fr) minmax(
      0,
      1.2fr
    );
  align-items: stretch;
}
.table-header {
  background-color: #2d2d2d;
  color: #fff;
  text-transform: uppercase;
  font-weight: 600;
}
.table-cell {
  border-bottom: 1px solid #dbdbdb;
  border-right: 1px solid #dbdbdb;
  padding: 12px;
  display: flex;
  align-items: center;
  min-width: 0;
}
.table-row:last-child .table-cell {
  border-bottom: none;
}
.table-cell:last-child {
  border-right: none;
}
.cell-area {
  background-color: #fafafa;
  overflow: hidden;
}
.cell-area .v-tooltip {
  display: block;
  width: 100%;
  min-width: 0;
}
.group-shift-area-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
  width: 100%;
}
.table-header .table-cell {
  justify-content: center;
  background-color: #2d2d2d;
  color: #fff;
  text-transform: uppercase;
  font-weight: 600;
}
.cell-operator,
.cell-models,
.cell-time {
  background-color: #fff;
}
.group-shift-models {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.group-shift-operators {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.group-shift-operator-row {
  display: flex;
  align-items: flex-start;
  gap: 4px;
}
.group-shift-operator-input {
  flex: 1;
  min-width: 0;
}
.group-shift-operator-remove {
  margin-top: 4px;
  flex-shrink: 0;
}
.group-shift-add-operator {
  align-self: flex-start;
  min-height: 28px !important;
}
.group-shift-model-row {
  display: flex;
  align-items: flex-start;
  gap: 4px;
}
.group-shift-model-input {
  flex: 1;
  min-width: 0;
}
.group-shift-model-selection {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}
.group-shift-model-remove {
  margin-top: 4px;
  flex-shrink: 0;
}
.group-shift-add-model {
  align-self: flex-start;
  min-height: 28px !important;
  text-transform: none;
  letter-spacing: normal;
}
.group-shift-table .v-input {
  width: 100%;
}
.group-shift-table .v-text-field,
.group-shift-table .v-select {
  margin-top: 0;
  padding-top: 0;
}
.group-shift-table .v-input__slot {
  min-height: 40px !important;
}
.group-shift-extra {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}
.extra-field {
  display: flex;
  flex-direction: column;
  max-width: 220px;
  width: 100%;
  width: 100%;
}
.extra-field__label {
  font-weight: 600;
  margin-bottom: 6px;
  color: #4a4a4a;
  text-transform: uppercase;
}
.model-option {
  display: flex;
  flex-direction: column;
  padding-bottom: 10px;
}
.operator-option {
  display: flex;
  flex-direction: column;
  padding: 6px 0;
}

.group-dialog-footer {
  padding: 20px 32px;
  display: flex;
  justify-content: flex-end;
}
.group-dialog-footer--compact {
  padding-top: 8px;
  padding-bottom: 8px;
}
.footer-btn {
  min-width: 150px;
  font-weight: 600;
  color: #fff !important;
}
.footer-btn--cancel {
  background: #8d8d8d;
}
.footer-btn--confirm {
  background-color: #718896;
  margin-left: 16px;
}

.series-type {
  color: #7c98d9 !important;
}

.other-type {
  color: #915ec8 !important;
}
.init-group-shift-btn {
  background-color: #8a8a8a;
  color: #fff;
  min-height: 90px;
  width: 250px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.custom-calendar-preview {
  margin-top: 32px;
}

.operators-dialog-content {
  padding: 20px;
  max-height: 75vh;
  min-height: 500px;
  overflow-y: auto;
  background-color: #f5f7f9;
}
.operators-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.operators-dialog-filters {
  display: grid;
  grid-template-columns: 240px 280px 330px auto;
  gap: 10px;
  align-items: end;
  width: fit-content;
  max-width: calc(100% - 86px);
  margin: 2px 0 20px;
  padding: 12px 14px;
  border: 1px solid #e0e6eb;
  border-radius: 6px;
  background-color: #ffffff;
  box-shadow: 0 2px 7px rgba(33, 45, 54, 0.05);
  position: relative;
}
.operators-dialog-filters__loading {
  position: absolute;
  left: 14px;
  top: -18px;
  color: rgb(216, 51, 1);
  font-size: 11px;
  font-weight: 600;
  text-transform: none;
}
.operators-dialog-filter {
  min-width: 0;
}
.operators-dialog-filter__label {
  margin-bottom: 5px;
  color: #60727f;
  font-size: 11px;
  font-weight: 700;
  text-align: left;
  text-transform: uppercase;
}
.operators-dialog-filter-reset {
  align-self: end;
  min-width: 82px !important;
  height: 38px !important;
  padding: 0 12px !important;
  margin-bottom: 0;
  font-size: 11px !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none !important;
}
.operators-dialog-filter ::v-deep .calendar-input,
.operators-dialog-filter ::v-deep .v-input__slot {
  min-height: 38px !important;
  height: 38px !important;
  box-shadow: none !important;
}
.operators-dialog-filter ::v-deep .calendar-input.is-disabled,
.operators-dialog-filter ::v-deep .v-input--is-disabled .v-input__slot {
  border-color: #cfd8df !important;
  background-color: #eef3f6 !important;
  opacity: 1 !important;
}
.operators-dialog-filter
  ::v-deep
  .calendar-input.is-disabled
  .calendar-input__value,
.operators-dialog-filter ::v-deep .v-input--is-disabled input,
.operators-dialog-filter ::v-deep .v-input--is-disabled .v-select__selection,
.operators-dialog-filter ::v-deep .v-input--is-disabled .v-icon {
  color: #7b8d99 !important;
}
.operators-dialog-filter ::v-deep .calendar-input:focus-visible,
.operators-dialog-filter ::v-deep .calendar-input:hover {
  border-color: #2d2d2d !important;
}
.operators-dialog-filter ::v-deep .v-input--is-focused fieldset {
  border-color: #2d2d2d !important;
}
.operators-dialog-filter ::v-deep .v-input--is-focused .v-icon {
  color: #2d2d2d !important;
}
.operators-dialog-filter ::v-deep .v-select__slot {
  min-height: 38px !important;
}
::v-deep .operators-dialog-select-menu {
  border: 1px solid #d9e1e7;
  border-radius: 6px;
  box-shadow: 0 10px 24px rgba(33, 45, 54, 0.16);
}
::v-deep .operators-dialog-select-menu .v-list-item--active,
::v-deep .operators-dialog-select-menu .v-list-item--highlighted {
  color: #2d2d2d !important;
}
::v-deep .operators-dialog-select-menu .v-list-item--active::before,
::v-deep .operators-dialog-select-menu .v-list-item--highlighted::before {
  background-color: rgba(45, 45, 45, 0.08) !important;
}
.operator-area-card {
  background-color: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 390px;
}
.area-card-header {
  background-color: #fbfbfb;
  padding: 12px 30px 12px 16px;
  border-bottom: 1px solid #ececec;
  position: relative;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.header-text-container {
  text-align: center;
  width: 100%;
}
.area-title {
  font-size: 13px;
  color: #333;
  letter-spacing: 0.3px;
}
.area-subtitle {
  font-size: 11px;
  margin-top: 2px;
  color: #888;
}
.area-status {
  position: absolute;
  top: 50%;
  right: 16px;
  transform: translateY(-50%);
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.status-active {
  background-color: #4caf50;
  box-shadow: 0 0 6px rgba(76, 175, 80, 0.4);
}
.status-inactive {
  background-color: #9e9e9e;
}
.area-card-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 260px;
}
.model-info {
  height: 158px;
  overflow-y: auto;
  line-height: 1.35;
  white-space: normal;
  word-break: break-word;
  scrollbar-width: thin;
  text-align: left;
  padding: 10px 12px;
  background: #fbfcfd;
  border: 1px solid #dce4ea;
  border-left: 3px solid #8ea3b5;
  border-radius: 6px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85),
    0 1px 2px rgba(33, 45, 54, 0.04);
  font-size: 11.5px !important;
  color: #405261 !important;
}
.model-info__summary {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: #25323b;
  margin-bottom: 7px;
  padding-bottom: 7px;
  border-bottom: 1px solid #e6ebef;
  letter-spacing: 0.2px;
}
.model-info__row {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  min-height: 30px;
  padding: 5px 7px;
  border-radius: 5px;
  border: 1px solid transparent;
}
.model-info__row + .model-info__row {
  margin-top: 4px;
}
.model-info__row--active {
  background-color: #edf7f0;
  border-color: #cfe7d5;
  box-shadow: inset 3px 0 0 #43a047;
  color: #223a29;
  font-weight: 700;
}
.model-info__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  border-radius: 4px;
  background-color: #eef3f6;
  color: #657d8c;
  font-family: Consolas, "Courier New", monospace;
  font-size: 10px;
  font-weight: 700;
}
.model-info__row--active .model-info__index {
  background-color: #d8eddd;
  color: #2f7d3d;
}
.model-info__title {
  min-width: 0;
  color: #344550;
  font-weight: 600;
  letter-spacing: 0.15px;
}
.model-info__badge {
  align-self: center;
  padding: 2px 8px;
  border-radius: 4px;
  background-color: #3f9a50;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.2px;
  white-space: nowrap;
}
.model-info__empty {
  display: flex;
  align-items: center;
  height: 100%;
  color: #6f7f89;
  font-style: italic;
}
.operators-list {
  flex: 0 0 100px;
  min-height: 100px;
  overflow-y: auto;
  scrollbar-width: thin;
}
.operator-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  background-color: #f7f9fa;
  padding: 8px;
  border-radius: 4px;
}
.initials-avatar {
  flex-shrink: 0;
}
.initials-text {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.2px;
  white-space: nowrap;
}
.operator-item:last-child {
  margin-bottom: 0;
}
.gap-1 {
  gap: 4px;
}
.section-title {
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;
  color: #616161;
  padding: 8px 0;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 16px;
  letter-spacing: 0.3px;
}
.area-card-header--closed {
  background-color: #f0f0f0;
}
.shift-link-btn {
  background-color: #718896 !important;
  color: #fff !important;
  font-size: 11px !important;
  font-weight: 600;
  letter-spacing: 0.2px !important;
  text-transform: none !important;
}
.shift-details-trigger-btn {
  width: 100%;
  margin-bottom: 0 !important;
  background-color: #718896 !important;
  color: #fff !important;
  font-size: 11px !important;
  font-weight: 600;
  letter-spacing: 0.2px !important;
  text-transform: none !important;
}
.shift-action-row {
  display: block;
}
.shift-details-panel {
  position: fixed;
  inset: 0;
  /* Реальный z-index выставляется инлайн-стилем через shiftDetailsPanelZIndex
     (см. <script>) - эта панель может открываться и напрямую, и из уже
     открытого диалога «Расстановка операторов» (BaseDialog), так что
     статичное значение не может гарантированно быть выше или ниже него.
     Значение ниже - просто safety-дефолт. */
  z-index: 20000;
  display: flex;
  pointer-events: none;
}
.shift-details-panel__surface {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid #d9e2e8;
  border-radius: 12px;
  box-shadow: 0 18px 40px rgba(33, 45, 54, 0.18);
  overflow: hidden;
  pointer-events: auto;
}
.shift-details-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 16px;
  background: #f7fafc;
  border-bottom: 1px solid #e1e8ee;
}
.shift-details-card__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.shift-details-card__open-btn {
  color: #5f7482 !important;
  font-size: 12px !important;
  font-weight: 600;
  letter-spacing: 0.1px !important;
  text-transform: none !important;
}
.shift-details-card__title-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  min-width: 0;
}
.shift-details-card__eyebrow {
  flex-basis: 100%;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: #6b7f8c;
  text-align: left;
}
.shift-details-card__title {
  color: #22313b;
  font-size: 15px;
  font-weight: 700;
}
.shift-details-card__subtitle {
  color: #607280;
  font-size: 12px;
  font-weight: 500;
}
.shift-details-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.shift-details-card__meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background: #eef3f6;
  color: #31424d;
  font-size: 11px;
}
.shift-details-card__meta-label {
  color: #6b7f8c;
  font-weight: 600;
}
.shift-details-card__meta-value {
  font-weight: 600;
}
.shift-details-card__body {
  flex: 1;
  padding: 8px 12px 12px;
  overflow: auto;
  background: #fff;
  min-height: 0;
}
.shift-details-panel {
  inset: 72px 48px 32px 48px;
  align-items: stretch;
  justify-content: center;
}
.shift-details-panel__surface {
  max-width: 1500px;
  max-height: 820px;
}
.shift-link-btn ::v-deep .v-btn__content,
.shift-details-trigger-btn ::v-deep .v-btn__content {
  justify-content: center;
  width: 100%;
}
.operators-dialog-actions {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px;
  border-radius: 999px;
  background-color: rgba(245, 247, 249, 0.88);
  backdrop-filter: blur(2px);
}
.dialog-action-btn {
  background-color: #ffffff !important;
  box-shadow: 0 1px 4px rgba(33, 45, 54, 0.12);
}
.operators-help-wrapper {
  position: relative;
}
.operators-help-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 30;
  min-width: 220px;
  overflow: hidden;
  border: 1px solid #e2e7eb;
  border-radius: 6px;
  background-color: #ffffff;
  box-shadow: 0 8px 20px rgba(33, 45, 54, 0.18);
}
@media (max-width: 960px) {
  .operators-dialog-filters {
    grid-template-columns: 1fr;
    width: 100%;
    max-width: 100%;
    padding-right: 0;
  }

  .operators-dialog-filter-reset {
    justify-self: end;
  }
}
</style>
