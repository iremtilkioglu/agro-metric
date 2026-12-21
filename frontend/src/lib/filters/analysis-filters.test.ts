import { describe, expect, it } from 'vitest'
import {
  getAnalysisFilterKey,
  resolveAnalysisFilters,
  writeAnalysisFilters,
  updateAnalysisFilters,
} from './analysis-filters'
import type { AnalysisMetadata } from './analysis-filters'
import {
  resolveProductionAnalysisPeriod,
  writeProductionAnalysisPeriod,
} from './production-analysis-filters'
import {
  resolveLandAnalysisFilters,
  writeLandAnalysisFilters,
} from './land-analysis-filters'

const metadata: AnalysisMetadata = {
  categories: [
    { category_code: 'cereals', category_name: 'Cereals' },
    { category_code: 'fruits', category_name: 'Fruits' },
    { category_code: 'vegetables', category_name: 'Vegetables' },
    { category_code: 'empty', category_name: 'Empty' },
  ],
  crops: [
    {
      crop_code: 'wheat',
      crop_name: 'Wheat',
      category_code: 'cereals',
      category_name: 'Cereals',
    },
    {
      crop_code: 'pear',
      crop_name: 'Armut',
      category_code: 'fruits',
      category_name: 'Fruits',
    },
    {
      crop_code: 'apple',
      crop_name: 'Apple',
      category_code: 'fruits',
      category_name: 'Fruits',
    },
    {
      crop_code: 'tomato',
      crop_name: 'Tomato',
      category_code: 'vegetables',
      category_name: 'Vegetables',
    },
  ],
  years: [2025, 2016, 2020, 2021, 2025],
  provinces: [
    { province_code: '01', province_name: 'Adana' },
    { province_code: '06', province_name: 'Ankara' },
    { province_code: '35', province_name: 'Izmir' },
  ],
}

const params = (value = '') => new URLSearchParams(value)

describe('resolveAnalysisFilters', () => {
  it('selects valid default filters', () => {
    expect(resolveAnalysisFilters(params(), metadata))
      .toEqual({
        category: 'cereals',
        crop: 'wheat',
        year: 2025,
        province: null,
      })
  })

  it('uses pear as the default analytical crop', () => {
    expect(resolveAnalysisFilters(
      params(), metadata, 'explorer',
    )).toEqual({
      category: 'fruits',
      crop: 'pear',
      year: 2025,
      province: null,
    })
  })

  it('preserves valid URL selections', () => {
    expect(resolveAnalysisFilters(
      params('category=fruits&crop=apple&year=2020&province=01'),
      metadata,
    )).toEqual({
      category: 'fruits',
      crop: 'apple',
      year: 2020,
      province: '01',
    })
  })

  it('infers category from a valid crop', () => {
    const result = resolveAnalysisFilters(
      params('crop=tomato'),
      metadata,
    )

    expect(result.category).toBe('vegetables')
    expect(result.crop).toBe('tomato')
  })

  it('recovers from an invalid category', () => {
    const result = resolveAnalysisFilters(
      params('category=unknown&crop=apple'),
      metadata,
    )

    expect(result.category).toBe('fruits')
    expect(result.crop).toBe('apple')
  })

  it('recovers from an invalid crop', () => {
    const result = resolveAnalysisFilters(
      params('category=fruits&crop=unknown'),
      metadata,
    )

    expect(result.crop).toBe('pear')
  })

  it('resolves incompatible category and crop', () => {
    const result = resolveAnalysisFilters(
      params('category=cereals&crop=apple'),
      metadata,
    )

    expect(result.category).toBe('cereals')
    expect(result.crop).toBe('wheat')
  })

  it('excludes categories without crops', () => {
    const result = resolveAnalysisFilters(
      params('category=empty'),
      metadata,
    )

    expect(result.category).toBe('cereals')
    expect(result.crop).toBe('wheat')
  })

  it.each([
    '1900', '2030', '2020.5', '2e3',
    'abc', '02020', '2020abc', '',
  ])('rejects invalid year %s', (year) => {
    expect(resolveAnalysisFilters(
      params(`year=${year}`),
      metadata,
    ).year).toBe(2025)
  })

  it.each(['1', '6', '99', 'abc', ''])(
    'rejects invalid province code %s',
    (province) => {
      expect(resolveAnalysisFilters(
        params(`province=${province}`),
        metadata,
      ).province).toBeNull()
    },
  )

  it('keeps independent analytical scopes isolated', () => {
    const query = params(
      'crop=wheat&year=2020&mapCrop=apple&mapYear=2021',
    )

    const production = resolveAnalysisFilters(
      query, metadata, 'production',
    )

    const map = resolveAnalysisFilters(
      query, metadata, 'map',
    )

    expect(production.crop).toBe('wheat')
    expect(production.year).toBe(2020)
    expect(map.crop).toBe('apple')
    expect(map.year).toBe(2021)
  })

  it('handles unavailable metadata', () => {
    expect(resolveAnalysisFilters(params(), {
      categories: [],
      crops: [],
      years: [],
      provinces: [],
    })).toEqual({
      category: null,
      crop: null,
      year: null,
      province: null,
    })
  })

  it('ignores invalid metadata years', () => {
    const result = resolveAnalysisFilters(params(), {
      ...metadata,
      years: [2020, NaN, Infinity, 2021.5],
    })

    expect(result.year).toBe(2020)
  })
})

describe('writeAnalysisFilters', () => {
  const filters = {
    category: 'fruits',
    crop: 'apple',
    year: 2020,
    province: '01',
  }

  it('generates scope-specific parameter names', () => {
    expect(getAnalysisFilterKey('crop', 'production'))
      .toBe('crop')

    expect(getAnalysisFilterKey('crop', 'explorer'))
      .toBe('explorerCrop')

    expect(getAnalysisFilterKey('province', 'productionAnalysis'))
      .toBe('productionAnalysisProvince')
  })

  it('preserves filters through a URL round trip', () => {
    const query = writeAnalysisFilters(
      params(), filters, 'map',
    )

    expect(resolveAnalysisFilters(
      query, metadata, 'map',
    )).toEqual(filters)
  })

  it('preserves unrelated parameters without mutating input', () => {
    const original = params('mapYear=2025&custom=value')
    const next = writeAnalysisFilters(original, filters)

    expect(next.get('mapYear')).toBe('2025')
    expect(next.get('custom')).toBe('value')
    expect(next.get('province')).toBe('01')
    expect(original.has('province')).toBe(false)
  })

  it('removes null filter parameters', () => {
    const next = writeAnalysisFilters(
      params('province=35&year=2020&custom=value'),
      { ...filters, province: null, year: null },
    )

    expect(next.has('province')).toBe(false)
    expect(next.has('year')).toBe(false)
    expect(next.get('custom')).toBe('value')
  })

  it('removes duplicate owned parameters', () => {
    const next = writeAnalysisFilters(
      params('crop=wheat&crop=pear'),
      filters,
    )

    expect(next.getAll('crop')).toEqual(['apple'])
  })

  it('omits the single-year filter for trend analysis', () => {
    const next = writeAnalysisFilters(
      params('trendYear=2025'),
      filters,
      'trend',
    )

    expect(next.has('trendYear')).toBe(false)
  })

  it('omits the single-year filter for production analysis', () => {
    const next = writeAnalysisFilters(
      params('productionAnalysisYear=2025'),
      filters,
      'productionAnalysis',
    )

    expect(next.has('productionAnalysisYear')).toBe(false)
  })

  it('omits province filters for national ranking', () => {
    const next = writeAnalysisFilters(
      params('rankingProvince=35'),
      filters,
      'ranking',
    )

    expect(next.has('rankingProvince')).toBe(false)
  })
})

describe('updateAnalysisFilters', () => {
  const current = {
    category: 'fruits',
    crop: 'apple',
    year: 2020,
    province: '35',
  }

  it('selects a compatible crop after category change', () => {
    const result = updateAnalysisFilters(
      current,
      { category: 'vegetables' },
      metadata,
    )

    expect(result.category).toBe('vegetables')
    expect(result.crop).toBe('tomato')
    expect(result.year).toBe(2020)
    expect(result.province).toBe('35')
  })

  it('supports an explicit category and crop change', () => {
    const result = updateAnalysisFilters(
      current,
      { category: 'cereals', crop: 'wheat' },
      metadata,
    )

    expect(result.category).toBe('cereals')
    expect(result.crop).toBe('wheat')
  })

  it('updates a single filter without losing other selections', () => {
    expect(updateAnalysisFilters(
      current,
      { year: 2021 },
      metadata,
    )).toEqual({ ...current, year: 2021 })
  })

  it('validates invalid updates', () => {
    const result = updateAnalysisFilters(
      current,
      { year: 1900, province: '99' },
      metadata,
    )

    expect(result.year).toBe(2025)
    expect(result.province).toBeNull()
  })
})

describe('production analysis period', () => {
  const resolve = (query = '', primary = 'pear') =>
    resolveProductionAnalysisPeriod(
      params(query),
      metadata.years,
      metadata.crops,
      primary,
    )

  it('defaults to the full available period', () => {
    expect(resolve()).toEqual({
      yearStart: 2016,
      yearEnd: 2025,
      comparisonCrop: null,
    })
  })

  it('preserves valid period and comparison selections', () => {
    expect(resolve(
      'productionAnalysisYearStart=2020'
      + '&productionAnalysisYearEnd=2021'
      + '&productionAnalysisComparisonCrop=apple',
    )).toEqual({
      yearStart: 2020,
      yearEnd: 2021,
      comparisonCrop: 'apple',
    })
  })

  it('corrects inverted periods', () => {
    expect(resolve(
      'productionAnalysisYearStart=2025'
      + '&productionAnalysisYearEnd=2016',
    )).toEqual({
      yearStart: 2016,
      yearEnd: 2025,
      comparisonCrop: null,
    })
  })

  it('supports a single-year period', () => {
    const result = resolve(
      'productionAnalysisYearStart=2020'
      + '&productionAnalysisYearEnd=2020',
    )

    expect(result.yearStart).toBe(2020)
    expect(result.yearEnd).toBe(2020)
  })

  it('rejects invalid years', () => {
    const result = resolve(
      'productionAnalysisYearStart=abc'
      + '&productionAnalysisYearEnd=2030',
    )

    expect(result.yearStart).toBe(2016)
    expect(result.yearEnd).toBe(2025)
  })

  it.each(['pear', 'unknown', ''])(
    'rejects invalid comparison crop %s',
    (crop) => {
      expect(resolve(
        `productionAnalysisComparisonCrop=${crop}`,
      ).comparisonCrop).toBeNull()
    },
  )

  it('handles unavailable years and crops', () => {
    expect(resolveProductionAnalysisPeriod(
      params(), [], [], null,
    )).toEqual({
      yearStart: null,
      yearEnd: null,
      comparisonCrop: null,
    })
  })

  it('preserves the period through a URL round trip', () => {
    const period = {
      yearStart: 2020,
      yearEnd: 2025,
      comparisonCrop: 'apple',
    }

    const original = params('landUnit=da')
    const next = writeProductionAnalysisPeriod(original, period)

    expect(resolve(next.toString())).toEqual(period)
    expect(next.get('landUnit')).toBe('da')
    expect(original.has('productionAnalysisYearStart'))
      .toBe(false)
  })

  it('removes cleared comparison parameters', () => {
    const next = writeProductionAnalysisPeriod(
      params('productionAnalysisComparisonCrop=apple'),
      {
        yearStart: null,
        yearEnd: null,
        comparisonCrop: null,
      },
    )

    expect(next.has('productionAnalysisComparisonCrop'))
      .toBe(false)
  })
})

describe('land analysis filters', () => {
  const resolve = (query = '') =>
    resolveLandAnalysisFilters(
      params(query),
      metadata.years,
      metadata.provinces,
    )

  it('defaults to national coverage and hectares', () => {
    expect(resolve()).toEqual({
      province: null,
      comparisonProvince: null,
      yearStart: 2016,
      yearEnd: 2025,
      unit: 'ha',
    })
  })

  it('preserves valid province, period and unit selections', () => {
    expect(resolve(
      'landProvince=01&landComparisonProvince=35'
      + '&landYearStart=2020&landYearEnd=2021&landUnit=da',
    )).toEqual({
      province: '01',
      comparisonProvince: '35',
      yearStart: 2020,
      yearEnd: 2021,
      unit: 'da',
    })
  })

  it('supports national and provincial comparison', () => {
    const result = resolve('landComparisonProvince=35')

    expect(result.province).toBeNull()
    expect(result.comparisonProvince).toBe('35')
  })

  it('rejects comparison with the same province', () => {
    expect(resolve(
      'landProvince=35&landComparisonProvince=35',
    ).comparisonProvince).toBeNull()
  })

  it('rejects invalid province codes', () => {
    const result = resolve(
      'landProvince=1&landComparisonProvince=99',
    )

    expect(result.province).toBeNull()
    expect(result.comparisonProvince).toBeNull()
  })

  it('corrects inverted periods', () => {
    const result = resolve(
      'landYearStart=2025&landYearEnd=2016',
    )

    expect(result.yearStart).toBe(2016)
    expect(result.yearEnd).toBe(2025)
  })

  it('supports a single-year period', () => {
    const result = resolve(
      'landYearStart=2020&landYearEnd=2020',
    )

    expect(result.yearStart).toBe(2020)
    expect(result.yearEnd).toBe(2020)
  })

  it('rejects invalid years', () => {
    const result = resolve(
      'landYearStart=1900&landYearEnd=abc',
    )

    expect(result.yearStart).toBe(2016)
    expect(result.yearEnd).toBe(2025)
  })

  it.each(['km2', 'm2', 'DA', 'unknown', ''])(
    'defaults invalid unit %s to hectares',
    (unit) => {
      expect(resolve(`landUnit=${unit}`).unit).toBe('ha')
    },
  )

  it('handles unavailable metadata', () => {
    expect(resolveLandAnalysisFilters(
      params(), [], [],
    )).toEqual({
      province: null,
      comparisonProvince: null,
      yearStart: null,
      yearEnd: null,
      unit: 'ha',
    })
  })

  it('preserves filters through a URL round trip', () => {
    const filters = {
      province: '01',
      comparisonProvince: '35',
      yearStart: 2020,
      yearEnd: 2025,
      unit: 'da' as const,
    }

    const original = params('mapYear=2021')
    const next = writeLandAnalysisFilters(original, filters)

    expect(resolve(next.toString())).toEqual(filters)
    expect(next.get('mapYear')).toBe('2021')
    expect(original.has('landProvince')).toBe(false)
  })

  it('clears owned parameters without removing other filters', () => {
    const next = writeLandAnalysisFilters(
      params(
        'landProvince=35&landComparisonProvince=01'
        + '&landYearStart=2020&landYearEnd=2025&mapYear=2021',
      ),
      {
        province: null,
        comparisonProvince: null,
        yearStart: null,
        yearEnd: null,
        unit: 'ha',
      },
    )

    expect(next.has('landProvince')).toBe(false)
    expect(next.has('landComparisonProvince')).toBe(false)
    expect(next.has('landYearStart')).toBe(false)
    expect(next.has('landYearEnd')).toBe(false)
    expect(next.get('landUnit')).toBe('ha')
    expect(next.get('mapYear')).toBe('2021')
  })
})
