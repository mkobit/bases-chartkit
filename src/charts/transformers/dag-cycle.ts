export interface DirectedEdge {
  readonly source: string
  readonly target: string
}

/**
 * Iterative O(V + E) Kahn's topological sort cycle detector.
 *
 * Uses local Map storage rather than plain objects so reserved property names
 * (`__proto__`, `constructor`, `toString`) are handled safely, and avoids both
 * recursive DFS call-stack overflow on deep chains and O(E^2) immutable Map/Set
 * cloning on large graphs.
 */
export function hasDirectedCycle(edges: readonly DirectedEdge[]): boolean {
  if (edges.length === 0) {
    return false
  }

  const adjacency = new Map<string, string[]>()
  const inDegree = new Map<string, number>()

  for (const edge of edges) {
    if (!inDegree.has(edge.source)) {
      inDegree.set(edge.source, 0)
    }
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1)

    const neighbors = adjacency.get(edge.source)
    if (neighbors) {
      neighbors.push(edge.target)
    } else {
      adjacency.set(edge.source, [edge.target])
    }
  }

  const queue: string[] = []
  for (const [node, deg] of inDegree) {
    if (deg === 0) {
      queue.push(node)
    }
  }

  let head = 0
  while (head < queue.length) {
    const node = queue[head]
    head += 1
    if (node === undefined) {
      continue
    }
    const neighbors = adjacency.get(node)
    if (!neighbors) {
      continue
    }
    for (const neighbor of neighbors) {
      const nextDeg = (inDegree.get(neighbor) ?? 0) - 1
      inDegree.set(neighbor, nextDeg)
      if (nextDeg === 0) {
        queue.push(neighbor)
      }
    }
  }

  return head < inDegree.size
}
