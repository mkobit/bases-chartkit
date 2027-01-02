import type { GalleryRecipe } from './recipe'
import { airQualityBands } from './recipes/air-quality-bands'
import { airQualityByCity } from './recipes/air-quality-by-city'
import { airQualitySensors } from './recipes/air-quality-sensors'
import { applicationsByYear } from './recipes/applications-by-year'
import { bikeComparison } from './recipes/bike-comparison'
import { bodyFill } from './recipes/body-fill'
import { budgetLines } from './recipes/budget-lines'
import { coffeePriceBars } from './recipes/coffee-price-bars'
import { coffeeTastings } from './recipes/coffee-tastings'
import { collectionByGenre } from './recipes/collection-by-genre'
import { dailyReading } from './recipes/daily-reading'
import { deliveryTimeByCourier } from './recipes/delivery-time-by-courier'
import { discountByOrderSize } from './recipes/discount-by-order-size'
import { distanceRace } from './recipes/distance-race'
import { energyByRegionTimeline } from './recipes/energy-by-region-timeline'
import { energySourcesByIsland } from './recipes/energy-sources-by-island'
import { focusByHourAndDay } from './recipes/focus-by-hour-and-day'
import { foodAndMood } from './recipes/food-and-mood'
import { fourGroupsOneTrend } from './recipes/four-groups-one-trend'
import { freeTimeByYear } from './recipes/free-time-by-year'
import { fuelUseBySpeed } from './recipes/fuel-use-by-speed'
import { gardenPlan } from './recipes/garden-plan'
import { goalRings } from './recipes/goal-rings'
import { gradientBars } from './recipes/gradient-bars'
import { gradeGauge } from './recipes/grade-gauge'
import { greenhouseClimate } from './recipes/greenhouse-climate'
import { habitCorrelation } from './recipes/habit-correlation'
import { habitRings } from './recipes/habit-rings'
import { harvestByCrop } from './recipes/harvest-by-crop'
import { hoursByCourse } from './recipes/hours-by-course'
import { libraryVisits } from './recipes/library-visits'
import { marketStalls } from './recipes/market-stalls'
import { messagesByHour } from './recipes/messages-by-hour'
import { monthlyCosts } from './recipes/monthly-costs'
import { noiseByRoom } from './recipes/noise-by-room'
import { openTicketsInOfficeHours } from './recipes/open-tickets-in-office-hours'
import { outdoorThermometer } from './recipes/outdoor-thermometer'
import { ovenTemperature } from './recipes/oven-temperature'
import { pageLoadSteps } from './recipes/page-load-steps'
import { photosByPlace } from './recipes/photos-by-place'
import { plannedAndActualHours } from './recipes/planned-and-actual-hours'
import { plantSizeDistribution } from './recipes/plant-size-distribution'
import { practiceAndTypingSpeed } from './recipes/practice-and-typing-speed'
import { priceAndVolume } from './recipes/price-and-volume'
import { priceAverages } from './recipes/price-averages'
import { projectCostForecast } from './recipes/project-cost-forecast'
import { projectTopicLinks } from './recipes/project-topic-links'
import { rainAndRiverFlow } from './recipes/rain-and-river-flow'
import { rainfallByYear } from './recipes/rainfall-by-year'
import { reactionTimeDensity } from './recipes/reaction-time-density'
import { readingByFormat } from './recipes/reading-by-format'
import { readingGoal } from './recipes/reading-goal'
import { releaseConfidence } from './recipes/release-confidence'
import { rentRangeByDistrict } from './recipes/rent-range-by-district'
import { repeatedIcons } from './recipes/repeated-icons'
import { rideDistanceAndTime } from './recipes/ride-distance-and-time'
import { roomBookings } from './recipes/room-bookings'
import { roomTemperatureLimits } from './recipes/room-temperature-limits'
import { roomTemperatures } from './recipes/room-temperatures'
import { runningStyles } from './recipes/running-styles'
import { salesByRegionTree } from './recipes/sales-by-region-tree'
import { savingsGrowth } from './recipes/savings-growth'
import { scheduledHours } from './recipes/scheduled-hours'
import { seatsByGroup } from './recipes/seats-by-group'
import { sensorAccuracy } from './recipes/sensor-accuracy'
import { shareOfDay } from './recipes/share-of-day'
import { sleepAndExerciseMatrix } from './recipes/sleep-and-exercise-matrix'
import { sleepByWeekday } from './recipes/sleep-by-weekday'
import { sortedBookLengths } from './recipes/sorted-book-lengths'
import { spendingByYear } from './recipes/spending-by-year'
import { stepsByWeekday } from './recipes/steps-by-weekday'
import { storageByFolder } from './recipes/storage-by-folder'
import { storageByLibrary } from './recipes/storage-by-library'
import { studyHoursByLanguage } from './recipes/study-hours-by-language'
import { subscriptionCosts } from './recipes/subscription-costs'
import { sunAndRainDays } from './recipes/sun-and-rain-days'
import { tasksByEffortAndScore } from './recipes/tasks-by-effort-and-score'
import { teamHandoffs } from './recipes/team-handoffs'
import { theaterSeats } from './recipes/theater-seats'
import { thermostatSchedule } from './recipes/thermostat-schedule'
import { timeByActivity } from './recipes/time-by-activity'
import { timeOffGroups } from './recipes/time-off-groups'
import { topRideSpeed } from './recipes/top-ride-speed'
import { topicRanking } from './recipes/topic-ranking'
import { townGrowthTimeline } from './recipes/town-growth-timeline'
import { travelByMode } from './recipes/travel-by-mode'
import { travelSpeed } from './recipes/travel-speed'
import { treeHeightAndTrunk } from './recipes/tree-height-and-trunk'
import { visitorsByChannel } from './recipes/visitors-by-channel'
import { visitsBetweenDistricts } from './recipes/visits-between-districts'
import { waterIntake } from './recipes/water-intake'
import { weatherByRegion } from './recipes/weather-by-region'
import { windByHour } from './recipes/wind-by-hour'
import { workRequestsByStage } from './recipes/work-requests-by-stage'
import { workoutsInTwoSeasons } from './recipes/workouts-in-two-seasons'
import { yieldWithUncertainty } from './recipes/yield-with-uncertainty'

export const galleryRecipes: readonly GalleryRecipe[] = [
  airQualityBands,
  airQualityByCity,
  airQualitySensors,
  applicationsByYear,
  bikeComparison,
  bodyFill,
  budgetLines,
  coffeePriceBars,
  coffeeTastings,
  collectionByGenre,
  dailyReading,
  deliveryTimeByCourier,
  discountByOrderSize,
  distanceRace,
  energyByRegionTimeline,
  energySourcesByIsland,
  focusByHourAndDay,
  foodAndMood,
  fourGroupsOneTrend,
  freeTimeByYear,
  fuelUseBySpeed,
  gardenPlan,
  goalRings,
  gradientBars,
  gradeGauge,
  greenhouseClimate,
  habitCorrelation,
  habitRings,
  harvestByCrop,
  hoursByCourse,
  libraryVisits,
  marketStalls,
  messagesByHour,
  monthlyCosts,
  noiseByRoom,
  openTicketsInOfficeHours,
  outdoorThermometer,
  ovenTemperature,
  pageLoadSteps,
  photosByPlace,
  plannedAndActualHours,
  plantSizeDistribution,
  practiceAndTypingSpeed,
  priceAndVolume,
  priceAverages,
  projectCostForecast,
  projectTopicLinks,
  rainAndRiverFlow,
  rainfallByYear,
  reactionTimeDensity,
  readingByFormat,
  readingGoal,
  releaseConfidence,
  rentRangeByDistrict,
  repeatedIcons,
  rideDistanceAndTime,
  roomBookings,
  roomTemperatureLimits,
  roomTemperatures,
  runningStyles,
  salesByRegionTree,
  savingsGrowth,
  scheduledHours,
  seatsByGroup,
  sensorAccuracy,
  shareOfDay,
  sleepAndExerciseMatrix,
  sleepByWeekday,
  sortedBookLengths,
  spendingByYear,
  stepsByWeekday,
  storageByFolder,
  storageByLibrary,
  studyHoursByLanguage,
  subscriptionCosts,
  sunAndRainDays,
  tasksByEffortAndScore,
  teamHandoffs,
  theaterSeats,
  thermostatSchedule,
  timeByActivity,
  timeOffGroups,
  topRideSpeed,
  topicRanking,
  townGrowthTimeline,
  travelByMode,
  travelSpeed,
  treeHeightAndTrunk,
  visitorsByChannel,
  visitsBetweenDistricts,
  waterIntake,
  weatherByRegion,
  windByHour,
  workRequestsByStage,
  workoutsInTwoSeasons,
  yieldWithUncertainty,
]
