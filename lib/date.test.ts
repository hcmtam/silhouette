import { sightingDate } from './date'

it.each([
  ['2026-01-02', '2 January 2026'],
  ['2019-07', 'July 2019'],
  ['2019', '2019'],
  ['2019-07-01/2019-07-03', '1 July 2019'],
  ['sometime', null],
  [null, null],
])('reads the date %s', (a, b) => expect(sightingDate(a)).toBe(b))
