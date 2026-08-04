import {
	findRecipeMatchedModelName,
	modelRowMatchesTitle,
	snapshotColumnKeyForModelName,
} from '@/general-functions/circleFormRecipeDisplay.js'

describe('circleFormRecipeDisplay', () => {
	it('modelRowMatchesTitle: { model } и точное совпадение', () => {
		expect(modelRowMatchesTitle({ model: 'Mits.Out2003' }, 'Mits.Out2003')).toBe(
			true
		)
	})

	it('modelRowMatchesTitle: { data_model } как в диалоге (legacy)', () => {
		expect(
			modelRowMatchesTitle(
				{ data_model: { model: 'Mits.Out2003' } },
				'Mits.Out2003'
			)
		).toBe(true)
	})

	it('findRecipeMatchedModelName: первая совпавшая модель', () => {
		expect(
			findRecipeMatchedModelName(
				['Other', 'Mits.Out2003'],
				'Mits.Out2003'
			)
		).toBe('Mits.Out2003')
	})

	it('snapshotColumnKeyForModelName: индекс в порядке уникальных model', () => {
		const circle = {
			'1': {
				form: [
					{ value: { model: 'Model.A' } },
					{ value: { model: 'Model.B' } },
				],
			},
		}
		expect(snapshotColumnKeyForModelName('Model.A', circle)).toBe(
			'snapshot-exit-0'
		)
		expect(snapshotColumnKeyForModelName('Model.B', circle)).toBe(
			'snapshot-exit-1'
		)
	})
})
