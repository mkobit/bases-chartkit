import * as R from 'remeda'
import { extractFilePath } from './bases-values'

export interface ItemNotes {
  readonly filePaths?: readonly string[]
}

/**
 * Finds the notes of one chart item. The position of an item does not identify a row,
 * because charts sort, group, and skip rows. Give all rows that contribute to the item.
 */
export function getItemNotes(rows: readonly unknown[]): ItemNotes {
  const filePaths: readonly string[] = R.pipe(
    rows,
    R.map(extractFilePath),
    R.filter(R.isDefined),
    R.unique(),
  )
  return filePaths.length > 0 ? { filePaths } : {}
}

export interface ItemWithNotes<T> extends ItemNotes {
  readonly value: T
}

/** An ECharts data item: only the value if it has no notes. */
export type NotedItemOption<T> = T | ItemWithNotes<T>

/** Adds the notes to an item that is only a value, such as a number or a list of numbers. */
export function withItemNotes<T>(value: T, rows: readonly unknown[]): NotedItemOption<T> {
  const notes = getItemNotes(rows)
  return notes.filePaths === undefined ? value : { value, ...notes }
}
