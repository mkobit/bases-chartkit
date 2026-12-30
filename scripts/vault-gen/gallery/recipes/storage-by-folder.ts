import * as fc from 'fast-check'
import * as R from 'remeda'
import { defineGalleryRecipe } from '../recipe'

const FOLDERS = [
  { path: 'Workstations/Engineering/Build cache', base: 84 },
  { path: 'Workstations/Engineering/Virtual machines', base: 69 },
  { path: 'Workstations/Design/Render assets', base: 105 },
  { path: 'Workstations/Design/Source media', base: 57 },
  { path: 'Research/Climate/Model output', base: 124 },
  { path: 'Research/Climate/Field samples', base: 76 },
  { path: 'Research/Materials/Microscope images', base: 98 },
  { path: 'Research/Materials/Sensor logs', base: 43 },
  { path: 'Services/Platform/Container layers', base: 112 },
  { path: 'Services/Platform/Build artifacts', base: 88 },
  { path: 'Services/Analytics/Event archives', base: 136 },
  { path: 'Services/Analytics/Query cache', base: 53 },
  { path: 'Shared/Media/Training videos', base: 117 },
  { path: 'Shared/Media/Reference photos', base: 63 },
  { path: 'Shared/Documents/Published reports', base: 92 },
  { path: 'Shared/Documents/Working drafts', base: 48 },
] as const

const STORAGE_BY_FOLDER_OPTION = {
  series: [
    {
      upperLabel: { show: true, height: 32, formatter: '{b}', fontSize: 12, fontWeight: 'bold' },
      label: {
        show: true,
        formatter: '{b}\n{c} GB',
        fontSize: 11,
        overflow: 'break',
        padding: [3, 4],
      },
    },
  ],
}

export const storageByFolder = defineGalleryRecipe<readonly number[]>({
  id: 'storage-by-folder',
  sourceIds: ['treemap-show-parent'],
  categories: ['treemap'],
  description: 'Storage by folder with a readable header above each group of child files.',
  notePrefix: 'Storage',
  arbitrary: fc.array(fc.integer({ min: -12, max: 18 }), {
    minLength: FOLDERS.length,
    maxLength: FOLDERS.length,
  }),
  toRows: changes =>
    R.zip(FOLDERS, changes).map(([folder, change]) => ({
      Path: folder.path,
      StorageGB: folder.base + (change ?? 0),
    })),
  view: {
    viewName: 'Storage by folder',
    viewType: 'treemap-chart',
    propBindings: {
      xAxisProp: 'note.Path',
      valueProp: 'note.StorageGB',
    },
    literalOptions: { echartsOption: JSON.stringify(STORAGE_BY_FOLDER_OPTION, null, 2) },
  },
})
