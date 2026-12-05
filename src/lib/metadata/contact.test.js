import assert from 'node:assert/strict'
import test from 'node:test'
import { parseContact } from './contact.js'

test('a plain contact string stays one text part', () => {
  const text = '邮件联系：writer@example.com'
  assert.deepEqual(parseContact(text), [{ text }])
})

test('inline Markdown links preserve their labels, titles and surrounding text', () => {
  const contact = '访问 [官网](https://example.com/path_(info) "站点")，或发送[邮件](mailto:writer@example.com)。'
  assert.deepEqual(parseContact(contact), [
    { text: '访问 ' },
    { text: '官网', href: 'https://example.com/path_(info)', title: '站点' },
    { text: '，或发送' },
    { text: '邮件', href: 'mailto:writer@example.com' },
    { text: '。' },
  ])
})

test('bare addresses, autolinks, reference links, and unusable links stay as text', () => {
  for (const contact of [
    'writer@example.com https://example.com mailto:writer@example.com',
    '<https://example.com> <writer@example.com> [无效]',
    '[官网][site]\n\n[site]: https://example.com',
    '[邮件联系]()',
    '[不安全](javascript:alert(1))',
    '`[邮件](mailto:writer@example.com)`',
    '![头像](https://example.com/avatar.png)',
  ]) {
    assert.deepEqual(parseContact(contact), [{ text: contact }])
  }
})

test('an empty contact string has no parts', () => {
  assert.deepEqual(parseContact(''), [])
})
