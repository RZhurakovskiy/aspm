//  npm run fixtures:interactive - запуск
const path = require('path')

require('dotenv').config({
	path: path.resolve(__dirname, '../.env.development'),
})

module.exports = {
	apiUrl: 'http://localhost:8000/api',

	endpoints: {
		getModelToShift: {
			url: '/master_workplace/getModel2Shift',
			method: 'POST',

			payload: {
				id_shift: '50',
			},
		},
		getAreaListModelWork: {
			url: '/master_workplace/get_area_list_2_model_work',
			method: 'POST',

			payload: {
				area_id: '115',
				layout_id: '13',
			},
		},
		getStatusArrayShiftBatch: {
			url: '/master_workplace/status_array_shift_batch',
			method: 'POST',

			payload: {
				area_id: '133',
			},
		},
	},

	outputDir: './tests/fixtures/api-responses',

	headers: {
		'Content-Type': 'application/json',
	},
	cookies: {
		auth_smart: process.env.AUTH_COOKIE,
	},
}
