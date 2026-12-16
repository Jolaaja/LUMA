import test from 'node:test'
import assert from 'node:assert/strict'
import { calendarMonthGrid, moveCalendarMonth } from './calendar.ts'

test('monthly grid honors week start and spans month boundaries', () => {
  const mondayStart = calendarMonthGrid('2026-08-15', 1)
  const sundayStart = calendarMonthGrid('2026-08-15', 0)
  assert.equal(mondayStart[0], '2026-07-27')
  assert.equal(sundayStart[0], '2026-07-26')
  assert.equal(mondayStart.at(-1), '2026-09-06')
})

test('month navigation clamps short months and crosses year boundaries safely', () => {
  assert.equal(moveCalendarMonth('2028-01-31', 1), '2028-02-29')
  assert.equal(moveCalendarMonth('2028-01-31', 2), '2028-03-31')
  assert.equal(moveCalendarMonth('2026-12-31', 1), '2027-01-31')
  assert.equal(moveCalendarMonth('2027-01-31', -1), '2026-12-31')
})
