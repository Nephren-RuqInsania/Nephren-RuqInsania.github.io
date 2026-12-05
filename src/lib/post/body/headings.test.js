import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { markdownSyntaxPlugins } from '../../markdown/syntax.js'
import { getArticleHeadings, nestArticleHeadings, remarkArticleAnchors } from './headings.js'

test('the outline follows actual Markdown headings, including inline text and Setext headings', () => {
  const source = [
    '# Page title',
    '## 阅读 **笔记**',
    '### [Rust](/) 和 `move`',
    '#### Details',
    '##### Checklist',
    '###### Final check',
    '',
    '```md',
    '## In a code block',
    '```',
    '',
    '> ## In a quote',
    '',
    'Setext heading',
    '--------------',
  ].join('\n')

  const headings = getArticleHeadings(source)
  assert.deepEqual(headings, [
    { id: 'section-阅读-笔记', title: '阅读 笔记', depth: 2 },
    { id: 'section-rust-和-move', title: 'Rust 和 move', depth: 3 },
    { id: 'section-details', title: 'Details', depth: 4 },
    { id: 'section-checklist', title: 'Checklist', depth: 5 },
    { id: 'section-final-check', title: 'Final check', depth: 6 },
    { id: 'section-setext-heading', title: 'Setext heading', depth: 2 },
  ])
  const processor = unified().use(remarkParse).use(markdownSyntaxPlugins).use(remarkArticleAnchors)
  const tree = processor.runSync(processor.parse(source))
  assert.deepEqual(
    tree.children.flatMap((node) => node.data?.hProperties?.id ?? []),
    headings.map(({ id }) => id),
  )
})

test('headings receive unique anchors, even when a generated suffix is already in use', () => {
  const source = '## Install\n### Install-2\n## Install\n## ✦\n## ✧'
  assert.deepEqual(getArticleHeadings(source).map(({ id }) => id), [
    'section-install', 'section-install-2', 'section-install-3', 'section', 'section-2',
  ])
  assert.deepEqual(getArticleHeadings('Only a paragraph.'), [])
})

test('static article HTML supports GitHub-style fragments without replacing existing anchors', () => {
  const source = [
    '# Install',
    '## 3.2 同源特性的探讨',
    '[跳转](#32-同源特性的探讨) 或 [同一节][section]',
    '[section]: #32-同源特性的探讨',
    '## Install',
    '## Section Install',
    '## Main Content',
    '## user-content-fn-note',
  ].join('\n\n')
  const html = renderToStaticMarkup(createElement(Markdown, {
    remarkPlugins: [...markdownSyntaxPlugins, remarkArticleAnchors],
    children: source,
  }))
  const fragment = '32-同源特性的探讨'
  assert.equal([...html.matchAll(/href="#([^"]+)"/g)]
    .filter(([, href]) => decodeURIComponent(href) === fragment).length, 2)
  assert.match(html, /<h2 id="section-3-2-同源特性的探讨"><span id="32-同源特性的探讨"/)
  assert.match(html, /<h2 id="section-install"><span id="install-1"/)
  assert.equal([...html.matchAll(/id="section-install"/g)].length, 1)
  assert.doesNotMatch(html, /id="(?:main-content|user-content-fn-note)"/)
})

test('deeper heading duplicates do not change existing H2 and H3 anchors', () => {
  const source = '#### Install\n## Install\n### Install-2\n###### Install'
  assert.deepEqual(getArticleHeadings(source).map(({ id }) => id), [
    'section-install-3', 'section-install', 'section-install-2', 'section-install-4',
  ])
})

test('the outline nests under the nearest shallower heading without inventing missing levels', () => {
  const source = '#### Leading\n## First\n### Overview\n##### Step\n###### Check\n##### Alternative\n### Notes\n## Next'
  const [leading, first, next] = nestArticleHeadings(getArticleHeadings(source))
  assert.deepEqual([leading.title, first.title, next.title], ['Leading', 'First', 'Next'])
  assert.deepEqual(first.children.map(({ title }) => title), ['Overview', 'Notes'])
  const [step, alternative] = first.children[0].children
  assert.deepEqual([step.title, alternative.title], ['Step', 'Alternative'])
  assert.deepEqual(step.children.map(({ title }) => title), ['Check'])
})
