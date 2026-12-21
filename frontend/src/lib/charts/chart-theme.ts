import type { ChartOption } from './echarts'

export const chartColors = {
  production: '#34775B',
  secondary: '#437FA7',
  positive: '#34775B',
  negative: '#BB7955',
  highlight: '#DDB64C',
  neutral: '#818B94',
  text: '#202D29',
  muted: '#53645C',
  border: '#DEE4DE',
  surface: '#FFFFFF',
} as const

export const baseChartOption: ChartOption = {
  backgroundColor: 'transparent',

  color: [
    chartColors.production,
    chartColors.secondary,
    chartColors.highlight,
    chartColors.negative,
    chartColors.neutral,
  ],

  textStyle: {
    fontFamily: 'IBM Plex Sans, sans-serif',
    fontSize: 12,
    color: chartColors.text,
  },

  animationDuration: 450,
  animationDurationUpdate: 250,
  animationEasing: 'cubicOut',

  aria: {
    enabled: true,
    decal: {
      show: true,
    },
  },

  tooltip: {
    trigger: 'axis',
    renderMode: 'richText',
    confine: true,
    backgroundColor: chartColors.surface,
    borderColor: chartColors.border,
    textStyle: {
      color: chartColors.text,
      fontSize: 12,
    },
  },
}
