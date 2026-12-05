import assert from 'node:assert/strict'
import test from 'node:test'
import { metadataParser, metadataSchema } from './index.js'

const file = 'markdown-blog/notes/posts/example.md'
const parsePost = (data) => metadataParser.parse('post', data, file)

function label(raw) {
  return raw instanceof Date ? raw.toISOString() : String(raw)
}

const cases = {
  title: {
    accept: ['文章标题', '  带空格  '],
    reject: [12, ['标题'], {}],
  },
  date: {
    accept: ['2026-11-24', new Date('2026-11-24T00:00:00Z')],
    reject: ['2026-11-24T00:00:00+08:00', new Date('2026-11-24T00:00:00+08:00'), '2026-1-1', 20261124, null],
  },
  summary: {
    accept: ['摘要', ''],
    reject: [42, ['摘要'], {}],
  },
  author: {
    accept: ['林同学', '  林同学  ', ''],
    reject: [42, ['林同学'], {}],
  },
  'contact-us': {
    accept: ['邮件联系：writer@example.com', '[邮件](mailto:writer@example.com)'],
    reject: [42, ['邮件'], {}],
  },
  sequence: {
    accept: [0, 1, Number.MAX_SAFE_INTEGER],
    reject: [-1, 1.5, '2', null, true, Infinity],
  },
  visible: {
    accept: [true, false],
    reject: ['true', 'false', 1, 0, null],
  },
  theme: {
    accept: ['rust', ' default ', 'starlight-dark'],
    reject: ['', '   ', 'missing', null, 123, ['rust']],
  },
}

test('the schema keeps the field order and page applicability', () => {
  assert.deepEqual(metadataSchema.fieldOrder, [
    'title', 'date', 'summary', 'author', 'contact-us', 'sequence', 'visible', 'theme',
  ])
  assert.deepEqual(metadataSchema.fieldsFor('home').map(({ key }) => key), ['title'])
  assert.deepEqual(metadataSchema.fieldsFor('column').map(({ key }) => key), ['title', 'theme'])
  assert.deepEqual(metadataSchema.fieldsFor('post').map(({ key }) => key), [
    'title', 'date', 'summary', 'author', 'contact-us', 'sequence', 'visible', 'theme',
  ])
})

test('every field checks its registered format cases before parsing', () => {
  for (const field of metadataSchema.fields) {
    const fieldCases = cases[field.key]
    assert.ok(fieldCases, `missing cases for ${field.key}`)

    for (const raw of fieldCases.accept) {
      assert.equal(field.type.format(raw), null, `${field.key} should accept ${label(raw)}`)
      assert.doesNotThrow(() => field.type.parse(raw), `${field.key} should parse ${label(raw)}`)
    }
    for (const raw of fieldCases.reject) {
      assert.equal(
        typeof field.type.format(raw),
        'string',
        `${field.key} should reject ${label(raw)}`,
      )
    }
  }
})

test('a post normalizes every article field together', () => {
  assert.deepEqual(parsePost({
    title: '  示例  ',
    date: '2026-11-24',
    summary: '  摘要  ',
    author: '  林同学  ',
    'contact-us': ' [邮件](mailto:writer@example.com) ',
    sequence: 2,
    visible: false,
    theme: ' rust ',
  }), {
    title: '示例',
    date: '2026-11-24',
    summary: '摘要',
    author: '林同学',
    contactUs: [{ text: '邮件', href: 'mailto:writer@example.com' }],
    sequence: 2,
    visible: false,
    theme: 'rust',
  })
})

test('omitted and null optional fields fall back', () => {
  assert.deepEqual(parsePost({
    title: '示例',
    date: null,
    summary: null,
    author: null,
    'contact-us': null,
    sequence: null,
    visible: null,
    theme: null,
  }), {
    title: '示例',
    date: '',
    summary: '',
    author: '',
    contactUs: [],
    sequence: null,
    visible: true,
    theme: null,
  })
})

test('title is required, non-empty, and textual', () => {
  assert.throws(() => parsePost({}), {
    message: `${file}: title is required`,
  })
  assert.throws(() => parsePost({ title: '   ' }), {
    message: `${file}: title must not be empty`,
  })
  assert.throws(() => parsePost({ title: 12 }), {
    message: `${file}: title must be text`,
  })
})

test('date accepts a quoted day or a YAML date and rejects times', () => {
  assert.equal(parsePost({ title: '示例', date: '2026-11-24' }).date, '2026-11-24')
  assert.equal(parsePost({ title: '示例', date: new Date('2026-11-24T00:00:00Z') }).date, '2026-11-24')
  assert.throws(() => parsePost({ title: '示例', date: '2026-1-1' }), {
    message: `${file}: date must use YYYY-MM-DD`,
  })
  assert.throws(() => parsePost({ title: '示例', date: 20261124 }), {
    message: `${file}: date must use YYYY-MM-DD`,
  })
  assert.throws(() => parsePost({ title: '示例', date: new Date('2026-11-24T00:00:00+08:00') }), {
    message: `${file}: date must be a date without time or timezone; quote it as YYYY-MM-DD`,
  })
})

test('sequence accepts zero and rejects negative, fractional, and textual values', () => {
  assert.equal(parsePost({ title: '示例', sequence: 0 }).sequence, 0)
  for (const sequence of [-1, 1.5, '2', true, Infinity]) {
    assert.throws(() => parsePost({ title: '示例', sequence }), {
      message: `${file}: sequence must be an integer >= 0`,
    })
  }
})

test('visible defaults to true and only accepts booleans', () => {
  assert.equal(parsePost({ title: '示例' }).visible, true)
  assert.equal(parsePost({ title: '示例', visible: false }).visible, false)
  for (const visible of ['false', 'true', 0, 1]) {
    assert.throws(() => parsePost({ title: '示例', visible }), {
      message: `${file}: visible must be a boolean`,
    })
  }
})

test('theme resolves aliases, inherits by omission, and rejects unknown ids', () => {
  assert.equal(parsePost({ title: '示例', theme: ' default ' }).theme, 'vitepress-light')
  assert.equal(parsePost({ title: '示例' }).theme, null)
  assert.throws(() => parsePost({ title: '示例', theme: 'missing' }), {
    message: `${file}: theme unknown value "missing"; choose vitepress-light, rust, starlight-dark, default`,
  })
  assert.throws(() => parsePost({ title: '示例', theme: '' }), {
    message: `${file}: theme must be a non-empty string`,
  })
})

test('a column accepts theme and validates its title', () => {
  assert.deepEqual(
    metadataParser.parse('column', { title: 'Notes', theme: 'default' }, 'markdown-blog/notes/index.md'),
    { title: 'Notes', theme: 'vitepress-light' },
  )
})

test('author and contact-us reject non-text values and keep links', () => {
  assert.deepEqual(parsePost({
    title: '示例',
    author: '林同学',
    'contact-us': '访问 [官网](https://example.com)，或 writer@example.com。',
  }), {
    title: '示例',
    date: '',
    summary: '',
    author: '林同学',
    contactUs: [
      { text: '访问 ' },
      { text: '官网', href: 'https://example.com' },
      { text: '，或 writer@example.com。' },
    ],
    sequence: null,
    visible: true,
    theme: null,
  })

  for (const [field, value] of [['author', ['林同学']], ['contact-us', { email: 'writer@example.com' }]]) {
    assert.throws(() => parsePost({ title: '示例', [field]: value }), {
      message: `${file}: ${field} must be text`,
    })
  }
})

test('home rejects unknown keys and warns about registered fields it does not use', () => {
  assert.throws(
    () => metadataParser.parse('home', { title: '首页', sumary: '拼写错误' }, 'markdown-blog/home.md'),
    { message: 'markdown-blog/home.md: sumary is not a registered metadata field' },
  )

  const warnings = []
  const original = console.warn
  console.warn = (message) => warnings.push(message)
  try {
    assert.deepEqual(
      metadataParser.parse('home', { title: '首页', theme: 'rust' }, 'markdown-blog/home.md'),
      { title: '首页' },
    )
  } finally {
    console.warn = original
  }
  assert.deepEqual(warnings, ['markdown-blog/home.md: theme is registered but not used on the home page'])
})

test('the schema describes the six validation dimensions for every field', () => {
  const rows = metadataSchema.describe()
  assert.equal(rows.length, 8)
  for (const row of rows) {
    assert.ok(row.key)
    assert.ok(Array.isArray(row.pages) && row.pages.length > 0)
    assert.equal(typeof row.required, 'boolean')
    assert.equal(typeof row.allowed, 'string')
    assert.equal(typeof row.normalize, 'string')
    assert.equal(typeof row.reject, 'string')
  }
})
