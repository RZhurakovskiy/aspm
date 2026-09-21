<template>
	<div class="area-integrations">
		<div v-if="loading" class="text-center pa-4">
			<v-progress-circular indeterminate color="#2d2d2d" />
		</div>

		<div v-else-if="loadError" class="text-caption error--text">
			Не удалось получить связки участка со сторонними системами
			<v-btn x-small text class="ml-2" @click="load">Повторить</v-btn>
		</div>

		<template v-else>
			<div v-if="!canEdit" class="text-caption grey--text mb-2">
				Менять связки может только администратор
			</div>

			<div v-for="(system, index) in systems" :key="system.code">
				<v-divider v-if="index > 0" class="my-3" />
				<div class="text-subtitle-2 font-weight-bold">{{ system.title }}</div>
				<v-switch
					:input-value="system.enabled"
					:label="`Связать участок с ${system.title}`"
					:disabled="!canEdit || savingCode === system.code"
					:loading="savingCode === system.code"
					color="#A79B64"
					hide-details
					class="mt-1"
					:data-test="`area-system-${system.code}`"
					@change="toggle(system, $event)"
				/>
			</div>

			<div v-if="systems.length === 0" class="text-caption font-weight-bold">
				Сторонних систем нет
			</div>
		</template>
	</div>
</template>

<script>
/**
 * Связка участка (контрольной точки) со сторонними системами: раздел на каждую систему, в
 * разделе пока только переключатель "участок связан с системой". Список систем приходит с
 * сервера (modules/area_integrations/systems.js) - новая система появится здесь сама.
 *
 * Переключение сохраняется сразу. Менять может только администратор; сервер проверяет роль сам.
 */
import {
	fetchAreaSystems,
	saveAreaSystem,
} from "@/api/area-integrations/areaIntegrationsService"
import { mapGetters } from "vuex"

const EDIT_ALLOWED_ROLE = "администратор"

export default {
	name: "AreaIntegrationsPanel",
	props: {
		areaId: {
			type: [Number, String],
			required: true,
		},
	},
	data() {
		return {
			systems: [],
			loading: false,
			loadError: false,
			// код системы, которая сейчас сохраняется
			savingCode: null,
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
		async toggle(system, enabled) {
			if (!this.canEdit || this.savingCode) return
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
