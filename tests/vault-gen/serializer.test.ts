import { describe, expect, it } from 'bun:test'
import { YAML } from 'bun'
import { serializeFrontmatter } from '../../scripts/vault-gen/serializer'

describe('serializeFrontmatter', () => {
  it.each([
    ['quotes', 'The "Great" library'],
    ['a backslash before a quote', String.raw`C:\notes\"old"`],
    ['a backslash at the end', 'C:\\notes\\'],
    ['a line break', 'First line\nSecond line'],
    ['a colon', 'Phase: launch'],
  ])('writes text with %s that YAML reads back', (_name, text) => {
    const yaml = serializeFrontmatter({ Text: text }).split('---\n')[1] ?? ''
    expect(YAML.parse(yaml)).toEqual({ Text: text })
  })
})
