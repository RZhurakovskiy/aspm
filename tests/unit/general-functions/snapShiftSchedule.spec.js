import {
	computeSnapShiftPeriod,
	resolveNearestSnapShiftId,
} from '@/general-functions/snapShiftSchedule.js'

describe('snapShiftSchedule', () => {
	it('computeSnapShiftPeriod: смена 1 (480 мин)', () => {
		const { start, end } = computeSnapShiftPeriod({
			dateYmd: '2026-05-18',
			shiftNum: 1,
			timeShiftMinutes: 480,
		})
		expect(start.toISOString()).toBe('2026-05-18T03:45:00.000Z')
		expect(end.toISOString()).toBe('2026-05-18T11:45:00.000Z')
	})

	it('resolveNearestSnapShiftId: id ближайшей открытой смены', () => {
		const now = new Date('2026-05-18T16:00:00+03:00')
		const id = resolveNearestSnapShiftId({
			now,
			timeShiftMinutes: 480,
			openShifts: [
				{ id: 10, shift: '3', date: '2026-05-17', time_shift: 480 },
				{ id: 11, shift: '2', date: '2026-05-18', time_shift: 480 },
			],
		})
		expect(id).toBe('11')
	})

	it('resolveNearestSnapShiftId: без открытых смен — null', () => {
		const now = new Date('2026-05-18T16:00:00+03:00')
		expect(
			resolveNearestSnapShiftId({
				now,
				timeShiftMinutes: 480,
				openShifts: [],
			})
		).toBeNull()
	})
})
