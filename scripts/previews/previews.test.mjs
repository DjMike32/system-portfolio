// Every project card has a preview, and every preview is real, labelled and inside budget.
import { describe, expect, it } from 'vitest'
import { content } from '../../src/content/content'
import { check, readManifest } from './lib.mjs'

describe('previews', () => {
  it('has one manifest entry per project', () => {
    expect(Object.keys(readManifest()).sort()).toEqual(content.projects.map((p) => p.id).sort())
  })

  it('ships every file inside the budget, with its source and provenance', () => {
    expect(check()).toEqual([])
  }, 30_000)
})
