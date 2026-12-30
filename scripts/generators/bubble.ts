import * as fc from 'fast-check'

/**
 * Data for the bubble chart: projects with an effort, a value score, and a budget.
 */
const PROJECTS = [
  { team: 'Platform', effortWeeks: 37, valueScore: 88, budget: 210 },
  { team: 'Platform', effortWeeks: 26, valueScore: 71, budget: 140 },
  { team: 'Platform', effortWeeks: 44, valueScore: 62, budget: 265 },
  { team: 'Platform', effortWeeks: 15, valueScore: 45, budget: 70 },
  { team: 'Platform', effortWeeks: 31, valueScore: 34, budget: 155 },
  { team: 'Platform', effortWeeks: 8, valueScore: 58, budget: 35 },
  { team: 'Growth', effortWeeks: 4, valueScore: 66, budget: 18 },
  { team: 'Growth', effortWeeks: 7, valueScore: 82, budget: 42 },
  { team: 'Growth', effortWeeks: 11, valueScore: 53, budget: 95 },
  { team: 'Growth', effortWeeks: 3, valueScore: 29, budget: 12 },
  { team: 'Growth', effortWeeks: 18, valueScore: 77, budget: 120 },
  { team: 'Growth', effortWeeks: 14, valueScore: 24, budget: 48 },
  { team: 'Mobile', effortWeeks: 22, valueScore: 91, budget: 175 },
  { team: 'Mobile', effortWeeks: 12, valueScore: 68, budget: 60 },
  { team: 'Mobile', effortWeeks: 28, valueScore: 50, budget: 110 },
  { team: 'Mobile', effortWeeks: 6, valueScore: 41, budget: 24 },
  { team: 'Mobile', effortWeeks: 35, valueScore: 74, budget: 190 },
  { team: 'Mobile', effortWeeks: 20, valueScore: 36, budget: 82 },
  { team: 'Support', effortWeeks: 5, valueScore: 48, budget: 15 },
  { team: 'Support', effortWeeks: 10, valueScore: 79, budget: 30 },
  { team: 'Support', effortWeeks: 16, valueScore: 60, budget: 55 },
  { team: 'Support', effortWeeks: 24, valueScore: 21, budget: 90 },
  { team: 'Support', effortWeeks: 9, valueScore: 32, budget: 22 },
  { team: 'Support', effortWeeks: 40, valueScore: 42, budget: 130 },
]

export const bubbleChartArbitrary = fc.constant({ type: 'bubble', data: PROJECTS })
