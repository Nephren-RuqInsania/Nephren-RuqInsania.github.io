import { toString } from 'mdast-util-to-string'
import { defaultUrlTransform } from 'react-markdown'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { FieldReject } from './errors.js'

const contactParser = unified().use(remarkParse)

function* inlineLinks(node, source) {
  if (node.type === 'link') {
    // CommonMark also uses link nodes for <...> autolinks.
    if (source[node.position.start.offset] === '[') yield node
    return
  }

  for (const child of node.children ?? []) {
    yield* inlineLinks(child, source)
  }
}

export function parseContact(source) {
  if (!source) return []
  if (!source.includes('[')) return [{ text: source }]

  const parts = []
  let cursor = 0
  for (const link of inlineLinks(contactParser.parse(source), source)) {
    const href = defaultUrlTransform(link.url)
    const text = toString(link, { includeHtml: false })
    if (!href || !text.trim()) continue

    const { start, end } = link.position
    if (cursor < start.offset) parts.push({ text: source.slice(cursor, start.offset) })
    parts.push({ text, href, ...(link.title && { title: link.title }) })
    cursor = end.offset
  }

  if (cursor < source.length) parts.push({ text: source.slice(cursor) })
  return parts
}

export function inlineLinksType() {
  return {
    accepts: { kind: 'text', syntax: 'inline-links' },
    docs: {
      allowed: '字符串；仅解析内联 Markdown 链接',
      normalize: 'trim()，解析为文本或链接片段数组',
      reject: '非字符串',
    },
    format(raw) {
      return typeof raw === 'string' ? null : 'must be text'
    },
    parse(raw) {
      if (typeof raw !== 'string') throw new FieldReject('must be text')
      return parseContact(raw.trim())
    },
    finalize(value) {
      return value
    },
  }
}
