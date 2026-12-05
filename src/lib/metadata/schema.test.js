import assert from 'node:assert/strict'
import test from 'node:test'
import { createSchema, defineField } from './schema.js'

const pages = { home: '首页', post: '文章' }

const textType = {
  accepts: { kind: 'text' },
  docs: { allowed: '任意字符串', normalize: 'trim()', reject: '非字符串' },
  format: (raw) => (typeof raw === 'string' ? null : 'must be text'),
  parse: (raw) => raw,
  finalize: (value) => value.trim(),
}

function titleField(overrides = {}) {
  return defineField({
    key: 'title',
    pages: ['home', 'post'],
    required: true,
    type: textType,
    ...overrides,
  })
}

test('the schema rejects duplicate keys and outputs', () => {
  assert.throws(
    () => createSchema([titleField(), titleField()], { pages }),
    /duplicate metadata field: title/,
  )
  assert.throws(
    () => createSchema([titleField(), titleField({ key: 'name', output: 'title' })], { pages }),
    /duplicate metadata output: title/,
  )
})

test('the schema rejects contradictory required and default settings', () => {
  assert.throws(
    () => createSchema([titleField({ default: '' })], { pages }),
    /required field cannot define a default/,
  )
  assert.throws(
    () => createSchema([titleField({ required: false })], { pages }),
    /optional field needs a default/,
  )
})

test('the schema rejects empty or unknown page lists', () => {
  assert.throws(() => createSchema([titleField({ pages: [] })], { pages }), /applies to no page/)
  assert.throws(() => createSchema([titleField({ pages: ['draft'] })], { pages }), /unknown page draft/)
})

test('the schema requires every type stage and documentation', () => {
  assert.throws(
    () => createSchema([titleField({ type: { ...textType, format: undefined } })], { pages }),
    /type must expose format/,
  )
  assert.throws(
    () => createSchema([titleField({ type: { ...textType, parse: undefined } })], { pages }),
    /type must expose parse/,
  )
  assert.throws(
    () => createSchema([titleField({ type: { ...textType, finalize: undefined } })], { pages }),
    /type must expose finalize/,
  )
  assert.throws(
    () => createSchema([titleField({ type: { ...textType, docs: undefined } })], { pages }),
    /type must expose docs/,
  )
})

test('the schema exposes field lookup, page projection, and the validation table', () => {
  const schema = createSchema([titleField()], { pages })
  assert.deepEqual(schema.fieldOrder, ['title'])
  assert.equal(schema.field('title').key, 'title')
  assert.throws(() => schema.field('missing'), /unknown metadata field: missing/)
  assert.deepEqual(schema.fieldsFor('home').map(({ key }) => key), ['title'])
  assert.deepEqual(schema.fieldsFor('post').map(({ key }) => key), ['title'])
  assert.deepEqual(schema.fieldsFor('draft'), [])

  const [row] = schema.describe()
  assert.equal(row.key, 'title')
  assert.equal(row.required, true)
  assert.equal(row.allowed, '任意字符串')
  assert.equal(row.normalize, 'trim()')
  assert.equal(row.reject, '非字符串')
  assert.equal(row.default, undefined)
})
