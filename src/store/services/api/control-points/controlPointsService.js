class ControlPointsService {
	constructor(httpClient) {
		this.http = httpClient
	}

	async fetchDefectsArea(payload) {
		const response = await this.http.post('/defects/defects_get_area', payload)

		return response.data
	}

	async fetchEditDefectsArea(payload) {
		const response = await this.http.post('/defects/defects_edit_area', payload)

		return response.data
	}
}

export default ControlPointsService
