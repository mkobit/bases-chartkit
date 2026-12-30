import * as fc from 'fast-check'
import * as R from 'remeda'
import { toYamlOption } from '../option'
import { defineGalleryRecipe } from '../recipe'

const SENSORS = R.range(0, 16)

const OPTION = toYamlOption({
  dataset: [{ id: 'bases' }],
  legend: { bottom: 4 },
  tooltip: { trigger: 'item' },
  grid: { top: 40, right: 40, bottom: 80, left: 60 },
  xAxis: {
    type: 'value',
    name: 'Temperature (°C)',
    nameLocation: 'middle',
    nameGap: 28,
    scale: true,
  },
  yAxis: { type: 'value', name: 'Humidity (%)', nameLocation: 'middle', nameGap: 40, scale: true },
  series: [
    {
      type: 'custom',
      name: 'Temperature range',
      datasetId: 'bases',
      renderItem: 'chartkit:errorBar',
      itemPayload: { capWidth: 8 },
      itemStyle: { color: '#d9822b' },
      encode: { x: ['note.Temperature low', 'note.Temperature high'], y: 'note.Humidity' },
    },
    {
      type: 'custom',
      name: 'Humidity range',
      datasetId: 'bases',
      renderItem: 'chartkit:errorBar',
      itemPayload: { capWidth: 8 },
      itemStyle: { color: '#3a87c8' },
      encode: { x: 'note.Temperature', y: ['note.Humidity low', 'note.Humidity high'] },
    },
    {
      type: 'scatter',
      name: 'Sensor',
      datasetId: 'bases',
      symbolSize: 9,
      z: 3,
      encode: { x: 'note.Temperature', y: 'note.Humidity', itemName: 'note.Sensor' },
    },
  ],
})

export const sensorAccuracy = defineGalleryRecipe<readonly number[]>({
  id: 'sensor-accuracy',
  sourceIds: ['custom-error-scatter'],
  categories: ['custom', 'scatter'],
  description: 'Each sensor has an uncertainty in the temperature and in the humidity.',
  notePrefix: 'Sensor',
  arbitrary: fc.array(fc.integer({ min: -100, max: 100 }), {
    minLength: 2 * SENSORS.length,
    maxLength: 2 * SENSORS.length,
  }),
  toRows: changes =>
    SENSORS.map(sensor => {
      const temperature =
        Math.round((12 + sensor * 1.35 + (changes[2 * sensor] ?? 0) / 90) * 10) / 10
      const humidity = Math.round(78 - sensor * 2.6 + (changes[2 * sensor + 1] ?? 0) / 16)
      const error = 0.3 + ((sensor * 7) % 5) * 0.16
      return {
        'Sensor': `S${sensor + 1}`,
        'Temperature': temperature,
        'Temperature low': Math.round((temperature - error) * 10) / 10,
        'Temperature high': Math.round((temperature + error) * 10) / 10,
        'Humidity': humidity,
        'Humidity low': humidity - 2 - (sensor % 3),
        'Humidity high': humidity + 2 + (sensor % 4),
      }
    }),
  view: {
    viewName: 'Sensor accuracy',
    viewType: 'echarts',
    propBindings: {},
    literalOptions: { echartsOption: OPTION },
  },
})
