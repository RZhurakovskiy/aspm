import {
	canBrl6OperatorExtendedShiftAccess,
	isBrl6AreaTitle,
} from '@/general-functions/brl6OperatorAccess'

describe('brl6OperatorAccess', () => {
	describe('isBrl6AreaTitle', () => {
		it('recognizes BRL6 variants', () => {
			expect(isBrl6AreaTitle('BRL6')).toBe(true)
			expect(isBrl6AreaTitle('brl 6')).toBe(true)
			expect(isBrl6AreaTitle('Участок BRL6')).toBe(true)
		})

		it('rejects other areas', () => {
			expect(isBrl6AreaTitle('BRL4')).toBe(false)
			expect(isBrl6AreaTitle('')).toBe(false)
		})
	})

	describe('canBrl6OperatorExtendedShiftAccess', () => {
		it('allows operator on BRL6 with flag_18_way', () => {
			expect(
				canBrl6OperatorExtendedShiftAccess({
					role: 'сотрудник',
					areaTitle: 'BRL6',
					flag18Way: true,
				})
			).toBe(true)
		})

		it('denies operator on BRL4 even with flag_18_way', () => {
			expect(
				canBrl6OperatorExtendedShiftAccess({
					role: 'сотрудник',
					areaTitle: 'BRL4',
					flag18Way: true,
				})
			).toBe(false)
		})

		it('denies non-operator roles', () => {
			expect(
				canBrl6OperatorExtendedShiftAccess({
					role: 'менеджер',
					areaTitle: 'BRL6',
					flag18Way: true,
				})
			).toBe(false)
		})
	})
})
