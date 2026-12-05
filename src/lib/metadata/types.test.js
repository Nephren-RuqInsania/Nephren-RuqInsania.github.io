import assert from 'node:assert/strict'
import test from 'node:test'
import { types } from './types.js'

test('text checks format, then trims in finalize', () => {
  const type = types.text()
  assert.equal(type.format('  标题  '), null)
  assert.equal(type.format(42), 'must be text')
  assert.equal(type.parse('  标题  '), '  标题  ')
  assert.equal(type.finalize('  标题  '), '标题')
  assert.equal(types.text({ trim: false }).finalize('  标题  '), '  标题  ')
})

test('day separates format checks from date conversion', () => {
  const type = types.day()
  assert.equal(type.format('2026-11-24'), null)
  assert.equal(type.format(new Date('2026-11-24T00:00:00Z')), null)
  assert.equal(type.format('2026-1-1'), 'must use YYYY-MM-DD')
  assert.equal(
    type.format(new Date('2026-11-24T00:00:00+08:00')),
    'must be a date without time or timezone; quote it as YYYY-MM-DD',
  )
  assert.equal(type.parse(new Date('2026-11-24T00:00:00Z')), '2026-11-24')
  assert.equal(type.parse('2026-11-24'), '2026-11-24')
  assert.equal(type.finalize('2026-11-24'), '2026-11-24')
})

test('boolean checks format and leaves the value alone', () => {
  const type = types.boolean()
  assert.equal(type.format(true), null)
  assert.equal(type.format(false), null)
  assert.equal(type.format('true'), 'must be a boolean')
  assert.equal(type.parse(false), false)
  assert.equal(type.finalize(true), true)
})

test('integer checks the minimum and leaves the value alone', () => {
  const type = types.integer({ min: 2 })
  assert.equal(type.format(2), null)
  assert.equal(type.format(Number.MAX_SAFE_INTEGER), null)
  assert.equal(type.format(1), 'must be an integer >= 2')
  assert.equal(type.format(2.5), 'must be an integer >= 2')
  assert.equal(type.format('2'), 'must be an integer >= 2')
  assert.equal(type.parse(2), 2)
  assert.equal(type.finalize(2), 2)
})

test('enumeration separates membership checks from alias mapping', () => {
  const type = types.enumeration({
    values: ['rust', 'starlight-dark'],
    aliases: { default: 'vitepress-light' },
  })
  assert.equal(type.format(' rust '), null)
  assert.equal(type.format(' default '), null)
  assert.equal(type.format(''), 'must be a non-empty string')
  assert.equal(
    type.format('missing'),
    'unknown value "missing"; choose rust, starlight-dark, default',
  )
  assert.equal(type.parse(' rust '), 'rust')
  assert.equal(type.parse(' default '), 'vitepress-light')
  assert.equal(type.finalize('rust'), 'rust')
})

test('every type exposes the four-part contract', () => {
  for (const type of [
    types.text(),
    types.day(),
    types.boolean(),
    types.integer({ min: 0 }),
    types.enumeration({ values: ['rust'] }),
  ]) {
    assert.equal(typeof type.accepts.kind, 'string')
    assert.equal(typeof type.format, 'function')
    assert.equal(typeof type.parse, 'function')
    assert.equal(typeof type.finalize, 'function')
    assert.equal(typeof type.docs.allowed, 'string')
    assert.equal(typeof type.docs.normalize, 'string')
    assert.equal(typeof type.docs.reject, 'string')
  }
})
