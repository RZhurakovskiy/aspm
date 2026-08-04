import { httpServer } from '@/api/httpClient'

const actions = {
	async fetchModelByArticle({ commit }, article) {
		try {
			const response = await httpServer.post(
				'/ControlList/getmaterialname2articlelike',
				{
					article: article,
				}
			)
			return response.data
		} catch (error) {
			throw new Error('Артикль не найден')
		}
	},
}
export default {
	namespaced: true,
	actions,
}
