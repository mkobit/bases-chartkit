import * as R from 'remeda'

type Vector = readonly number[]

const MAX_ITERATIONS = 100

function squaredDistance(left: Vector, right: Vector): number {
  return R.sumBy(R.zip(left, right), ([a, b]): number => (a - b) ** 2)
}

function meanVector(vectors: readonly Vector[]): Vector {
  return (vectors[0] ?? []).map(
    (_, index): number => R.sumBy(vectors, (vector): number => vector[index] ?? 0) / vectors.length,
  )
}

/** Changes each dimension to a range from 0 to 1, so that all dimensions have the same weight. */
function normalize(vectors: readonly Vector[]): readonly Vector[] {
  const ranges = (vectors[0] ?? []).map((_, index): readonly [number, number] => {
    const values = vectors.map((vector): number => vector[index] ?? 0)
    return [Math.min(...values), Math.max(...values)]
  })
  return vectors.map((vector): Vector =>
    R.zip(vector, ranges).map(([value, [min, max]]): number =>
      max === min ? 0 : (value - min) / (max - min),
    ),
  )
}

/** Adds the vector that is farthest from the current centers until there are enough centers. */
function pickCenters(
  vectors: readonly Vector[],
  count: number,
  centers: readonly Vector[],
): readonly Vector[] {
  const toDistance = (vector: Vector): number =>
    Math.min(...centers.map((center): number => squaredDistance(vector, center)))
  const farthest = R.firstBy(vectors, [toDistance, 'desc'])
  return centers.length >= count || farthest === undefined || toDistance(farthest) === 0
    ? centers
    : pickCenters(vectors, count, [...centers, farthest])
}

function assign(vectors: readonly Vector[], centers: readonly Vector[]): readonly number[] {
  return vectors.map((vector): number => {
    const distances = centers.map((center): number => squaredDistance(vector, center))
    return distances.indexOf(Math.min(...distances))
  })
}

function iterate(
  vectors: readonly Vector[],
  centers: readonly Vector[],
  previous: readonly number[],
  remaining: number,
): readonly number[] {
  const assignment = assign(vectors, centers)
  return remaining === 0 || R.isDeepEqual(assignment, previous)
    ? assignment
    : iterate(
        vectors,
        centers.map((center, index): Vector => {
          const members = vectors.filter((_, row): boolean => assignment[row] === index)
          return members.length === 0 ? center : meanVector(members)
        }),
        assignment,
        remaining - 1,
      )
}

/**
 * Finds groups of vectors that are near each other (k-means), and returns a
 * cluster number from 1 for each vector. The result has no random part, so a
 * chart keeps its colors. Cluster 1 has the lowest mean in the first dimension.
 */
export function toClusters(vectors: readonly Vector[], count: number): readonly number[] {
  const normalized = normalize(vectors)
  const firstCenter = R.firstBy(normalized, [
    (vector): number => squaredDistance(vector, meanVector(normalized)),
    'desc',
  ])
  const assignment =
    firstCenter === undefined
      ? []
      : iterate(normalized, pickCenters(normalized, count, [firstCenter]), [], MAX_ITERATIONS)
  const order = R.pipe(
    assignment,
    R.unique(),
    R.sortBy((cluster): number =>
      R.meanBy(
        vectors.filter((_, row): boolean => assignment[row] === cluster),
        (vector): number => vector[0] ?? 0,
      ),
    ),
  )
  return assignment.map((cluster): number => order.indexOf(cluster) + 1)
}
