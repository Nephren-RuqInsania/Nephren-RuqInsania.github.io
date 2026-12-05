import assert from 'node:assert/strict'
import test from 'node:test'
import { FieldReject } from '../errors.js'
import { createSchema, defineField } from '../schema.js'
import { createParser } from './parser.js'

const pages = { home: '首页', post: '文章' }

const textType = {
  accepts: { kind: 'text' },
  docs: { allowed: '任意字符串', normalize: 'trim()', reject: '非字符串' },
  format: (raw) => (typeof raw === 'string' ? null : 'must be text'),
  parse: (raw) => raw,
  finalize: (value) => value.trim(),
}

const integerType = {
  accepts: { kind: 'integer', min: 0 },
  docs: { allowed: '大于等于 0 的安全整数', normalize: '保留原样', reject: '非安全整数或小于 0' },
  format: (raw) => (Number.isSafeInteger(raw) && raw >= 0 ? null : 'must be an integer >= 0'),
  parse: (raw) => raw,
  finalize: (value) => value,
}

const listType = {
  accepts: { kind: 'text' },
  docs: { allowed: '逗号分隔字符串', normalize: '拆分为数组', reject: '非字符串' },
  format: (raw) => (typeof raw === 'string' ? null : 'must be text'),
  parse: (raw) => raw.split(',').filter(Boolean),
  finalize: (value) => value,
}

function testSchema() {
  return createSchema([
    defineField({ key: 'title', pages: ['home', 'post'], required: true, type: textType }),
    defineField({ key: 'count', pages: ['post'], type: integerType, default: null }),
    defineField({ key: 'tags', pages: ['post'], type: listType, default: () => [] }),
  ], { pages })
}

test('the parser fills defaults in field order', () => {
  const parser = createParser(testSchema())
  assert.deepEqual(parser.parse('post', { title: '  示例  ' }, 'post.md'), {
    title: '示例',
    count: null,
    tags: [],
  })
})

test('the parser reports format failures before parsing', () => {
  const parser = createParser(testSchema())
  assert.throws(
    () => parser.parse('post', { title: '示例', count: 'x' }, 'post.md'),
    { message: 'post.md: count must be an integer >= 0' },
  )
})

test('the parser validates required presence and emptiness after finalize', () => {
  const parser = createParser(testSchema())
  assert.throws(
    () => parser.parse('post', {}, 'post.md'),
    { message: 'post.md: title is required' },
  )
  assert.throws(
    () => parser.parse('post', { title: '   ' }, 'post.md'),
    { message: 'post.md: title must not be empty' },
  )
})

test('null is treated as an absent optional field and as a missing required field', () => {
  const parser = createParser(testSchema())
  assert.equal(parser.parse('post', { title: '示例', count: null }, 'post.md').count, null)
  assert.throws(
    () => parser.parse('post', { title: null }, 'post.md'),
    { message: 'post.md: title is required' },
  )
})

test('function defaults produce a fresh value on every parse', () => {
  const parser = createParser(testSchema())
  const first = parser.parse('post', { title: '示例' }, 'post.md')
  const second = parser.parse('post', { title: '示例' }, 'post.md')
  assert.notEqual(first.tags, second.tags)
  assert.deepEqual(first.tags, [])
})

test('unknown keys fail and known-but-misplaced keys warn', () => {
  const parser = createParser(testSchema())
  assert.throws(
    () => parser.parse('post', { title: '示例', sumary: '拼写错误' }, 'post.md'),
    { message: 'post.md: sumary is not a registered metadata field' },
  )

  const warnings = []
  const original = console.warn
  console.warn = (message) => warnings.push(message)
  try {
    assert.deepEqual(
      parser.parse('home', { title: '首页', count: 3 }, 'home.md'),
      { title: '首页' },
    )
  } finally {
    console.warn = original
  }
  assert.deepEqual(warnings, ['home.md: count is registered but not used on the home page'])
})

test('strictness is configurable per parse call', () => {
  const parser = createParser(testSchema())
  assert.deepEqual(
    parser.parse('home', { title: '首页', count: 3 }, 'home.md', { misplaced: 'ignore' }),
    { title: '首页' },
  )
  assert.throws(
    () => parser.parse('home', { title: '首页', count: 3 }, 'home.md', { misplaced: 'error' }),
    { message: 'home.md: count is not supported on the home page' },
  )
  assert.deepEqual(
    parser.parse('post', { title: '示例', sumary: 'x' }, 'post.md', { unregistered: 'ignore' }),
    { title: '示例', count: null, tags: [] },
  )
})

test('the parser wraps a parser rejection with the field and file', () => {
  const failingType = {
    ...textType,
    parse() {
      throw new FieldReject('cannot be parsed')
    },
  }
  const schema = createSchema([
    defineField({ key: 'title', pages: ['post'], required: true, type: failingType }),
  ], { pages })
  const parser = createParser(schema)
  assert.throws(
    () => parser.parse('post', { title: '示例' }, 'post.md'),
    { message: 'post.md: title cannot be parsed' },
  )
})

test('single-field parsing delegates to the same pipeline', () => {
  const parser = createParser(testSchema())
  assert.equal(parser.parseField('title', { title: '  示例  ' }, 'post.md'), '示例')
  assert.equal(parser.parseField('count', { count: 2 }, 'post.md'), 2)
  assert.throws(() => parser.parseField('missing', {}, 'post.md'), /unknown metadata field: missing/)
})
