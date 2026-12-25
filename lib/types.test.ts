import { licenceUrl } from './types'

it.each([
  ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
  ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  ['Public domain', null],
] as const)('%s links to %s', (a, b) => expect(licenceUrl(a)).toBe(b))
