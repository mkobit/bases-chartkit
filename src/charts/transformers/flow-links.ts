import * as R from 'remeda'
import type { BasesData } from './base'
import { extractFilePath, getNestedValue, safeToString } from './bases-values'
import type { LinkNoteRow } from './link-notes'

export interface FlowLink extends LinkNoteRow {
  readonly value: number
}

function toFlowLink(
  item: BasesData[number],
  source: unknown,
  target: unknown,
  value: number,
): FlowLink {
  const filePath = extractFilePath(item)
  return {
    source: safeToString(source),
    target: safeToString(target),
    value: Number.isNaN(value) ? 1 : value,
    ...(filePath !== undefined ? { filePath } : {}),
  }
}

/**
 * Reads one flow from each row that has a source and a target.
 * A flow without a numeric value counts as 1.
 */
export function parseFlowLinks(
  data: BasesData,
  sourceProp: string,
  targetProp: string,
  valueProp?: string,
): readonly FlowLink[] {
  return R.pipe(
    data,
    R.map((item): FlowLink | null => {
      const source = getNestedValue(item, sourceProp)
      const target = getNestedValue(item, targetProp)
      const value = valueProp ? Number(getNestedValue(item, valueProp)) : Number.NaN
      return R.isNullish(source) || R.isNullish(target)
        ? null
        : toFlowLink(item, source, target, value)
    }),
    R.filter(R.isNonNull),
  )
}
