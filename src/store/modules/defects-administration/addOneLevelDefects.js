/**
 * Vuex-модуль - addOneLevelDefects.js для добавления дефектов первого уровня, используемый в компоненте WindowAddDefect (доступен в поиске по проекту по name: 'WindowAddDefect').
 *
 * Отвечает за:
 * - добавление нового дефекта первого уровня
 *
 * Использует HTTP-сервис 'defectsAdministrationApi' из '@/store/services/api'
 * Вызывает метод 'fetchAddOneLevelDefects' этого сервиса
 * Класс сервиса доступен в поиске по проекту: class DefectsAdministrationService
 * Метод 'fetchAddOneLevelDefects' определён внутри этого класса как асинхронный запрос к API
 */
import { defectsAdministrationApi } from '@/store/services/api'

const actions = {
	async fetchAddOneLevelDefects({ commit }, payload) {
		try {
			await defectsAdministrationApi.fetchAddOneLevelDefects(payload)
		} catch (error) {
			throw error
		}
	},
}

export default {
	namespaced: true,
	actions,
}
