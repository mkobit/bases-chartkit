import * as R from 'remeda'

export interface LinkNoteRow {
  readonly source: string
  readonly target: string
  readonly filePath?: string
}

interface NodeNoteRef {
  readonly name: string
  readonly isSource: boolean
  readonly filePath: string | undefined
}

/**
 * Finds the notes for each node of a node-link chart. One node can come from many rows,
 * so its index does not identify a row. The notes that have the node as their source come
 * first. A node that is only a target gets the notes that point to it.
 */
export function getNodeFilePaths(
  rows: readonly LinkNoteRow[],
): Readonly<Record<string, readonly string[]>> {
  return R.pipe(
    rows,
    R.flatMap((row): readonly NodeNoteRef[] => [
      { name: row.source, isSource: true, filePath: row.filePath },
      { name: row.target, isSource: false, filePath: row.filePath },
    ]),
    R.groupBy(ref => ref.name),
    R.mapValues((refs: readonly NodeNoteRef[]): readonly string[] => {
      const sourceRefs: readonly NodeNoteRef[] = refs.filter(ref => ref.isSource)
      return R.pipe(
        sourceRefs.length > 0 ? sourceRefs : refs,
        R.map(ref => ref.filePath),
        R.filter(R.isDefined),
        R.unique(),
      )
    }),
  )
}
