import { z } from 'zod'
import { AGGREGATE_METHODS } from './aggregate'
import { REGRESSION_METHODS } from './regression'

const MAX_POLYNOMIAL_ORDER = 8

/**
 * The `config` of each dataset transform. A transform gives a column schema that
 * reads the data of the column. The published JSON Schema gives the plain key.
 */
export const TRANSFORM_SETTINGS = {
  'chartkit:regression': <Column extends z.ZodType>(column: Column) =>
    z.object({
      x: column,
      y: column,
      method: z.enum(REGRESSION_METHODS).default('linear'),
      order: z
        .int()
        .min(1)
        .max(MAX_POLYNOMIAL_ORDER)
        .default(2)
        .describe('The highest power of a polynomial curve.'),
    }),
  'chartkit:histogram': <Column extends z.ZodType>(column: Column) =>
    z.object({
      value: column,
      binWidth: z
        .number()
        .positive()
        .optional()
        .describe('The width of one bin. The default comes from the data.'),
      min: z.number().optional().describe('The start of the first bin.'),
      max: z.number().optional().describe('The end of the last bin.'),
    }),
  'chartkit:hexbin': <Column extends z.ZodType>(column: Column) =>
    z.object({
      x: column,
      y: column,
      width: z.number().positive().describe('The width of one cell, in units of the x-axis.'),
      height: z.number().positive().describe('The height of one cell, in units of the y-axis.'),
    }),
  'chartkit:clusters': <Column extends z.ZodType>(column: Column) =>
    z.object({
      values: z.array(column).min(1),
      count: z.int().min(2).describe('The number of clusters.'),
    }),
  'chartkit:aggregate': <Column extends z.ZodType>(column: Column) =>
    z.object({
      groupBy: column,
      columns: z
        .array(
          z.object({
            name: z.string().describe('The name of the new column.'),
            value: column.optional(),
            method: z.enum(AGGREGATE_METHODS),
          }),
        )
        .min(1),
    }),
}
