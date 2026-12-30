import * as fc from 'fast-check'
import * as R from 'remeda'
import { bellCurveInteger } from './bell-curve'

interface ContinentProfile {
  readonly continent: string
  readonly countries: number
  /** Range of the GDP per person, in thousands of US dollars. */
  readonly gdpMin: number
  readonly gdpMax: number
}

// Synthetic ranges. They show the usual pattern (life expectancy rises quickly
// at a low GDP and slowly at a high GDP) and are not statistics for real countries.
const CONTINENT_PROFILES: readonly ContinentProfile[] = [
  { continent: 'Africa', countries: 12, gdpMin: 1, gdpMax: 17 },
  { continent: 'Asia', countries: 11, gdpMin: 3, gdpMax: 66 },
  { continent: 'Europe', countries: 12, gdpMin: 14, gdpMax: 88 },
  { continent: 'North America', countries: 6, gdpMin: 6, gdpMax: 74 },
  { continent: 'Oceania', countries: 5, gdpMin: 4, gdpMax: 58 },
  { continent: 'South America', countries: 7, gdpMin: 6, gdpMax: 27 },
]

const MIN_POPULATION_MILLIONS = 5
const MAX_POPULATION_MILLIONS = 1400

function countryArbitrary(profile: ContinentProfile) {
  return fc
    .record({
      gdpTenths: fc.noBias(fc.integer({ min: profile.gdpMin * 10, max: profile.gdpMax * 10 })),
      lifeExpectancyNoiseTenths: bellCurveInteger({ center: 0, spread: 60 }),
      populationRoll: fc.noBias(fc.integer({ min: 0, max: 1000 })),
    })
    .map(({ gdpTenths, lifeExpectancyNoiseTenths, populationRoll }) => {
      const gdp = gdpTenths / 10
      const lifeExpectancy = 55 + 6.4 * Math.log(gdp) + lifeExpectancyNoiseTenths / 10
      // Even steps on a logarithmic scale: many small countries, few large ones.
      const population =
        MIN_POPULATION_MILLIONS *
        (MAX_POPULATION_MILLIONS / MIN_POPULATION_MILLIONS) ** (populationRoll / 1000)
      return {
        x: gdp,
        y: Number(lifeExpectancy.toFixed(1)),
        continent: profile.continent,
        population: Math.round(population),
      }
    })
}

/**
 * Countries with a GDP per person, a life expectancy, a continent, and a
 * population in millions. The scatter, effect-scatter, and polar-scatter
 * examples use it.
 *
 * Each `x` value occurs one time. On a polar chart, two rows with the same
 * `x` have the same angle, and their symbols can cover each other.
 *
 * Keep the population range at 5 to 1400. The effect-scatter regression test in
 * e2e/effect-scatter-chart-rendering.e2e.ts needs values that are much larger
 * than a permitted symbol size.
 */
export const demographicScatterArbitrary = fc
  .tuple(
    ...CONTINENT_PROFILES.map(profile =>
      fc.array(countryArbitrary(profile), {
        minLength: profile.countries,
        maxLength: profile.countries,
      }),
    ),
  )
  .map(continents => ({
    type: 'scatter',
    data: R.uniqueBy(continents.flat(), country => country.x),
  }))
