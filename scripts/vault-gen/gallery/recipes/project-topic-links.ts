import * as fc from 'fast-check'
import { defineGalleryRecipe } from '../recipe'

const PROJECTS = [
  'Atlas migration',
  'Beacon refresh',
  'Cedar rollout',
  'Drift cleanup',
  'Ember launch',
  'Field notes',
  'Grove search',
  'Harbor audit',
  'Indigo sync',
  'Juniper cache',
  'Kestrel alerts',
  'Lantern',
] as const

const TOPICS = [
  'Access review',
  'Build pipeline',
  'Data quality',
  'Design system',
  'Incident response',
  'Release planning',
] as const

const PROJECT_TOPIC_LINKS = PROJECTS.flatMap((project, index) => [
  {
    Source: project,
    Target: TOPICS.at(index % TOPICS.length) ?? 'Access review',
    Group: 'Project',
  },
  {
    Target: project,
    Source: TOPICS.at((index + 1) % TOPICS.length) ?? 'Access review',
    Group: 'Topic',
  },
])

export const projectTopicLinks = defineGalleryRecipe<readonly number[]>({
  id: 'project-topic-links',
  sourceIds: ['graph-label-overlap'],
  categories: ['graph'],
  description: 'Project and topic links in a dense graph with overlapping labels hidden.',
  notePrefix: 'Link',
  arbitrary: fc.array(fc.integer({ min: 1, max: 3 }), {
    minLength: PROJECT_TOPIC_LINKS.length,
    maxLength: PROJECT_TOPIC_LINKS.length,
  }),
  toRows: weights =>
    PROJECT_TOPIC_LINKS.map((link, index) => ({
      ...link,
      Strength: weights[index] ?? 1,
    })),
  view: {
    viewName: 'Project and topic links',
    viewType: 'graph-chart',
    propBindings: {
      sourceProp: 'note.Source',
      targetProp: 'note.Target',
      valueProp: 'note.Strength',
      categoryProp: 'note.Group',
    },
    literalOptions: {
      showLegend: true,
      echartsOption: JSON.stringify(
        {
          color: ['#8062cd', '#008b86'],
          series: [
            { force: { repulsion: 185, edgeLength: 140 }, lineStyle: { width: 2, opacity: 0.85 } },
          ],
        },
        null,
        2,
      ),
    },
  },
})
