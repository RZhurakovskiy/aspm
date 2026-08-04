import { isRecipeInShiftModelList } from '@/general-functions/snapRecipeScrapModelMatch.js'

describe('snapRecipeScrapModelMatch', () => {
	it('isRecipeInShiftModelList: совпадение по model', () => {
		const rows = [
			{ data_model: { model: 'LadaX-Ray2016' } },
			{ data_model: { model: 'Sollers_ST6_ST8' } },
		]
		expect(isRecipeInShiftModelList(rows, 'Sollers_ST6_ST8')).toBe(true)
	})

	it('isRecipeInShiftModelList: нет модели в смене', () => {
		const rows = [{ data_model: { model: 'Mits.Out2003' } }]
		expect(isRecipeInShiftModelList(rows, 'Sollers_ST6_ST8')).toBe(false)
	})
})
