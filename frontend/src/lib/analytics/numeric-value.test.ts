import { describe, expect, it } from 'vitest'
import { getNonNegativeFiniteValue } from './numeric-value'

describe('getNonNegativeFiniteValue', () => {
  it.each([0, 0.25, 100, 1000000])(
    'preserves valid numeric value %s',
    (value) => {
      expect(getNonNegativeFiniteValue(value)).toBe(value)
    },
  )

  it.each([
    null,
    undefined,
    -1,
    -0.25,
    NaN,
    Infinity,
    -Infinity,
    '100',
    '',
    true,
    false,
  ])('rejects invalid value %s', (value) => {
    expect(getNonNegativeFiniteValue(value)).toBeNull()
  })
})
