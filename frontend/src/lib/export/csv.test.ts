import { describe, expect, it } from 'vitest'
import { createCsv } from './csv'

const crlf = String.fromCharCode(13, 10)

describe('createCsv', () => {
  it('creates headers and data rows', () => {
    expect(createCsv(
      ['province', 'production'],
      [['Izmir', 100]],
    )).toBe([
      '"province","production"',
      '"Izmir","100"',
    ].join(crlf))
  })

  it('distinguishes null, undefined and explicit zero', () => {
    expect(createCsv(
      ['a', 'b', 'c'],
      [[null, undefined, 0]],
    )).toBe([
      '"a","b","c"',
      ',,"0"',
    ].join(crlf))
  })

  it('preserves leading zeros in province codes', () => {
    expect(createCsv(
      ['province_code'],
      [['01'], ['06'], ['09']],
    )).toBe([
      '"province_code"',
      '"01"',
      '"06"',
      '"09"',
    ].join(crlf))
  })

  it('preserves Turkish characters', () => {
    expect(createCsv(
      ['province'],
      [['İzmir'], ['Şanlıurfa'], ['Çanakkale']],
    )).toBe([
      '"province"',
      '"İzmir"',
      '"Şanlıurfa"',
      '"Çanakkale"',
    ].join(crlf))
  })

  it('escapes commas inside text', () => {
    expect(createCsv(
      ['name'],
      [['Apple, Pear']],
    )).toBe('"name"' + crlf + '"Apple, Pear"')
  })

  it('escapes double quotes', () => {
    expect(createCsv(
      ['name'],
      [['Product "A"']],
    )).toBe('"name"' + crlf + '"Product ""A"""')
  })

  it('preserves line breaks inside quoted cells', () => {
    const value = 'First' + crlf + 'Second'

    expect(createCsv(
      ['description'],
      [[value]],
    )).toBe('"description"' + crlf + '"' + value + '"')
  })

  it('preserves numeric decimals and negative values', () => {
    expect(createCsv(
      ['area', 'change'],
      [[125.75, -9.1]],
    )).toBe('"area","change"' + crlf + '"125.75","-9.1"')
  })

  it('preserves boolean values', () => {
    expect(createCsv(
      ['complete'],
      [[true], [false]],
    )).toBe('"complete"' + crlf + '"true"' + crlf + '"false"')
  })

  it.each([
    '=1+1',
    '+1+1',
    '-1+1',
    '@SUM(1,2)',
    ' =1+1',
    String.fromCharCode(9) + '=1+1',
    String.fromCharCode(13) + '=1+1',
    String.fromCharCode(10) + '=1+1',
    String.fromCharCode(0xFEFF) + '=1+1',
  ])('neutralizes formula-like text %s', (value) => {
    expect(createCsv(
      ['value'],
      [[value]],
    )).toBe('"value"' + crlf + '"' + "'" + value + '"')
  })

  it('distinguishes negative numbers from formula-like strings', () => {
    expect(createCsv(
      ['numeric', 'text'],
      [[-10, '-10']],
    )).toBe('"numeric","text"' + crlf + '"-10","' + "'" + '-10"')
  })

  it.each([
    '＝1+1',
    '＋1+1',
    '－1+1',
    '＠SUM(1,2)',
    '  ＝1+1',
    String.fromCharCode(0xFEFF) + '＋1+1',
    String.fromCharCode(9) + 'Text',
    String.fromCharCode(13) + 'Text',
    String.fromCharCode(10) + 'Text',
    ' ' + String.fromCharCode(9) + 'Text',
  ])('neutralizes additional unsafe prefixes %s', (value) => {
    expect(createCsv(
      ['value'],
      [[value]],
    )).toBe('"value"' + crlf + '"' + "'" + value + '"')
  })

  it('neutralizes formula-like headers', () => {
    expect(createCsv(['=1+1'], []))
      .toBe('"' + "'" + '=1+1"')
  })

  it('contains separator and quote injection in one cell', () => {
    const value = 'Text",=1+1'

    expect(createCsv(
      ['name', 'value'],
      [[value, 100]],
    )).toBe(
      '"name","value"' + crlf + '"Text"",=1+1","100"',
    )
  })

  it('contains semicolon and quote injection in one cell', () => {
    const value = 'Text";=1+1'

    expect(createCsv(
      ['value'],
      [[value]],
    )).toBe('"value"' + crlf + '"Text"";=1+1"')
  })

  it('preserves safe text containing formula characters', () => {
    expect(createCsv(
      ['name'],
      [['A+B'], ['A-B'], ['A@B'], ['A=B']],
    )).toBe([
      '"name"',
      '"A+B"',
      '"A-B"',
      '"A@B"',
      '"A=B"',
    ].join(crlf))
  })

  it('supports header-only exports', () => {
    expect(createCsv(['year', 'value'], []))
      .toBe('"year","value"')
  })

  it('rejects empty headers', () => {
    expect(() => createCsv([], []))
      .toThrow('CSV headers cannot be empty')
  })

  it('rejects rows with missing columns', () => {
    expect(() => createCsv(
      ['a', 'b'],
      [[1]],
    )).toThrow('CSV column count mismatch')
  })

  it('rejects rows with extra columns', () => {
    expect(() => createCsv(
      ['a'],
      [[1, 2]],
    )).toThrow('CSV column count mismatch')
  })
})
