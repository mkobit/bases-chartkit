import type { GalleryRecipe } from './recipe'
import { airQualityBands } from './recipes/air-quality-bands'
import { collectionByGenre } from './recipes/collection-by-genre'
import { dailyReading } from './recipes/daily-reading'
import { habitCorrelation } from './recipes/habit-correlation'
import { libraryVisits } from './recipes/library-visits'
import { monthlyCosts } from './recipes/monthly-costs'
import { priceAndVolume } from './recipes/price-and-volume'
import { projectTopicLinks } from './recipes/project-topic-links'
import { readingByFormat } from './recipes/reading-by-format'
import { roomTemperatureLimits } from './recipes/room-temperature-limits'
import { scheduledHours } from './recipes/scheduled-hours'
import { sleepAndExerciseMatrix } from './recipes/sleep-and-exercise-matrix'
import { spendingByYear } from './recipes/spending-by-year'
import { storageByFolder } from './recipes/storage-by-folder'
import { tasksByEffortAndScore } from './recipes/tasks-by-effort-and-score'
import { visitsBetweenDistricts } from './recipes/visits-between-districts'
import { workRequestsByStage } from './recipes/work-requests-by-stage'

export const galleryRecipes: readonly GalleryRecipe[] = [
  airQualityBands,
  collectionByGenre,
  dailyReading,
  habitCorrelation,
  libraryVisits,
  monthlyCosts,
  priceAndVolume,
  projectTopicLinks,
  readingByFormat,
  roomTemperatureLimits,
  scheduledHours,
  sleepAndExerciseMatrix,
  spendingByYear,
  storageByFolder,
  tasksByEffortAndScore,
  visitsBetweenDistricts,
  workRequestsByStage,
]
