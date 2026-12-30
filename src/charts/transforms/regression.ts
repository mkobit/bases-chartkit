import * as R from 'remeda'

export type Point = readonly [x: number, y: number]

export const REGRESSION_METHODS = ['linear', 'polynomial', 'exponential', 'logarithmic'] as const
export type RegressionMethod = (typeof REGRESSION_METHODS)[number]

export interface RegressionFit {
  readonly points: readonly Point[]
  readonly formula: string
}

// Coefficients in ascending order: index 0 is the constant.
type Coefficients = readonly number[]

// A polynomial in `t = (x - center) / scale`.
interface Curve {
  readonly coefficients: Coefficients
  readonly center: number
  readonly scale: number
}

const MIN_PIVOT = 1e-12
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function eliminate(
  rows: readonly (readonly number[])[],
  pivot: readonly number[],
): Coefficients | null {
  const [head = 0, ...tail] = pivot
  const rest = solveLinearSystem(
    rows
      .filter((row): boolean => row !== pivot)
      .map((row): readonly number[] =>
        tail.map((value, index): number => (row[index + 1] ?? 0) - ((row[0] ?? 0) / head) * value),
      ),
  )
  return rest === null
    ? null
    : [
        ((tail.at(-1) ?? 0) -
          R.sumBy(R.zip(rest, tail), ([solution, factor]): number => solution * factor)) /
          head,
        ...rest,
      ]
}

/** Solves an augmented matrix by Gaussian elimination, or returns `null` if it is singular. */
function solveLinearSystem(rows: readonly (readonly number[])[]): Coefficients | null {
  const pivot = R.firstBy(rows, [(row): number => Math.abs(row[0] ?? 0), 'desc'])
  return pivot === undefined
    ? []
    : Math.abs(pivot[0] ?? 0) < MIN_PIVOT
      ? null
      : eliminate(rows, pivot)
}

function predict({ coefficients, center, scale }: Curve, x: number): number {
  const t = (x - center) / scale
  return coefficients.reduceRight((total, coefficient): number => total * t + coefficient, 0)
}

/** Returns the coefficients of the curve as a polynomial in `x`. */
function toCoefficientsOfX({ coefficients, center, scale }: Curve): Coefficients {
  return coefficients
    .reduceRight<Coefficients>(
      (total, coefficient): Coefficients =>
        R.range(0, total.length + 1).map(
          (power): number =>
            ((total[power - 1] ?? 0) - center * (total[power] ?? 0)) / scale +
            (power === 0 ? coefficient : 0),
        ),
      [],
    )
    .slice(0, coefficients.length)
}

/** Fits a least-squares polynomial. The fit uses scaled values because dates are large numbers. */
function fitPolynomial(points: readonly Point[], order: number): Curve | null {
  const xValues = R.unique(points.map(([x]): number => x))
  const center = R.sum(xValues) / Math.max(1, xValues.length)
  const scale = Math.max(0, ...xValues.map((x): number => Math.abs(x - center)))
  const powers = R.range(0, Math.min(order, xValues.length - 1) + 1)
  const scaled = points.map(([x, y]): Point => [(x - center) / scale, y])
  const coefficients =
    xValues.length < 2
      ? null
      : solveLinearSystem(
          powers.map((row): readonly number[] => [
            ...powers.map((column): number =>
              R.sumBy(scaled, ([t]): number => t ** (row + column)),
            ),
            R.sumBy(scaled, ([t, y]): number => y * t ** row),
          ]),
        )
  return coefficients === null ? null : { coefficients, center, scale }
}

function formatNumber(value: number): string {
  return String(Number(value.toPrecision(4)))
}

function formatTerm(coefficient: number, power: number): string {
  const variable = power === 0 ? '' : power === 1 ? 'x' : `x${SUPERSCRIPTS.charAt(power)}`
  return `${formatNumber(Math.abs(coefficient))}${variable}`
}

function formatPolynomial(coefficients: Coefficients): string {
  const terms = coefficients
    .map((coefficient, power): { readonly text: string; readonly isNegative: boolean } => ({
      text: formatTerm(coefficient, power),
      isNegative: coefficient < 0,
    }))
    .toReversed()
  return `y = ${terms
    .map(({ text, isNegative }, index): string =>
      index === 0 ? `${isNegative ? '-' : ''}${text}` : ` ${isNegative ? '-' : '+'} ${text}`,
    )
    .join('')}`
}

interface RegressionModel {
  readonly accepts: (point: Point) => boolean
  readonly toFitPoint: (point: Point) => Point
  readonly predict: (curve: Curve, x: number) => number
  readonly format: (coefficients: Coefficients) => string
}

const POLYNOMIAL_MODEL: RegressionModel = {
  accepts: ([, y]): boolean => Number.isFinite(y),
  toFitPoint: R.identity(),
  predict,
  format: formatPolynomial,
}

const MODELS: Readonly<Record<RegressionMethod, RegressionModel>> = {
  linear: POLYNOMIAL_MODEL,
  polynomial: POLYNOMIAL_MODEL,
  exponential: {
    accepts: ([, y]): boolean => y > 0,
    toFitPoint: ([x, y]): Point => [x, Math.log(y)],
    predict: (curve, x): number => Math.exp(predict(curve, x)),
    format: ([constant = 0, slope = 0]): string =>
      `y = ${formatNumber(Math.exp(constant))}e^(${formatNumber(slope)}x)`,
  },
  logarithmic: {
    accepts: ([x]): boolean => x > 0,
    toFitPoint: ([x, y]): Point => [Math.log(x), y],
    predict: (curve, x): number => predict(curve, Math.log(x)),
    format: ([constant = 0, slope = 0]): string =>
      `y = ${formatNumber(constant)} ${slope < 0 ? '-' : '+'} ${formatNumber(Math.abs(slope))}ln(x)`,
  },
}

/**
 * Fits a trend curve and returns one point for each different x value. The
 * exponential method ignores y values that are not positive, and the logarithmic
 * method ignores x values that are not positive.
 */
export function fitRegression(
  points: readonly Point[],
  method: RegressionMethod,
  order: number,
): RegressionFit | null {
  const model = MODELS[method]
  const accepted = points.filter((point): boolean => model.accepts(point))
  const curve = fitPolynomial(
    accepted.map((point): Point => model.toFitPoint(point)),
    method === 'polynomial' ? order : 1,
  )
  return curve === null
    ? null
    : {
        points: R.pipe(
          accepted,
          R.map(([x]): number => x),
          R.unique(),
          R.sortBy(R.identity()),
          R.map((x): Point => [x, model.predict(curve, x)]),
        ),
        formula: model.format(toCoefficientsOfX(curve)),
      }
}
