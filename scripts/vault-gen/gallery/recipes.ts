import type { GalleryRecipe } from './recipe'
import { dailyReading } from './recipes/daily-reading'
import { monthlyCosts } from './recipes/monthly-costs'
import { priceAndVolume } from './recipes/price-and-volume'
import { readingByFormat } from './recipes/reading-by-format'
import { scheduledHours } from './recipes/scheduled-hours'

export const galleryRecipes: readonly GalleryRecipe[] = [
  dailyReading,
  monthlyCosts,
  priceAndVolume,
  readingByFormat,
  scheduledHours,
]
