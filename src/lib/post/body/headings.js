import { toString } from 'mdast-util-to-string'
import { markdownParser } from '../../markdown/syntax.js'

function articleHeadings(tree) {
  const headings = tree.children.flatMap((node) => {
    if (node.type !== 'heading' || node.depth < 2) return []

    const title = toString(node, { includeHtml: false }).trim()
    return title ? [{ node, title, depth: node.depth }] : []
  })

  // Preserve existing H2 and H3 links when a deeper heading has the same title.
  const anchorOrder = [...headings.filter(({ depth }) => depth <= 3), ...headings.filter(({ depth }) => depth > 3)]
  const usedIds = new Set()
  for (const heading of anchorOrder) {
    const { title } = heading
    const slug = title.normalize('NFC').toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')
    const base = slug ? `section-${slug}` : 'section'
    let id = base
    for (let suffix = 2; usedIds.has(id); suffix += 1) id = `${base}-${suffix}`
    usedIds.add(id)
    heading.id = id
  }
  return headings
}

export function getArticleHeadings(markdown) {
  return articleHeadings(markdownParser.parse(markdown)).map(({ id, title, depth }) => ({ id, title, depth }))
}

export function nestArticleHeadings(headings) {
  const roots = []
  const ancestors = []

  for (const heading of headings) {
    while (ancestors.length && ancestors.at(-1).depth >= heading.depth) ancestors.pop()

    const branch = { ...heading, children: [] }
    const siblings = ancestors.at(-1)?.children ?? roots
    siblings.push(branch)
    ancestors.push(branch)
  }

  return roots
}

export function remarkArticleAnchors() {
  return (tree) => {
    for (const { node, id } of articleHeadings(tree)) {
      node.data ??= {}
      node.data.hProperties = { ...node.data.hProperties, id }
    }
  }
}
