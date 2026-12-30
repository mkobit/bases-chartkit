import { describe, it, expect } from 'bun:test'
import {
  getAxisLabelOverlapOptions,
  MANY_CATEGORIES_THRESHOLD,
} from '../src/charts/transformers/axis-labels'
import {
  safeToString,
  isRecord,
  getNestedValue,
  extractFilePath,
  extractRowMetadata,
} from '../src/charts/transformers/bases-values'
import { parseDateToEpochMs } from '../src/charts/transformers/dates'
import { getLegendOption, TOP_LEGEND_WITH_SUBTITLE_OFFSET } from '../src/charts/transformers/legend'
import { extractTargetFilePath } from '../src/charts/interactivity'
import { asTooltipFormatter } from '../src/charts/transformers/tooltip'
import { formatCompactVisualMapLabel } from '../src/charts/transformers/visual-map'
import type { BaseTransformerOptions } from '../src/charts/transformers/base'

// Narrow a plain object to BaseTransformerOptions with a runtime guard so a
// deliberately malformed legendPosition can reach getLegendOption without a
// cast (its parameter type only permits the valid position literals).
function isBaseTransformerOptions(value: unknown): value is BaseTransformerOptions {
  return typeof value === 'object' && value !== null
}

describe('Transformer Modules', () => {
  describe('safeToString', () => {
    it('should handle strings natively', () => {
      expect(safeToString('hello')).toBe('hello')
      expect(safeToString('')).toBe('')
    })

    it('should handle numbers and booleans', () => {
      expect(safeToString(42)).toBe('42')
      expect(safeToString(0)).toBe('0')
      expect(safeToString(true)).toBe('true')
      expect(safeToString(false)).toBe('false')
    })

    it('should handle null and undefined', () => {
      expect(safeToString(null)).toBe('')
      expect(safeToString(undefined)).toBe('')
    })

    it('should JSON stringify objects and arrays', () => {
      expect(safeToString({ a: 1 })).toBe('{"a":1}')
      expect(safeToString([1, 2, 3])).toBe('[1,2,3]')
    })

    it('should defer to toString() for Obsidian Value wrappers instead of dumping their shape', () => {
      // Mimics the object BasesNote#get() actually returns (verified live via
      // CDP): a `Value` instance with a `renderTo` DOM-painting method and a
      // `toString()` that formats correctly, e.g. { icon, data: 3503 } -> '3503'
      // and { icon, date: Date, time: false } -> '2023-01-29'. Without this,
      // safeToString JSON.stringifies the wrapper's internal shape verbatim.
      const numberValue = {
        icon: 'lucide-binary',
        data: 3503,
        renderTo: () => undefined,
        toString: () => '3503',
      }
      const dateValue = {
        icon: 'lucide-calendar',
        date: Temporal.PlainDate.from('2023-01-29'),
        time: false,
        renderTo: () => undefined,
        toString: () => '2023-01-29',
      }
      expect(safeToString(numberValue)).toBe('3503')
      expect(safeToString(dateValue)).toBe('2023-01-29')
    })
  })

  describe('isRecord', () => {
    it('should return true for objects', () => {
      expect(isRecord({})).toBe(true)
      expect(isRecord({ a: 1 })).toBe(true)
    })

    it('should return true for arrays', () => {
      // typeof [] === 'object'
      expect(isRecord([])).toBe(true)
      expect(isRecord([1, 2, 3])).toBe(true)
    })

    it('should return false for null and undefined', () => {
      expect(isRecord(null)).toBe(false)
      expect(isRecord(undefined)).toBe(false)
    })

    it('should return false for scalar values', () => {
      expect(isRecord(42)).toBe(false)
      expect(isRecord('hello')).toBe(false)
      expect(isRecord(true)).toBe(false)
    })
  })

  describe('getNestedValue', () => {
    const obj = {
      a: {
        b: {
          c: 42,
        },
      },
      x: null,
      y: [1, 2, 3],
    }

    it('should retrieve deeply nested values', () => {
      expect(getNestedValue(obj, 'a')).toEqual({ b: { c: 42 } })
      expect(getNestedValue(obj, 'a.b')).toEqual({ c: 42 })
      expect(getNestedValue(obj, 'a.b.c')).toBe(42)
    })

    it('should return undefined for missing paths', () => {
      expect(getNestedValue(obj, 'z')).toBeUndefined()
      expect(getNestedValue(obj, 'a.z')).toBeUndefined()
      expect(getNestedValue(obj, 'a.b.z')).toBeUndefined()
      expect(getNestedValue(obj, 'a.b.c.d')).toBeUndefined()
    })

    it('should return undefined when encountering non-record intermediate values', () => {
      expect(getNestedValue(obj, 'x.y')).toBeUndefined()
    })

    it('should handle array paths correctly', () => {
      expect(getNestedValue(obj, 'y.0')).toBe(1)
      expect(getNestedValue(obj, 'y.1')).toBe(2)
      expect(getNestedValue(obj, 'y.3')).toBeUndefined()
    })

    it('should return undefined for non-object inputs', () => {
      expect(getNestedValue(null, 'a')).toBeUndefined()
      expect(getNestedValue(undefined, 'a')).toBeUndefined()
      expect(getNestedValue('string', 'a')).toBeUndefined()
      expect(getNestedValue(42, 'a')).toBeUndefined()
    })

    it('should fall back to a .get(key) accessor for class-instance fields like BasesNote', () => {
      // Mimics Obsidian's BasesNote: properties are accessed via .get(key),
      // not direct field access. Reproduces the empty-chart bug from
      // Sales-Dashboard.base where item.note.Date returned undefined.
      const basesNote = {
        get(key: string): unknown {
          return key === 'Date' ? '2023-01-01' : key === 'Revenue' ? 1335 : undefined
        },
      }
      const item = { note: basesNote }
      expect(getNestedValue(item, 'note.Date')).toBe('2023-01-01')
      expect(getNestedValue(item, 'note.Revenue')).toBe(1335)
      expect(getNestedValue(item, 'note.Missing')).toBeUndefined()
    })

    it('should prefer direct property access over the .get accessor', () => {
      // If both forms exist, direct wins — preserves backward compat.
      const obj = {
        wrapper: {
          inline: 'direct',
          get(_key: string): unknown {
            return 'via-get'
          },
        },
      }
      expect(getNestedValue(obj, 'wrapper.inline')).toBe('direct')
    })

    it('should resolve formula.* ids through the entry getValue(propertyId) evaluator', () => {
      // Mimics a Bases entry: formula results aren't dot-walkable fields --
      // only getValue('formula.<name>') evaluates and returns them (bck-g79).
      const entry = {
        getValue(id: string): unknown {
          return id === 'formula.FormattedDate' ? 'January 01, 2024' : null
        },
      }
      expect(getNestedValue(entry, 'formula.FormattedDate')).toBe('January 01, 2024')
    })

    it('should resolve file.* ids through the entry getValue(propertyId) evaluator when available', () => {
      // Mimics a Bases entry: file properties (size, ctime, mtime, folder)
      // live in TFile stats/parents and are resolved via getValue (bck-g79).
      const entry = {
        getValue(id: string): unknown {
          if (id === 'file.size') {
            return 2048
          }
          if (id === 'file.name') {
            return 'Report.md'
          }
          return null
        },
      }
      expect(getNestedValue(entry, 'file.size')).toBe(2048)
      expect(getNestedValue(entry, 'file.name')).toBe('Report.md')
    })

    it('should not use getValue for note.* ids, preserving the direct-access path', () => {
      // note.* must keep dot-walking so absent-prop handling is unchanged; the
      // flag proves getValue isn't consulted for a note.* id.
      let getValueCalled = false
      const entry = {
        note: {
          get(key: string): unknown {
            return key === 'Date' ? '2024-01-01' : undefined
          },
        },
        getValue(_id: string): unknown {
          getValueCalled = true
          return 'via-getValue'
        },
      }
      expect(getNestedValue(entry, 'note.Date')).toBe('2024-01-01')
      expect(getValueCalled).toBe(false)
    })

    it('should resolve literal dotted keys on plain objects and mixed nested paths', () => {
      const dotted = {
        'simple': 'top',
        'a.b': 1,
        'nested': {
          'c.d': 2,
        },
        'e.f': {
          g: 3,
        },
        'note.foo.bar': 'flattened',
      }
      expect(getNestedValue(dotted, 'simple')).toBe('top')
      expect(getNestedValue(dotted, 'a.b')).toBe(1)
      expect(getNestedValue(dotted, 'nested.c.d')).toBe(2)
      expect(getNestedValue(dotted, 'e.f.g')).toBe(3)
      expect(getNestedValue(dotted, 'note.foo.bar')).toBe('flattened')
    })

    it('should prefer a literal dotted key over nested traversal when both exist', () => {
      const both = {
        'a.b': 'literal',
        'a': {
          b: 'nested',
        },
      }
      expect(getNestedValue(both, 'a.b')).toBe('literal')
    })

    it('should resolve literal dotted keys on .get()-backed notes', () => {
      const basesNote = {
        get(key: string): unknown {
          if (key === 'foo.bar') {
            return 'dotted-note-value'
          }
          if (key === 'a.b.c') {
            return 99
          }
          if (key === 'Title') {
            return 'Simple Title'
          }
          return undefined
        },
      }
      const item = { note: basesNote }
      expect(getNestedValue(basesNote, 'foo.bar')).toBe('dotted-note-value')
      expect(getNestedValue(basesNote, 'Title')).toBe('Simple Title')
      expect(getNestedValue(item, 'note.foo.bar')).toBe('dotted-note-value')
      expect(getNestedValue(item, 'note.a.b.c')).toBe(99)
      expect(getNestedValue(item, 'note.missing.dotted')).toBeUndefined()
    })

    it('should resolve note.*, formula.*, and file.* dotted ids via getValue on BasesEntry objects', () => {
      const values: Record<string, unknown> = {
        'note.Date': '2024-05-01',
        'note.foo.bar': 'dotted-frontmatter',
        'formula.rate.pct': 0.42,
        'file.custom.ext': 'md',
      }
      const entry = {
        getValue(id: string): unknown {
          return id in values ? values[id] : null
        },
      }
      expect(getNestedValue(entry, 'note.Date')).toBe('2024-05-01')
      expect(getNestedValue(entry, 'note.foo.bar')).toBe('dotted-frontmatter')
      expect(getNestedValue(entry, 'formula.rate.pct')).toBe(0.42)
      expect(getNestedValue(entry, 'file.custom.ext')).toBe('md')
      expect(getNestedValue(entry, 'note.absent.key')).toBeNull()
    })
  })

  describe('getLegendOption', () => {
    it('should return undefined if legend is false or missing', () => {
      expect(getLegendOption()).toBeUndefined()
      expect(getLegendOption({})).toBeUndefined()
      expect(getLegendOption({ legend: false })).toBeUndefined()
    })

    it('should return a legend option when legend is true', () => {
      const result = getLegendOption({ legend: true })
      expect(result).toBeDefined()
      if (result) {
        expect(result.type).toBe('scroll')
        expect(result.top).toBe(0)
        expect(result.left).toBe('center')
        expect(result.orient).toBe('horizontal')
      }
    })

    describe('compact mode logic', () => {
      it('should default to bottom if isMobile is true', () => {
        const result = getLegendOption({ legend: true, isMobile: true })
        expect(result).toBeDefined()
        if (result) {
          expect(result.bottom).toBe(0)
          expect(result.left).toBe('center')
          expect(result.orient).toBe('horizontal')
        }
      })

      it('should default to bottom if containerWidth < 600', () => {
        const result = getLegendOption({ legend: true, containerWidth: 500 })
        expect(result).toBeDefined()
        if (result) {
          expect(result.bottom).toBe(0)
          expect(result.left).toBe('center')
          expect(result.orient).toBe('horizontal')
        }
      })

      it('should default to top if containerWidth >= 600', () => {
        const result = getLegendOption({ legend: true, containerWidth: 800 })
        expect(result).toBeDefined()
        if (result) {
          expect(result.top).toBe(0)
          expect(result.left).toBe('center')
          expect(result.orient).toBe('horizontal')
        }
      })
    })

    describe('user-specified position and orientation', () => {
      it('should use user-specified position and deduce orientation (left)', () => {
        const result = getLegendOption({ legend: true, legendPosition: 'left' })
        expect(result).toBeDefined()
        if (result) {
          expect(result.left).toBe(0)
          expect(result.top).toBe('middle')
          expect(result.orient).toBe('vertical')
        }
      })

      it('should use user-specified position and deduce orientation (right)', () => {
        const result = getLegendOption({ legend: true, legendPosition: 'right' })
        expect(result).toBeDefined()
        if (result) {
          expect(result.right).toBe(0)
          expect(result.top).toBe('middle')
          expect(result.orient).toBe('vertical')
        }
      })

      it('should use user-specified position and deduce orientation (bottom)', () => {
        const result = getLegendOption({ legend: true, legendPosition: 'bottom' })
        expect(result).toBeDefined()
        if (result) {
          expect(result.bottom).toBe(0)
          expect(result.left).toBe('center')
          expect(result.orient).toBe('horizontal')
        }
      })

      it('should fall back to top for unknown user-specified positions', () => {
        // intentionally malformed input to verify invalid-position fallback.
        const malformed: unknown = { legend: true, legendPosition: 'unknown-position' }
        if (!isBaseTransformerOptions(malformed)) {
          throw new Error('expected an options object')
        }
        const result = getLegendOption(malformed)
        expect(result).toBeDefined()
        if (result) {
          expect(result.top).toBe(0)
          expect(result.left).toBe('center')
          expect(result.orient).toBe('horizontal')
        }
      })

      it('should override deduced orientation with legendOrient', () => {
        const result = getLegendOption({
          legend: true,
          legendPosition: 'left',
          legendOrient: 'horizontal',
        })
        expect(result).toBeDefined()
        if (result) {
          expect(result.left).toBe(0)
          expect(result.top).toBe('middle')
          expect(result.orient).toBe('horizontal')
        }
      })

      it('should offset top legend below subtitle when description is set', () => {
        const result = getLegendOption({
          legend: true,
          legendPosition: 'top',
          title: 'Chart Title',
          description: 'Chart subtitle',
        })
        expect(result).toBeDefined()
        if (result) {
          expect(result.top).toBe(TOP_LEGEND_WITH_SUBTITLE_OFFSET)
          expect(result.left).toBe('center')
        }
      })

      it('should put a top legend below the title and use the top edge without a title', () => {
        const result = getLegendOption({
          legend: true,
          legendPosition: 'top',
          title: 'Chart Title',
          description: '',
        })
        expect(result).toMatchObject({ top: 32, left: 'center' })
        expect(getLegendOption({ legend: true, legendPosition: 'top' })).toMatchObject({ top: 0 })
      })

      it('should not offset bottom legend when description is set', () => {
        const result = getLegendOption({
          legend: true,
          legendPosition: 'bottom',
          description: 'Chart subtitle',
        })
        expect(result).toBeDefined()
        if (result) {
          expect(result.bottom).toBe(0)
          expect(result.top).toBeUndefined()
        }
      })
    })
  })

  describe('formatCompactVisualMapLabel', () => {
    it('should abbreviate large numbers so visualMap handle labels stay short', () => {
      // Reproduces the GDP-scale visualMap overlap bug: raw figures like
      // 6994402 and 61092080 rendered next to each other and against the
      // axis labels below, illegibly. Abbreviating keeps them short.
      expect(formatCompactVisualMapLabel(6_994_402)).toBe('7M')
      expect(formatCompactVisualMapLabel(61_092_080)).toBe('61.1M')
    })

    it('should pass through small numbers without unnecessary abbreviation', () => {
      expect(formatCompactVisualMapLabel(42)).toBe('42')
      expect(formatCompactVisualMapLabel(0)).toBe('0')
    })

    it('should stringify non-number values rather than throwing', () => {
      expect(formatCompactVisualMapLabel('High')).toBe('High')
    })
  })

  describe('parseDateToEpochMs', () => {
    it('should pass numbers through as already-epoch milliseconds', () => {
      expect(parseDateToEpochMs(1_672_531_200_000)).toBe(1_672_531_200_000)
    })

    it('should read epoch milliseconds off a Date-like object via getTime()', () => {
      // Duck-typed rather than a real `Date` -- AGENTS.md bans the `Date`
      // global in favor of Temporal, and parseDateToEpochMs itself only
      // duck-types on `getTime()`, so this is what it actually receives
      // whenever a Bases property does happen to surface a native Date.
      const dateLike = { getTime: () => 1_672_531_200_000 }
      expect(parseDateToEpochMs(dateLike)).toBe(1_672_531_200_000)
    })

    it('should parse an ISO instant string via Temporal.Instant', () => {
      expect(parseDateToEpochMs('2023-01-01T00:00:00Z')).toBe(
        Temporal.Instant.from('2023-01-01T00:00:00Z').epochMilliseconds,
      )
    })

    it('should fall back to Temporal.PlainDateTime for a bare datetime string', () => {
      expect(parseDateToEpochMs('2023-01-01T14:30:00')).toBe(
        Temporal.PlainDateTime.from('2023-01-01T14:30:00').toZonedDateTime('UTC').epochMilliseconds,
      )
    })

    it('should fall back to Temporal.PlainDate for a bare calendar date string', () => {
      expect(parseDateToEpochMs('2023-01-01')).toBe(
        Temporal.PlainDate.from('2023-01-01').toZonedDateTime('UTC').epochMilliseconds,
      )
    })

    it('should unwrap an Obsidian Value-wrapper date property', () => {
      // Mimics BasesNote#get()'s Value wrapper for date properties (see
      // safeToString's own doc comment) -- not a string or native Date.
      const wrapped = {
        icon: 'lucide-calendar',
        time: false,
        renderTo: () => undefined,
        toString: () => '2023-01-01',
      }
      expect(parseDateToEpochMs(wrapped)).toBe(
        Temporal.PlainDate.from('2023-01-01').toZonedDateTime('UTC').epochMilliseconds,
      )
    })

    it('should return null for a value that is not a real, parseable date', () => {
      expect(parseDateToEpochMs('not-a-date')).toBeNull()
      expect(parseDateToEpochMs(null)).toBeNull()
      expect(parseDateToEpochMs(undefined)).toBeNull()
    })

    it.each([
      { label: 'NaN', input: Number.NaN },
      { label: 'Infinity', input: Number.POSITIVE_INFINITY },
      { label: '-Infinity', input: Number.NEGATIVE_INFINITY },
      { label: 'above max epoch ms', input: 8_640_000_000_000_001 },
      { label: 'below min epoch ms', input: -8_640_000_000_000_001 },
      { label: 'fractional epoch ms', input: 1_672_531_200_000.5 },
      { label: 'Date-like returning NaN', input: { getTime: () => Number.NaN } },
      { label: 'Date-like returning Infinity', input: { getTime: () => Number.POSITIVE_INFINITY } },
      {
        label: 'Date-like returning out-of-range ms',
        input: { getTime: () => 8_640_000_000_000_001 },
      },
      {
        label: 'Date-like returning fractional ms',
        input: { getTime: () => 1_672_531_200_000.5 },
      },
    ])('should return null for invalid numeric or Date-like timestamp ($label)', ({ input }) => {
      expect(parseDateToEpochMs(input)).toBeNull()
    })

    it.each([
      { label: 'zero epoch', input: 0, expected: 0 },
      { label: 'negative zero epoch', input: -0, expected: 0 },
      {
        label: 'max Temporal.Instant boundary',
        input: 8_640_000_000_000_000,
        expected: 8_640_000_000_000_000,
      },
      {
        label: 'min Temporal.Instant boundary',
        input: -8_640_000_000_000_000,
        expected: -8_640_000_000_000_000,
      },
    ])('should accept valid boundary epoch ($label)', ({ input, expected }) => {
      const result = parseDateToEpochMs(input)
      expect(result).toBe(expected)
      expect(Object.is(result, -0)).toBe(false)
    })
  })

  describe('getAxisLabelOverlapOptions', () => {
    it('should not thin labels for small category counts when not compact', () => {
      const options = getAxisLabelOverlapOptions(5, false, undefined, false)
      expect(options.interval).toBe(0)
      expect(options.rotate).toBe(0)
    })

    it('should auto-thin and rotate labels when category count exceeds threshold', () => {
      const options = getAxisLabelOverlapOptions(
        MANY_CATEGORIES_THRESHOLD + 1,
        false,
        undefined,
        false,
      )
      expect(options.interval).toBe('auto')
      expect(options.rotate).toBe(45)
    })

    it('should auto-thin labels when compact is true', () => {
      const options = getAxisLabelOverlapOptions(3, true, undefined, false)
      expect(options.interval).toBe('auto')
      expect(options.rotate).toBe(45)
    })

    it('should not rotate auto-thinned labels when flipAxis is true', () => {
      const options = getAxisLabelOverlapOptions(20, false, undefined, true)
      expect(options.interval).toBe('auto')
      expect(options.rotate).toBe(0)
    })

    it('should honor explicit rotate parameter', () => {
      const options = getAxisLabelOverlapOptions(20, false, 90, false)
      expect(options.rotate).toBe(90)
      expect(options.hideOverlap).toBe(true)
    })

    it('should rotate wide labels on short category lists when horizontal labels would overlap', () => {
      const departments = [
        'Engineering',
        'Sales',
        'Support',
        'Legal',
        'Operations',
        'Design',
        'IT',
        'Security',
        'Infrastructure',
        'Compliance',
      ]
      const options = getAxisLabelOverlapOptions(departments.length, false, undefined, false, {
        labels: departments,
        containerWidth: 668,
      })
      expect(options.rotate).toBe(45)
      expect(options.interval).toBe(0)
      expect(options.hideOverlap).toBe(true)
    })

    it('should keep short, wide-spaced labels unrotated at 0 degrees', () => {
      const quarters = ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024']
      const options = getAxisLabelOverlapOptions(quarters.length, false, undefined, false, {
        labels: quarters,
        containerWidth: 668,
      })
      expect(options.rotate).toBe(0)
      expect(options.interval).toBe(0)
    })

    it('should auto-thin when user explicitly forces rotate 0 on overlapping labels', () => {
      const departments = [
        'Engineering',
        'Sales',
        'Support',
        'Legal',
        'Operations',
        'Design',
        'IT',
        'Security',
        'Infrastructure',
        'Compliance',
      ]
      const options = getAxisLabelOverlapOptions(departments.length, false, 0, false, {
        labels: departments,
        containerWidth: 668,
      })
      expect(options.rotate).toBe(0)
      expect(options.interval).toBe('auto')
      expect(options.hideOverlap).toBe(true)
    })
  })

  describe('asTooltipFormatter', () => {
    it('should return the formatter function directly', () => {
      const fn = (params: { name: string }): string => `item: ${params.name}`
      const formatter = asTooltipFormatter(fn)
      expect(typeof formatter).toBe('function')
    })
  })

  describe('extractFilePath', () => {
    it('should return undefined for non-records or empty objects', () => {
      expect(extractFilePath(null)).toBeUndefined()
      expect(extractFilePath(undefined)).toBeUndefined()
      expect(extractFilePath('file.md')).toBeUndefined()
      expect(extractFilePath(42)).toBeUndefined()
      expect(extractFilePath({})).toBeUndefined()
    })

    it('should extract direct filePath property', () => {
      expect(extractFilePath({ filePath: 'notes/test.md' })).toBe('notes/test.md')
    })

    it('should extract nested file.path property', () => {
      expect(extractFilePath({ file: { path: 'notes/nested.md' } })).toBe('notes/nested.md')
    })

    it('should extract flattened "file.path" property', () => {
      expect(extractFilePath({ 'file.path': 'notes/flat.md' })).toBe('notes/flat.md')
    })

    it('should extract file string property', () => {
      expect(extractFilePath({ file: 'notes/direct.md' })).toBe('notes/direct.md')
    })

    it('should extract file.path from getValue accessor', () => {
      const itemWithString = {
        getValue: (id: string) => (id === 'file.path' ? 'notes/accessed.md' : undefined),
      }
      expect(extractFilePath(itemWithString)).toBe('notes/accessed.md')

      const itemWithRenderable = {
        getValue: (id: string) =>
          id === 'file.path'
            ? {
                renderTo: () => undefined,
                toString: () => 'notes/rendered.md',
              }
            : undefined,
      }
      expect(extractFilePath(itemWithRenderable)).toBe('notes/rendered.md')
    })

    it('should return undefined for empty string path properties', () => {
      expect(extractFilePath({ _file: '' })).toBeUndefined()
      expect(extractFilePath({ filePath: '' })).toBeUndefined()
      expect(extractFilePath({ file: { path: '' } })).toBeUndefined()
      expect(extractFilePath({ 'file.path': '' })).toBeUndefined()
      expect(extractFilePath({ file: '' })).toBeUndefined()
    })

    it('should prioritize _file over filePath, file.path, and file', () => {
      expect(
        extractFilePath({
          _file: 'notes/from-underscore.md',
          filePath: 'notes/from-filePath.md',
          file: { path: 'notes/from-nested.md' },
        }),
      ).toBe('notes/from-underscore.md')

      expect(
        extractFilePath({
          _file: '',
          filePath: 'notes/from-filePath.md',
          file: 'notes/from-file.md',
        }),
      ).toBe('notes/from-filePath.md')
    })
  })

  describe('extractTargetFilePath', () => {
    it('should return undefined when data is omitted and _file is absent', () => {
      expect(extractTargetFilePath({ dataIndex: 0, data: { value: 42 } })).toBeUndefined()
      expect(extractTargetFilePath({ dataIndex: 0, data: { _file: 'notes/dataset.md' } })).toBe(
        'notes/dataset.md',
      )
    })

    it('should preserve dataIndex fallback when data is provided for preset views', () => {
      const data = [{ file: { path: 'notes/preset.md' } }]
      expect(extractTargetFilePath({ dataIndex: 0, data: { value: 42 } }, data)).toBe(
        'notes/preset.md',
      )
    })
  })

  describe('extractRowMetadata', () => {
    it('should use fallback index when rowIndex is absent', () => {
      const meta = extractRowMetadata({ value: 10 }, 3)
      expect(meta.rowIndex).toBe(3)
      expect(meta.filePath).toBeUndefined()
    })

    it('should preserve explicit rowIndex if present', () => {
      const meta = extractRowMetadata({ rowIndex: 7, value: 10 }, 0)
      expect(meta.rowIndex).toBe(7)
      expect(meta.filePath).toBeUndefined()
    })

    it('should attach filePath when extractable from item', () => {
      const meta = extractRowMetadata({ filePath: 'notes/task.md' }, 2)
      expect(meta.rowIndex).toBe(2)
      expect(meta.filePath).toBe('notes/task.md')
    })

    it('should attach filePath and preserve explicit rowIndex', () => {
      const meta = extractRowMetadata({ rowIndex: 5, file: { path: 'notes/deep.md' } }, 0)
      expect(meta.rowIndex).toBe(5)
      expect(meta.filePath).toBe('notes/deep.md')
    })
  })
})
