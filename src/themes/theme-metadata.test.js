import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveRecommendedTheme } from './theme-metadata.js'

test('an article inherits its column recommendation or overrides it', () => {
  assert.equal(resolveRecommendedTheme(null, null), null)
  assert.equal(resolveRecommendedTheme('rust', null), 'rust')
  assert.equal(resolveRecommendedTheme(null, 'rust'), 'rust')
  assert.equal(resolveRecommendedTheme('rust', 'vitepress-light'), 'vitepress-light')
})
