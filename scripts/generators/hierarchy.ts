import * as fc from 'fast-check'

// Work breakdown of one project. The value is the estimated number of hours.
const projectTaskData = [
  { path: 'Website/Discovery/Interviews', value: 24 },
  { path: 'Website/Discovery/Site audit', value: 16 },
  { path: 'Website/Discovery/Analytics review', value: 12 },
  { path: 'Website/Design/Wireframes', value: 30 },
  { path: 'Website/Design/Visual design', value: 44 },
  { path: 'Website/Design/Prototype', value: 26 },
  { path: 'Website/Build/Templates', value: 58 },
  { path: 'Website/Build/Search', value: 36 },
  { path: 'Website/Build/Forms', value: 22 },
  { path: 'Website/Build/Migration', value: 40 },
  { path: 'Website/Test/Accessibility', value: 18 },
  { path: 'Website/Test/Performance', value: 14 },
  { path: 'Website/Test/Browsers', value: 20 },
  { path: 'Website/Launch/Redirects', value: 8 },
  { path: 'Website/Launch/Training', value: 10 },
  { path: 'Website/Launch/Monitoring', value: 12 },
]

/**
 * Arbitrary for Sunburst data.
 */
export const sunburstChartArbitrary = fc.constant({
  type: 'sunburst',
  data: projectTaskData,
})

/**
 * Arbitrary for Tree data.
 */
export const treeChartArbitrary = fc.constant({
  type: 'tree',
  data: projectTaskData,
})

// A treemap is most useful when it shows many leaves with different areas in
// several branches. The project data above has only one root, which a treemap
// shows as one large box. This dataset is multi-root (six divisions) with
// three levels and a wide spread of headcounts (3-18), so the top level lays
// out as several sized blocks that each subdivide.
const treemapHierarchyData = [
  { path: 'Engineering/Frontend/Web Platform', value: 14 },
  { path: 'Engineering/Frontend/Mobile', value: 9 },
  { path: 'Engineering/Frontend/Design Systems', value: 5 },
  { path: 'Engineering/Backend/API Services', value: 18 },
  { path: 'Engineering/Backend/Data Platform', value: 12 },
  { path: 'Engineering/Backend/Payments', value: 7 },
  { path: 'Engineering/Infrastructure/SRE', value: 8 },
  { path: 'Engineering/Infrastructure/Security', value: 6 },
  { path: 'Sales/Enterprise/West', value: 11 },
  { path: 'Sales/Enterprise/East', value: 13 },
  { path: 'Sales/SMB/Inbound', value: 9 },
  { path: 'Sales/SMB/Outbound', value: 7 },
  { path: 'Marketing/Growth/Performance', value: 6 },
  { path: 'Marketing/Growth/Lifecycle', value: 4 },
  { path: 'Marketing/Brand/Content', value: 5 },
  { path: 'Marketing/Brand/Events', value: 3 },
  { path: 'Product/Core/Product Management', value: 5 },
  { path: 'Product/Core/Design', value: 6 },
  { path: 'Product/Research/UX Research', value: 4 },
  { path: 'Operations/People/Recruiting', value: 5 },
  { path: 'Operations/People/HR', value: 4 },
  { path: 'Operations/Finance/Accounting', value: 6 },
  { path: 'Operations/Finance/FP&A', value: 3 },
  { path: 'Customer Success/Onboarding/Implementation', value: 8 },
  { path: 'Customer Success/Support/Tier 1', value: 10 },
  { path: 'Customer Success/Support/Tier 2', value: 6 },
]

/**
 * Arbitrary for Treemap data.
 * treemap-chart's transformer (src/charts/transformers/treemap.ts) calls the
 * same buildHierarchy(data, pathProp, valueProp) as sunburst -- it expects
 * slash-delimited hierarchical paths, not a flat name/value list. Uses its own
 * multi-root, three-level org (treemapHierarchyData) rather than the single-root
 * sunburst/tree sample so the treemap's area-and-nesting story actually shows.
 */
export const treemapChartArbitrary = fc.constant({
  type: 'treemap',
  data: treemapHierarchyData,
})
