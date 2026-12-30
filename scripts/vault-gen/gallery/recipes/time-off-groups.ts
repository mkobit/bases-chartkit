import * as fc from 'fast-check'
import * as R from 'remeda'
import { filterDatasets, toDatasetId, toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const GROUPS = [
  { name: 'Outdoors', color: '#2a7f76', items: ['Hiking', 'Camping', 'Sailing'], base: 9 },
  { name: 'Culture', color: '#7a5bc9', items: ['Museums', 'Concerts'], base: 6 },
  { name: 'Family', color: '#c0752a', items: ['Visits', 'Holidays', 'Home projects'], base: 7 },
] as const
const ITEM_COUNT = R.sumBy(GROUPS, group => group.items.length)

// The inner pie reads the group notes and the outer ring reads the item notes.
// Both use the same order, so each item is outside its group.
const NESTED_PIE_OPTION = toYamlOption({
  dataset: filterDatasets('note.Level', ['Group', 'Item']),
  tooltip: { trigger: 'item' },
  // Gives each item the color of its group.
  visualMap: {
    type: 'piecewise',
    show: false,
    dimension: 'note.Group',
    categories: GROUPS.map(group => group.name),
    inRange: { color: GROUPS.map(group => group.color) },
  },
  series: [
    {
      type: 'pie',
      name: 'Groups',
      datasetId: toDatasetId('Group'),
      radius: [0, '34%'],
      label: {
        position: 'inner',
        color: '#ffffff',
        textBorderColor: '#1c1c1c',
        textBorderWidth: 2,
      },
      labelLine: { show: false },
      encode: { itemName: 'note.Name', value: 'note.Days' },
    },
    {
      type: 'pie',
      name: 'Items',
      datasetId: toDatasetId('Item'),
      radius: ['40%', '64%'],
      padAngle: 1,
      label: { formatter: '{b}: {d}%' },
      encode: { itemName: 'note.Name', value: 'note.Days' },
    },
  ],
})

export const timeOffGroups = defineGalleryRecipe<readonly number[]>({
  id: 'time-off-groups',
  sourceIds: ['pie-nest'],
  categories: ['pie', 'rich'],
  description: 'Days off for each group in an inner pie, and for each item in an outer ring.',
  notePrefix: 'Leave',
  arbitrary: fc.array(fc.integer({ min: -3, max: 5 }), {
    minLength: ITEM_COUNT,
    maxLength: ITEM_COUNT,
  }),
  toRows: changes => {
    const items = GROUPS.flatMap(group => group.items.map(name => ({ group, name })))
    const itemRows = R.zip(items, changes).map(([{ group, name }, change]) => ({
      Level: 'Item',
      Group: group.name,
      Name: name,
      Days: group.base + change,
    }))
    const groupRows = GROUPS.map(group => ({
      Level: 'Group',
      Group: group.name,
      Name: group.name,
      Days: R.sumBy(
        itemRows.filter(row => row.Group === group.name),
        row => row.Days,
      ),
    }))
    return [...groupRows, ...itemRows]
  },
  view: {
    viewName: 'Time off groups',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: NESTED_PIE_OPTION },
  },
})
