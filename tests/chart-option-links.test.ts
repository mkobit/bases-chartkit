import { describe, expect, test } from 'bun:test'
import { prepareChartTheme } from '../src/charts/safe-option'

const keepMarkup = (markup: string): string => markup

describe('Chart option links', () => {
  test('permits web and Obsidian links in titles', () => {
    const title = [
      { link: 'http://example.com', sublink: 'obsidian://open?vault=Notes' },
      { link: 'https://example.com' },
      { link: 'ftp://example.com', sublink: 'notes/today.md' },
    ]

    expect(prepareChartTheme({ title }, keepMarkup)).toEqual({
      title: [
        { link: 'http://example.com', sublink: 'obsidian://open?vault=Notes' },
        { link: 'https://example.com' },
        {},
      ],
    })
  })

  test('filters links in tree series, their levels, and their nested items', () => {
    const option = {
      baseOption: {
        series: [
          {
            type: 'sunburst',
            link: 'ftp://example.com',
            levels: [{ link: 'mailto:help@example.com' }],
            data: [
              { name: 'Parent', link: 'https://example.com', children: [{ link: './child' }] },
            ],
          },
        ],
      },
      options: [{ series: { type: 'treemap', data: [{ link: 'mailto:help@example.com' }] } }],
      media: [{ option: { series: { data: [{ link: 'ftp://example.com' }] } } }],
    }

    expect(prepareChartTheme(option, keepMarkup)).toEqual({
      baseOption: {
        series: [
          {
            type: 'sunburst',
            levels: [{}],
            data: [{ name: 'Parent', link: 'https://example.com', children: [{}] }],
          },
        ],
      },
      options: [{ series: { type: 'treemap', data: [{}] } }],
      media: [{ option: { series: { data: [{}] } } }],
    })
  })

  test('keeps dataset columns and other series data', () => {
    const source = [{ title: 'One', link: 'Today' }]
    const option = { dataset: { source }, series: { type: 'bar', data: source } }

    const result = prepareChartTheme(option, keepMarkup)
    expect(result).toBe(option)
  })
})
