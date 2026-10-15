<template>
	<div>
		<div v-if="localLoadingData">
			<v-progress-linear
				indeterminate
				color="#718896"
				height="4"
			></v-progress-linear>

			<div class="d-flex flex-column align-center" style="position: relative">
				<v-skeleton-loader type="image" class="custom-skeleton" />
				<span class="loading-text"> Загрузка данных. Ожидайте...</span>
			</div>
		</div>

		<v-card v-else>
			<div class="custom-table">
				<div class="header-row-container">
					<div class="header-row col">
						<div>Открыть</div>
					</div>
					<div
						v-for="headerValue in headerTable"
						:key="headerValue.value"
						class="header-row col"
					>
						{{ headerValue.value }}
					</div>
				</div>

				<EmptyState
					message="Список данных пуст"
					v-if="masterReportDataWeek.length === 0"
				/>
				<transition name="fade">
					<div v-if="localLoadingData" class="overlay"></div>
				</transition>

				<div
					v-for="item in masterReportDataWeek"
					:key="item.id"
					class="custom-table-body text-caption"
				>
					<div
						@click="toggleRowWeek(item.id)"
						:class="{
							'highlighted-row': isRowExpandedWeek(item.id),
							'dimmed-row': isDimmedRow(item.id),
							'table-row': true,
						}"
						class="text-caption d-flex"
					>
						<div class="col">
							<img
								:src="
									isRowExpandedWeek(item.id) ? arrowTableDown : arrowTableRight
								"
								alt="icon"
							/>
						</div>
						<div class="col">
							{{ item.week }}
						</div>
						<div class="col">
							{{ item.master || "-" }}
						</div>
						<div class="col">
							{{ item.time_shift }}
						</div>
						<div class="col">
							{{ formatValue(item.time) }}
						</div>
						<div
							class="col"
							@click.stop="
								isShowScrapDetailDialogWeek(
									item.id,
									'time_plan_downtime',
									'week'
								)
							"
						>
							{{ formatValue(item.time_downtime_plan) }}
						</div>
						<div
							class="col"
							@click.stop="
								isShowScrapDetailDialogWeek(item.id, 'time_downtime', 'week')
							"
						>
							{{ formatValue(item.time_downtime) }}
						</div>

						<div class="col">
							{{ formatValue(item.yeld) }}
						</div>
						<div class="col">
							{{ formatValue(item.gp) }}
						</div>
						<div
							class="col"
							@click.stop="
								isShowScrapDetailDialogWeek(item.id, 'scrap', 'week')
							"
						>
							{{ formatValue(item.scrap) }}
						</div>

						<div
							class="col"
							@click.stop="isShowNrftDetailDialogWeek(item.id, 'week')"
						>
							{{ formatValue(item.nrft) }}
						</div>
						<div class="col" v-if="isLocation">
							{{ item.netpac }}
						</div>
						<div class="col">
							{{ formatValue(item.speed) }}
						</div>
						<div class="col" v-if="isLocation">
							{{ formatValue(item.nrft_procesed) }}
						</div>
						<div class="col">
							{{ formatValue(item.iter_time) }}
						</div>
						<div class="col">
							{{ formatValue(item.oee) }}
						</div>
						<div class="col"></div>
					</div>

					<div v-if="isRowExpandedWeek(item.id)">
						<v-progress-linear
							v-if="loadingWeek[item.id]"
							indeterminate
							color="#718896"
							height="4"
						></v-progress-linear>

						<div
							v-for="(subItem, subItemIndex) in masterReportDataDays[item.id]"
							:key="'A' + subItem.id"
						>
							<div
								@click="toggleRowDay(subItem.id)"
								:class="{
									'highlighted-subitem':
										isRowExpandedDay(subItem.id) || isRowExpandedWeek(item.id),
									'table-row': true,
								}"
								class="d-flex"
							>
								<div class="col">
									<img
										:src="
											isRowExpandedDay(subItem.id)
												? arrowTableDown
												: arrowTableRight
										"
										alt="icon"
									/>
								</div>
								<div class="col">
									{{ new Date(subItem.date).toLocaleDateString() }}
								</div>
								<div class="col">
									{{ subItem.master || "-" }}
								</div>
								<div class="col">
									{{ subItem.time_shift }}
								</div>
								<div class="col">
									{{ formatValue(subItem.time) }}
								</div>
								<div
									class="col"
									@click.stop="
										isShowScrapDetailDialogDay(
											subItem.id,
											'time_plan_downtime',
											'day'
										)
									"
								>
									{{ formatValue(subItem.time_downtime_plan) }}
								</div>
								<div
									class="col"
									@click.stop="
										isShowScrapDetailDialogDay(
											subItem.id,
											'time_downtime',
											'day'
										)
									"
								>
									{{ formatValue(subItem.time_downtime) }}
								</div>

								<div class="col">
									{{ formatValue(subItem.yeld) }}
								</div>
								<div class="col">
									{{ formatValue(subItem.gp) }}
								</div>
								<div
									class="col"
									@click.stop="
										isShowScrapDetailDialogDay(subItem.id, 'scrap', 'day')
									"
								>
									{{ formatValue(subItem.scrap) }}
								</div>
								<div
									class="col"
									@click.stop="isShowNrftDetailDialogDay(subItem.id, 'day')"
								>
									{{ formatValue(subItem.nrft) }}
								</div>
								<div class="col" v-if="isLocation">
									{{ subItem.netpac }}
								</div>
								<div class="col">
									{{ formatValue(subItem.speed) }}
								</div>
								<div class="col" v-if="isLocation">
									{{ formatValue(subItem.nrft_procesed) }}
								</div>
								<div class="col">
									{{ formatValue(subItem.iter_time) }}
								</div>
								<div class="col">
									{{ formatValue(subItem.oee) }}
								</div>
								<div class="col"></div>
							</div>

							<div v-if="isRowExpandedDay(subItem.id)">
								<v-progress-linear
									v-if="loadingDay[subItem.id]"
									indeterminate
									color="#718896"
									height="4"
								></v-progress-linear>
								<div
									v-for="(shiftItem, shiftIndex) in masterReportDataShift[
										subItem.id
									]"
									:key="'B' + shiftIndex"
								>
									<div
										@click="goToShift(shiftItem.id)"
										class="table-row d-flex"
										:class="{ 'active-row': shiftItem.status }"
									>
										<div class="col" @click.stop="toggleRowModel(shiftItem.id)">
											<img
												:src="
													isRowExpandedModel(shiftItem.id)
														? arrowTableDown
														: arrowTableRight
												"
												alt="icon"
											/>
										</div>

										<div class="col">
											{{ shiftItem.shift }}
											<v-chip
												v-if="shiftItem.shift_schedule_auto_opened"
												x-small
												label
												class="ml-1"
												color="#7C919E"
												text-color="white"
												:title="autoOpenedTitle(shiftItem)"
												>Авто</v-chip
											>
										</div>
										<div class="col">
											{{ shiftItem.master }}
										</div>
										<div class="col">
											{{ shiftItem.time_shift }}
										</div>
										<div class="col">
											{{ formatValue(shiftItem.time) }}
										</div>
										<div
											class="col text-center"
											@click.stop="
												isShowScrapDetailDialogShift(
													shiftItem.id,
													'time_plan_downtime',
													'shift'
												)
											"
										>
											{{ formatValue(shiftItem.time_downtime_plan) }}
										</div>
										<div
											class="col"
											@click.stop="
												isShowScrapDetailDialogShift(
													shiftItem.id,
													'time_downtime',
													'shift'
												)
											"
										>
											{{ formatValue(shiftItem.time_downtime) }}
										</div>

										<div class="col">
											{{ formatValue(shiftItem.yeld) }}
										</div>
										<div class="col">
											{{ formatValue(shiftItem.gp) }}
										</div>
										<div
											class="col"
											@click.stop="
												isShowScrapDetailDialogShift(
													shiftItem.id,
													'scrap',
													'shift'
												)
											"
										>
											{{ formatValue(shiftItem.scrap) }}
										</div>
										<div
											class="col"
											@click.stop="
												isShowNrftDetailDialogShift(shiftItem.id, 'shift')
											"
										>
											{{ formatValue(shiftItem.nrft) }}
										</div>
										<div class="col" v-if="isLocation">
											{{ shiftItem.netpac }}
										</div>
										<div class="col">
											{{ formatValue(shiftItem.speed) }}
										</div>
										<div class="col" v-if="isLocation">
											{{ formatValue(shiftItem.nrft_procesed) }}
										</div>
										<div class="col">
											{{ formatValue(shiftItem.iter_time) }}
										</div>
										<div class="col">
											{{ formatValue(shiftItem.oee) }}
										</div>
										<div class="col d-flex align-center justify-center" style="gap: 4px">
											<button
												text
												small
												@click.stop="openEditShiftDialog(shiftItem)"
											>
												<img
													width="25"
													src="../../../../public/icon-project/square-edit-outline-custom-black.png"
													alt="Edit Icon"
												/>
											</button>
											<button
												v-if="canDeleteShift"
												text
												small
												@click.stop="
													requestDeleteShift(shiftItem, subItem.id, item.id)
												"
											>
												<img
													width="25"
													src="../../../../public/icon-project/delete-outline.svg"
													alt="Delete Icon"
												/>
											</button>
										</div>
									</div>

									<div v-if="isRowExpandedModel(shiftItem.id)">
										<div>
											<v-container fluid class="py-3">
												<div
													class="d-flex flex-wrap align-start mb-3"
													style="gap: 12px;"
												>
													<v-chip class="text-caption font-weight-bold">
														<span v-if="getModelInfoLabelObject.flag_one_way"
															>Одно-поточная смена</span
														>
														<span v-if="getModelInfoLabelObject.flag_two_way"
															>Двух-поточная смена</span
														>
														<span v-if="getModelInfoLabelObject.flag_18_way"
															>Многопоточная смена</span
														>
													</v-chip>
													<MasterReportShiftSummaryCopy
														v-if="!isLocation"
														:shift="shiftItem"
														class="flex-grow-1"
														style="
															min-width: min(100%, 320px);
															max-width: 960px;
														"
													/>
												</div>

												<div
													v-if="!isLocation && Array.isArray(shiftNpCache[shiftItem.id])"
													class="mt-3 mb-3"
												>
													<div class="text-subtitle-2 font-weight-bold mb-2">{{ terms.nomCap }} (пересмотр)</div>
													<v-simple-table dense>
														<template v-slot:default>
															<thead>
																<tr>
													<th class="text-left">Модель</th>
																	<th class="text-left">Дефект</th>
																	<th class="text-left">Кол-во</th>
																	<th class="text-left">Статус</th>
																	<th class="text-left">Годное</th>
																	<th class="text-left">Брак</th>
																	<th class="text-left">Остаток</th>
																	<th class="text-left">Действие</th>
																</tr>
															</thead>
															<tbody>
																<tr
																	v-for="item in shiftNpCache[shiftItem.id]"
																	:key="item.defect_id"
																>
																	<td>{{ item.model }}</td>
																	<td>{{ item.defect }}</td>
																	<td>{{ item.quant }}</td>
																	<td>{{ item.review_status }}</td>
																	<td>{{ item.qty_ok != null ? item.qty_ok : '-' }}</td>
																	<td>{{ item.qty_scrap != null ? item.qty_scrap : '-' }}</td>
																	<td>{{ item.qty_remaining != null ? item.qty_remaining : '-' }}</td>
																	<td>
																		<revision-history-button
																			v-if="item.revision_np_id"
																			:revision-np-id="item.revision_np_id"
																			:history-cache="historyCache"
																			:history-loading="historyLoading"
																			:fetch-history="fetchHistory"
																		>
																			<template v-slot:activator="{ on, attrs, open }">
																				<v-btn
																					small
																					color="#D1D1D1"
																					v-bind="attrs"
																					v-on="on"
																					@click="open"
																				>
																					История
																				</v-btn>
																			</template>
																		</revision-history-button>
																	</td>
																</tr>
																<tr v-if="shiftNpCache[shiftItem.id].length === 0">
																	<td colspan="8" class="text-center grey--text text-caption">{{ terms.absent }}</td>
																</tr>
															</tbody>
														</template>
													</v-simple-table>
												</div>

												<div
													v-for="model in getModelByShiftId(shiftItem.id)"
													:key="model.id"
													class="pr-16 pl-16 mt-5 mb-5"
												>
													<div class="d-flex">
														<div class="text-left mr-16">
															<span>Модель:</span>
															<p>{{ model.model }}</p>
														</div>
														<div class="text-left">
															<span
																>{{
																	isLocation ? "Артикль" : "Парт номер"
																}}:</span
															>
															<p>{{ model.article }}</p>
														</div>
													</div>
													<v-divider width="350" class="mb-3"></v-divider>

													<div>
														<div class="d-flex mb-2">
															<div class="mr-5 text-left">
																{{
																	isLocation
																		? "Время работы в потоке:"
																		: "Рабочее время мин."
																}}
																{{ model.work_time }} мин.
															</div>
															<div class="mr-5 text-left" v-if="isLocation">
																Вход, шт.: {{ model.in_series }} шт.
															</div>
															<div class="mr-5 text-left" v-if="isLocation">
																Выход, шт.: {{ model.out_series }} шт.
															</div>
															<div class="mr-5 text-left">
																Количество брака: {{ model.scrap }} шт.
															</div>
															<div class="mr-5 text-left" v-if="isLocation">
																Отправлено в другие статусы:
																{{ model.another_status }} шт.
															</div>
														</div>
														<div class="d-flex mb-2">
															<div class="mr-5 text-left">
																<div v-if="isLocation">
																	Yield (Бюджет/Факт):
																	{{ model.yield_budget }}%/{{
																		model.Yield_series
																	}}%
																</div>
																<div v-if="!isLocation">
																	Брак, %:
																	{{ model.yield_budget }}/{{
																		model.Yield_series
																	}}
																</div>
															</div>
															<div class="mr-5 text-left" v-if="isLocation">
																KU (Бюджет/Факт): {{ model.ku_budget }}%/{{
																	model.ku
																}}%
															</div>
															<div v-if="!isLocation">
																Норма выработки, шт/час:
																{{ model.yield_budget }}/{{
																	model.Yield_series
																}}
															</div>
															<div class="mr-5 text-left ml-2">
																Фактическая норма выработки, шт/ч
																{{ model.speed_budget }}шт./{{ model.speed }}шт.
															</div>
															<div class="mr-5 text-left" v-if="isLocation">
																NetPack (Бюджет/Факт):
																{{ model.np_budget }}шт./{{ model.np }}шт.
															</div>
														</div>
													</div>
													<v-divider class="mt-2"></v-divider>
													<div class="mt-5 mb-5">
														<div class="text-left">
															<span>Простои:</span>
														</div>
														<v-card elevation="2">
															<v-data-table
																:headers="downTimersArray"
																:items="model.down_timers"
																hide-default-footer
																:items-per-page="model.down_timers.length"
															>
																<template v-slot:no-data>
																	<span class="green--text text-caption"
																		>Простои в модели отсутствуют</span
																	>
																</template>
															</v-data-table>
														</v-card>
													</div>

													<div>
														<div class="text-left">
															<span>Дефекты:</span>
														</div>

														<v-row>
															<v-col cols="12">
																<v-card elevation="2">
																	<v-data-table
																		:headers="headersDefectsArray"
																		:items="model.array_defects"
																		hide-default-footer
																		:items-per-page="model.array_defects.length"
																		no-data-text="Дефекты в модели отсутствуют"
																	>
																	</v-data-table>
																</v-card>
																<div class="text-left ml-2 mt-1">
																	<span>Итого дефектов: {{ model.scrap }}</span>
																</div>
															</v-col>
														</v-row>
													</div>
												</div>
											</v-container>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</v-card>
	</div>
</template>

<script>
import EmptyState from "@/components/general-ui/EmptyState.vue"
import MasterReportShiftSummaryCopy from "@/components/masterReport/ui-components/MasterReportShiftSummaryCopy.vue"
import { mapGetters } from "vuex"
import { BASE_LOCATION } from "@/config/appEnv"
import { httpServer } from "@/api/httpClient"
import { formatScheduleRange } from "@/general-functions/shiftScheduleRange"
import RevisionHistoryButton from "@/components/general-ui/RevisionHistoryButton.vue"
import { getTerms } from "@/constants/terminology"
export default {
	components: {
		EmptyState,
		MasterReportShiftSummaryCopy,
		RevisionHistoryButton,
	},
	name: "MasterReportTable",
	props: {
		masterReportDataWeek: {
			type: Array,
			required: true,
		},
		modelInfoArray: {
			type: Array,
			required: true,
		},
		loadingData: {
			type: Boolean,
			required: true,
		},
		loadingDataWeek: Boolean,
		loadingDataDay: Boolean,
		canDeleteShift: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			terms: getTerms(),
			loadingWeek: {},
			loadingDay: {},
			downTimersArray: [
				{
					text: "Вид простоя",
					value: "type_downtime",
					cellClass: "text-caption",
				},
				{
					text: "Время простоя",
					value: "time_downtime",
					cellClass: "text-caption",
				},
				{
					text: "Потери в шт.",
					value: "losses",
					cellClass: "text-caption",
				},
				{
					text: "Описание",
					value: "description",
					cellClass: "text-caption",
				},
				{
					text: "Корневая причина",
					value: "root_cause",
					cellClass: "text-caption",
				},
				{
					text: "Принятые меры для решения проблемы",
					value: "measures_taken",
					cellClass: "text-caption",
				},
			],

			arrowTableDown: require("../../../../public/icon-project/arrow-table-down.png"),
			arrowTableRight: require("../../../../public/icon-project/arrow-table-right.png"),
			expandedWeek: [],
			expandedDays: [],
			expandedModels: [],
			shiftNpCache: {},
			historyCache: {},
			historyLoading: {},
			masterReportDataDays: {},
			masterReportDataShift: {},
			localLoadingData: this.loadingData,
			localLoadingDataDay: this.loadingDataDay,

			localLoadingDataWeek: this.loadingDataWeek,
		}
	},
	watch: {
		loadingData(newVal) {
			this.localLoadingData = newVal
		},
		localLoadingData(newVal) {
			this.$emit("update:loadingData", newVal)
		},
		loadingDataWeek(newVal) {
			this.localLoadingDataWeek = newVal
		},
		localLoadingDataWeek(newVal) {
			this.$emit("update:loadingDataWeek", newVal)
		},

		loadingDataDay(newVal) {
			this.localLoadingDataDay = newVal
		},
		localLoadingDataDay(newVal) {
			this.$emit("update:loadingDataDay", newVal)
		},
	},
	computed: {
		...mapGetters("getModelToShift", ["getModelInfoArray"]),
		...mapGetters("getModelToShift", ["getModelInfoLabelObject"]),
		/**
		 * @computed getLocation
		 * @description получение env переменной для определения локации
		 */
		isLocation() {
			return BASE_LOCATION === "Bor"
		},
		headerTable() {
			const baseHeaders = [
				{ value: "№ НЕДЕЛИ" },
				{ value: "МАСТЕР" },
				{ value: "ДОСТУПНОЕ ВРЕМЯ, мин." },
				{ value: "РАБОЧЕЕ ВРЕМЯ, мин." },
				{ value: "ПЛАНОВЫЕ ПРОСТОИ, мин." },
				{ value: "НЕПЛАНОВЫЕ ПРОСТОИ, мин." },
				{ value: this.isLocation ? "YIELD %" : "Брак, %" },
				{ value: "ГОДНОЕ, шт." },
				{ value: "Брак, шт." },
				{
					value: `${this.terms.nomCap}, шт.`,
				},

				...(this.isLocation ? [{ value: "NetPack, шт" }] : []),
				{
					value: this.isLocation
						? "СКОРОСТЬ шт/час"
						: "Фактическая норма выработки, шт/ч",
				},

				...(this.isLocation ? [{ value: "NRFT" }] : []),
				{ value: "ВРЕМЯ ЦИКЛА, сек." },
				{ value: "OEE, %" },
				{ value: "Действия" },
			]
			return baseHeaders
		},
		headersDefectsArray() {
			return [
				{
					text: "Дефект первого уровня",
					value: "title_1lvl_new",
					cellClass: "text-caption",
				},
				{
					text: "Дефект второго уровня",
					value: "title_2lvl_new",
					cellClass: "text-caption",
				},
				{
					text: "Количество",
					value: "quant",
					cellClass: "text-caption",
				},
				{
					text: `${this.terms.nomCap}/Брак`,
					value: "type_defect",
					cellClass: "text-caption",
				},
			]
		},
	},
	methods: {
		formatValue(value) {
			if (this.isLocation) {
				return value
			}
			if (value === null || value === undefined || value === '') {
				return value
			}

			const parts = String(value).trim().split("/")

			return parts.slice(0, 2).join("/")
		},
		setLoadingWeek(weekId, isLoading) {
			this.$set(this.loadingWeek, weekId, isLoading)
		},

		setLoadingDay(dayId, isLoading) {
			this.$set(this.loadingDay, dayId, isLoading)
		},
		getModelByShiftId(shiftId) {
			return this.getModelInfoArray.filter(
				model => model.id_shift === shiftId.toString()
			)
		},
		isShowScrapDetailDialogWeek(weekId, key, context) {
			this.$emit("isShowScrapDetailDialogWeek", weekId, key, context)
		},
		isShowScrapDetailDialogDay(dayId, key, context) {
			this.$emit("isShowScrapDetailDialogDay", dayId, key, context)
		},
		isShowScrapDetailDialogShift(shiftId, key, context) {
			this.$emit("isShowScrapDetailDialogShift", shiftId, key, context)
		},
		// подсказка к чипу "Авто": смену открыла автоматика по графику смен
		autoOpenedTitle(shiftItem) {
			const range = formatScheduleRange(shiftItem)
			return [
				"Открыта автоматически по графику смен" + (range ? `, ${range}` : ""),
				shiftItem.master ? "" : "мастер не назначен",
			]
				.filter(Boolean)
				.join("; ")
		},
		openEditShiftDialog(shiftItem) {
			this.$emit("openEditShiftDialog", shiftItem)
		},
		requestDeleteShift(shiftItem, dayId, weekId) {
			this.$emit("requestDeleteShift", { shiftItem, dayId, weekId })
		},
		pruneAfterShiftDelete({ dayId, weekId }) {
			const dayIdx = this.expandedDays.indexOf(dayId)
			if (dayIdx > -1) {
				this.expandedDays.splice(dayIdx, 1)
			}
			this.$delete(this.masterReportDataShift, dayId)

			if (!weekId) {
				return
			}

			const weekStillVisible = this.masterReportDataWeek.some(
				week => week.id === weekId
			)
			if (!weekStillVisible) {
				const weekIdx = this.expandedWeek.indexOf(weekId)
				if (weekIdx > -1) {
					this.expandedWeek.splice(weekIdx, 1)
				}
				this.$delete(this.masterReportDataDays, weekId)
			}
		},

		isShowNrftDetailDialogWeek(weekId, key) {
			this.$emit("isShowNrftDetailDialogWeek", weekId, key)
		},
		isShowNrftDetailDialogDay(dayId, key) {
			this.$emit("isShowNrftDetailDialogDay", dayId, key)
		},
		isShowNrftDetailDialogShift(shiftItem, key) {
			this.$emit("isShowNrftDetailDialogShift", shiftItem, key)
		},

		formatDate(dateString) {
			const partsString = dateString.split("/")
			return `${partsString[2]}/${partsString[1]}/${partsString[0]}`
		},

		toggleRowWeek(weekId) {
			const index = this.expandedWeek.indexOf(weekId)
			if (index > -1) {
				this.expandedWeek.splice(index, 1)
			} else {
				this.expandedWeek.push(weekId)
				if (!this.masterReportDataDays[weekId]) {
					this.$emit("togglePanelWeek", weekId)
				}
			}
		},
		isRowExpandedWeek(weekId) {
			return this.expandedWeek.includes(weekId)
		},

		toggleRowDay(dayId) {
			const index = this.expandedDays.indexOf(dayId)
			if (index > -1) {
				this.expandedDays.splice(index, 1)
			} else {
				this.expandedDays.push(dayId)
				if (!this.masterReportDataShift[dayId]) {
					this.$emit("togglePanelDays", dayId)
				}
			}
		},
		isRowExpandedDay(dayId) {
			return this.expandedDays.includes(dayId)
		},

		toggleRowModel(shiftId) {
			const index = this.expandedModels.indexOf(shiftId)
			if (index > -1) {
				// Закрываем - удаляем из списка открытых
				this.expandedModels.splice(index, 1)
			} else {
				// Открываем - добавляем
				this.expandedModels.push(shiftId)

				this.loadShiftNpDefects(shiftId)

				// Проверяем: загружены ли уже данные для этого shiftId?
				const isLoaded = this.getModelInfoArray.some(
					model => model.id_shift === shiftId.toString()
				)

				if (!isLoaded) {
					this.$store.dispatch("getModelToShift/getModelShiftInformation", {
						shiftId: shiftId,
					})
				}
			}
		},

		async loadShiftNpDefects(shiftId) {
			if (!shiftId || this.shiftNpCache[shiftId] !== undefined) return
			this.$set(this.shiftNpCache, shiftId, 'loading')
			try {
				const data = await this.$store.dispatch(
					"revisionNp/fetchShiftNpDefects",
					shiftId
				)
				this.$set(this.shiftNpCache, shiftId, data)
			} catch {
				this.$set(this.shiftNpCache, shiftId, null)
			}
		},

		async fetchHistory(revisionNpId) {
			if (!revisionNpId) return
			if (this.historyCache[revisionNpId]) return
			if (this.historyLoading[revisionNpId]) return

			this.$set(this.historyLoading, revisionNpId, true)
			try {
				const response = await httpServer.post("/revision_np/revision_np_history_get", {
					revision_np_id: revisionNpId,
				})
				this.$set(this.historyCache, revisionNpId, response.data)
			} catch (error) {
				console.log(error)
			} finally {
				this.$set(this.historyLoading, revisionNpId, false)
			}
		},

		isRowExpandedModel(shift) {
			return this.expandedModels.includes(shift)
		},
		isDimmedRow(weekId) {
			return this.expandedWeek.length > 0 && !this.isRowExpandedWeek(weekId)
		},
		goToShift(shiftId) {
			this.$emit("goToShift", shiftId)
		},
		setSecondLevelWeekData(weekId, data) {
			this.$set(this.masterReportDataDays, weekId, data)
		},
		setSecondLevelDaysData(dayId, data) {
			this.$set(this.masterReportDataShift, dayId, data)
		},

		filteredDefects(defectsArray) {
			return defectsArray.filter(
				defect => defect.defect && defect.quant && defect.type_defect
			)
		},
		isValidDefects(defectsArray) {
			return this.filteredDefects(defectsArray).length > 0
		},
	},
}
</script>
<style scoped>
.header-row-container {
	display: flex;
	align-items: center;
	background-color: #2d2d2d;
	min-height: 50px;
	position: sticky;
	top: 0;
	z-index: 1;
}
.header-row {
	color: #fff;
	font-size: 10px;
}
.col {
	width: 80px;
}
::v-deep .highlighted-row {
	background-color: #e8e8e8;
	margin: 0;
}
::v-deep .clickable-row {
	cursor: pointer;
}
.custom-table-body {
	cursor: pointer;
}
.table-row {
	border-bottom: 1px solid #e0e0e0;
	margin: 0 auto;
}
.active-row {
	background-color: #baf0c72a;
}
.custom-table {
	height: 1000px;
	overflow: auto;
}
.overlay {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background-color: rgb(255, 255, 255);
	z-index: 10;
	display: flex;
	align-items: center;
	justify-content: center;
	transition: opacity 0.5s;
}

.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.5s;
}

.fade-enter,
.fade-leave-to {
	opacity: 0;
}
.v-data-table >>> .v-data-table-header {
	background-color: #e8e8e8 !important;
}
.highlighted-subitem {
	background-color: #f0f8ff;
}
.highlighted-by-parent {
	background-color: #f0f8ff80;
}
.dimmed-row {
	opacity: 0.5;
}
.custom-skeleton {
	width: 100%;
	height: 400px;
	border-radius: 8px;
}
.loading-text {
	position: absolute;
	top: 20%;
	left: 50%;
	transform: translate(-50%, -50%);
	font-size: 12px;
	color: #2d2d2d;
	font-weight: bold;
	z-index: 1;
}
</style>
