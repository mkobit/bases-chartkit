import type { GalleryRecipe } from './recipe'
import { dailyReading } from './recipes/daily-reading'
import { monthlyCosts } from './recipes/monthly-costs'
import { readingByFormat } from './recipes/reading-by-format'

export const galleryRecipes: readonly GalleryRecipe[] = [
  dailyReading,
  monthlyCosts,
  readingByFormat,
]
