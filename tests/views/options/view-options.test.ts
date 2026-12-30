import { beforeAll, describe, expect, it } from 'bun:test'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { parse as parseYaml } from 'yaml'
import { z } from 'zod'
import { buildBaseSchema, formatBaseSchema } from '../../../scripts/base-schema'
import { REGISTERED_CHART_VIEW_TYPES } from '../../../src/charts/registered-views'
import { initializeI18n } from '../../../src/lang/i18n'
import { makeViewControls, VIEW_OPTIONS } from '../../../src/views/options/view-options'

const REPO_ROOT = path.resolve(import.meta.dir, '../../..')
const VAULT_DIR = path.join(REPO_ROOT, 'bases-chartkit-example-vault')

const PublishedSchema = z.object({
  properties: z.object({
    views: z.object({
      items: z.object({
        allOf: z.array(
          z.object({
            if: z.object({ properties: z.object({ type: z.object({ const: z.string() }) }) }),
            then: z.record(z.string(), z.unknown()),
          }),
        ),
      }),
    }),
  }),
  definitions: z.record(z.string(), z.unknown()),
})

const BaseFile = z.object({
  views: z.array(z.looseObject({ type: z.string(), name: z.string() })),
})

/** The published rules of each view type, as schemas that can examine a view. */
function readPublishedRules(): ReadonlyMap<string, z.ZodType> {
  const { properties, definitions } = PublishedSchema.parse(buildBaseSchema())
  return new Map(
    properties.views.items.allOf.map(rule => [
      rule.if.properties.type.const,
      z.fromJSONSchema({ type: 'object', ...rule.then, definitions }, { defaultTarget: 'draft-7' }),
    ]),
  )
}

beforeAll(async () => {
  await initializeI18n()
})

describe('the published schema of the view options', () => {
  it('agrees with the option definitions', () => {
    const schema = fs.readFileSync(
      path.join(REPO_ROOT, 'docs/base-chart-views.schema.json'),
      'utf8',
    )
    expect(schema, 'run "bun run schema:generate"').toBe(formatBaseSchema())
  })

  it('accepts each view of the example vault', () => {
    const rules = readPublishedRules()
    const files = fs
      .readdirSync(VAULT_DIR, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.base'))
    const views = files.flatMap(file =>
      BaseFile.parse(parseYaml(fs.readFileSync(path.join(VAULT_DIR, file), 'utf8'))).views.flatMap(
        view => (rules.has(view.type) ? [{ file, view }] : []),
      ),
    )
    expect(new Set(views.map(({ view }) => view.type)).size).toBe(rules.size)

    const problems = views.flatMap(({ file, view }) => {
      const result = rules.get(view.type)?.safeParse(view)
      return result?.error ? [`${file} (${view.name}): ${z.prettifyError(result.error)}`] : []
    })
    expect(problems).toEqual([])
  })

  it.each([
    ['a missing required property', { yAxisProp: 'note.Amount' }],
    ['a property without a prefix', { xAxisProp: 'Category', yAxisProp: 'note.Amount' }],
    [
      'an unknown legend position',
      { xAxisProp: 'note.Category', yAxisProp: 'note.Amount', legendPosition: 'middle' },
    ],
    [
      'text that is not a number',
      { xAxisProp: 'note.Category', yAxisProp: 'note.Amount', xAxisLabelRotate: 'steep' },
    ],
  ])('rejects %s', (_problem, view) => {
    expect(readPublishedRules().get('bar-chart')?.safeParse(view).success).toBe(false)
  })

  it.each([
    [
      'a transform with an unknown method',
      { type: 'chartkit:regression', config: { x: 'note.A', y: 'note.B', method: 'cubic' } },
      false,
    ],
    ['a transform without its settings', { type: 'chartkit:hexbin' }, false],
    ['an unknown transform of the plugin', { type: 'chartkit:unknown' }, false],
    [
      'a transform with correct settings',
      { type: 'chartkit:histogram', config: { value: 'note.A', binWidth: 5 } },
      true,
    ],
    ['a transform of ECharts', { type: 'sort', config: { dimension: 'note.A' } }, true],
  ])('examines %s', (_case, transform, isCorrect) => {
    const view = { echartsOption: { dataset: [{ id: 'bases' }, { transform }] } }
    expect(readPublishedRules().get('echarts')?.safeParse(view).success).toBe(isCorrect)
  })

  it.each([
    [{ renderItem: 'chartkit:errorBar' }, true],
    [{ renderItem: 'chartkit:hexagon' }, false],
    [{ renderItem: 'chartkit:rect', itemPayload: { bandWidth: 3 } }, false],
    [{ type: 'bar' }, true],
  ])('examines the series %p', (series, isCorrect) => {
    const view = { echartsOption: { series: [series] } }
    expect(readPublishedRules().get('echarts')?.safeParse(view).success).toBe(isCorrect)
  })
})

describe('makeViewControls', () => {
  it.each([...REGISTERED_CHART_VIEW_TYPES])('gives each option of %s a different key', type => {
    const keys = VIEW_OPTIONS[type].map(({ key }) => key)
    expect(keys).toEqual([...new Set(keys)])
  })

  it('gives each option a control with the same key and a text', () => {
    const problems = REGISTERED_CHART_VIEW_TYPES.flatMap(type =>
      VIEW_OPTIONS[type]
        .map(option => ({ key: option.key, control: option.toControl() }))
        .filter(({ key, control }) => control.key !== key || !control.displayName)
        .map(({ key }) => `${type}: ${key}`),
    )
    expect(problems).toEqual([])
  })

  it('adds the custom themes to the theme list only', () => {
    const dropdowns = makeViewControls('bar-chart', ['Nord']).flatMap(control =>
      control.type === 'dropdown' ? [[control.key, Object.keys(control.options)] as const] : [],
    )
    expect(dropdowns.filter(([, names]) => names.includes('Nord'))).toEqual([
      ['theme', ['default', 'Nord']],
    ])
  })
})
