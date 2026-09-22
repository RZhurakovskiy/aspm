<template>
	<div class="area-integrations">
		<!-- первый блок - связка с техобслуживанием; у неё свои данные и своё сохранение -->
		<MaintenanceLinkBlock
			class="mb-3"
			:areaId="areaId"
			:structure="structure"
			@saved="$emit('maintenanceSaved')"
		/>

		<div v-if="loading" class="text-center pa-4">
			<v-progress-circular indeterminate color="#2d2d2d" />
		</div>

		<div v-else-if="loadError" class="text-caption error--text">
			Не удалось получить связки участка со сторонними системами
			<v-btn x-small text class="ml-2" @click="load">Повторить</v-btn>
		</div>

		<template v-else>
			<div v-if="!canEdit" class="text-caption grey--text mb-2">
				Связки с системами ниже может менять только администратор
			</div>

			<div class="area-integrations__blocks">
				<v-card
					v-for="system in systems"
					:key="system.code"
					outlined
					class="area-integrations__block"
				>
					<div
						class="area-integrations__block-title"
						:style="{ backgroundColor: accentBackground }"
					>
						{{ system.title }}
					</div>
					<div class="area-integrations__block-body">
						<v-switch
							:input-value="system.enabled"
							label="Связать участок"
							:disabled="!canEdit || Boolean(system.locked) || savingCode === system.code"
							:loading="savingCode === system.code"
							color="#A79B64"
							hide-details
							class="mt-0 pt-0"
							:data-test="`area-system-${system.code}`"
							@change="toggle(system, $event)"
						/>
						<!-- почему связку сейчас нельзя включить (Pi.one: сначала открытие смен в начале дня) -->
						<div
							v-if="system.locked"
							class="text-caption grey--text mt-2"
							:data-test="`area-system-locked-${system.code}`"
						>
							{{ system.locked }}
						</div>

						<!-- Pi.one: таймаут формирования простоя, уходит в Pi.one с расписанием смен -->
						<template v-if="hasDowntimeTimeout(system)">
							<div class="area-integrations__setting-label">Таймаут простоя</div>
							<v-text-field
								v-model="timeoutDrafts[system.code]"
								type="number"
								min="1"
								suffix="сек"
								outlined
								dense
								hide-details
								background-color="#FFFFFF"
								class="area-integrations__number"
								:disabled="!canEdit || savingSettingsCode === system.code"
								:loading="savingSettingsCode === system.code"
								:data-test="`area-system-timeout-${system.code}`"
								@blur="commitTimeout(system)"
								@keyup.enter="commitTimeout(system)"
							/>
						</template>

					</div>
				</v-card>
			</div>

			<div v-if="systems.length === 0" class="text-caption font-weight-bold">
				Сторонних систем нет
			</div>
		</template>
	</div>
</template>

<script>
/**
 * Связка участка (контрольной точки) со сторонними системами: отдельный блок на каждую
 * систему, в блоке пока только переключатель "участок связан с системой" - настройки систем
 * позже лягут в эти же блоки. Список систем приходит с
 * сервера (modules/area_integrations/systems.js) - новая система появится здесь сама.
 *
 * Переключение сохраняется сразу. Менять может только администратор; сервер проверяет роль сам.
 * locked - сервер объясняет, почему связку сейчас нельзя включить: Pi.one включается, только
 * пока на участке включено открытие смен в начале дня (вкладка "Настройки").
 *
 * Pi.one: "таймаут простоя" (settings.downtime_trigger_seconds, по умолчанию 300 сек) - через
 * сколько секунд без выпуска Pi.one формирует простой; уходит в Pi.one утром вместе с
 * расписанием смен дня. Сохраняется по Enter или выходу из поля.
 *
 * Первым блоком идёт "ПК - Техобслуживание" (MaintenanceLinkBlock) - связка точки с участком
 * структуры ТО; она хранится в самом участке (andon_areas.structure_area), а не в списке систем.
 */
import {
	fetchAreaSystems,
	saveAreaSystem,
	saveAreaSystemSettings,
} from "@/api/area-integrations/areaIntegrationsService"
import MaintenanceLinkBlock from "@/components/controlPoints/MaintenanceLinkBlock.vue"
import { accentBackground } from "@/constans/colors.js"
import { mapGetters } from "vuex"

const EDIT_ALLOWED_ROLE = "администратор"

export default {
	name: "AreaIntegrationsPanel",
	components: { MaintenanceLinkBlock },
	props: {
		areaId: {
			type: [Number, String],
			required: true,
		},
		// текущая связка точки с техобслуживанием: { production_id, prod_line_id, id_area }
		structure: {
			type: Object,
			default: null,
		},
	},
	data() {
		return {
			systems: [],
			loading: false,
			loadError: false,
			// код системы, которая сейчас сохраняется
			savingCode: null,
			// код системы, у которой сейчас сохраняется таймаут простоя
			savingSettingsCode: null,
			// то, что набрано в поле таймаута: { код системы: "300" }
			timeoutDrafts: {},
			accentBackground,
		}
	},
	computed: {
		...mapGetters("auth", ["role"]),
		canEdit() {
			return this.role === EDIT_ALLOWED_ROLE
		},
	},
	watch: {
		areaId: {
			immediate: true,
			handler() {
				this.load()
			},
		},
		// пришёл новый список с сервера - поля показывают сохранённое
		systems(list) {
			const drafts = {}
			for (const system of list) {
				if (this.hasDowntimeTimeout(system)) {
					drafts[system.code] = String(system.settings.downtime_trigger_seconds)
				}
			}
			this.timeoutDrafts = drafts
		},
	},
	methods: {
		async load() {
			this.loading = true
			this.loadError = false
			try {
				this.systems = await fetchAreaSystems(this.areaId)
			} catch (error) {
				this.systems = []
				this.loadError = true
			} finally {
				this.loading = false
			}
		},
		hasDowntimeTimeout(system) {
			return Number.isInteger(system?.settings?.downtime_trigger_seconds)
		},
		// Таймаут простоя: сохраняется по Enter или выходу из поля, если изменился.
		// Пусто, не целое или меньше 1 - возврат к сохранённому.
		async commitTimeout(system) {
			const saved = system.settings.downtime_trigger_seconds
			const text = String(this.timeoutDrafts[system.code] ?? "").trim()
			if (!this.canEdit || this.savingSettingsCode) return
			if (!/^\d+$/.test(text) || Number(text) < 1) {
				this.$set(this.timeoutDrafts, system.code, String(saved))
				return
			}
			const next = Number(text)
			if (next === saved) return

			this.savingSettingsCode = system.code
			try {
				this.systems = await saveAreaSystemSettings(this.areaId, system.code, {
					downtime_trigger_seconds: next,
				})
				this.$toast.success("Таймаут простоя сохранён")
			} catch (error) {
				this.$set(this.timeoutDrafts, system.code, String(saved))
				this.$toast.error(
					error?.response?.data?.message || "Ошибка сохранения таймаута простоя"
				)
			} finally {
				this.savingSettingsCode = null
			}
		},
		async toggle(system, enabled) {
			if (!this.canEdit || this.savingCode || (enabled === true && system.locked)) return
			const next = enabled === true
			const previous = system.enabled

			this.savingCode = system.code
			system.enabled = next
			try {
				this.systems = await saveAreaSystem(this.areaId, system.code, next)
				this.$toast.success(
					next
						? `Участок связан с ${system.title}`
						: `Связка участка с ${system.title} выключена`
				)
			} catch (error) {
				// откат: пересоздаём список, чтобы переключатель вернулся в прежнее положение
				this.systems = this.systems.map((item) =>
					item.code === system.code ? { ...item, enabled: previous } : item
				)
				this.$toast.error(
					error?.response?.data?.message || "Ошибка сохранения связки участка"
				)
			} finally {
				this.savingCode = null
			}
		},
	},
}
</script>

<style scoped>
.area-integrations__blocks {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.area-integrations__block {
	width: 100%;
	overflow: hidden;
}

.area-integrations__block-title {
	padding: 6px 12px;
	color: #fff;
	font-size: 14px;
	font-weight: 700;
}

.area-integrations__block-body {
	padding: 12px;
}

.area-integrations__setting-label {
	margin: 12px 0 4px;
	font-size: 13px;
	color: rgba(0, 0, 0, 0.6);
}

.area-integrations__number {
	max-width: 160px;
}
</style>
