import { describe, expect, it } from 'vitest'
import { countWords, slugify } from './index'

describe('utils', () => {
  it('makes slugs', () => {
    expect(slugify('  Hello, World! 2026 ')).toBe('hello-world-2026')
  })

  it('counts words', () => {
    expect(countWords('')).toBe(0)
    expect(countWords('one two\nthree')).toBe(3)
  })
})
