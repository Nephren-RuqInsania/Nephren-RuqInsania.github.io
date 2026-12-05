import path from 'node:path'
import { cache } from 'react'
import { metadataParser } from '../metadata/index.js'
import { createPost } from '../post/model.js'
import {
  markdownDirectory,
  readAssetFiles,
  reservedColumns,
  scanColumn,
  scanColumns,
  scanPostCandidates,
  slugPattern,
} from './scan.js'
import { comparePosts } from './sort.js'
import { readSource } from './source.js'

async function readPage(segments, page) {
  const { file, data, content } = await readSource(segments)
  return { metadata: metadataParser.parse(page, data, file), content }
}

async function readPosts(column) {
  const candidates = await scanPostCandidates(column)
  const posts = []
  const sources = new Map()

  for (const candidate of candidates) {
    if (!slugPattern.test(candidate.slug)) {
      throw new Error(`${candidate.sourcePath}: invalid post slug`)
    }

    const existing = sources.get(candidate.slug)
    if (existing) {
      throw new Error(`Duplicate post slug "${candidate.slug}": ${existing} and ${candidate.sourcePath}`)
    }
    sources.set(candidate.slug, candidate.sourcePath)

    const { metadata, content } = await readPage(candidate.segments, 'post')
    if (!metadata.visible) continue

    const assets = candidate.hasAssets ? await readAssetFiles(candidate.assetsDirectory) : []
    posts.push(createPost({
      slug: candidate.slug,
      sourcePath: candidate.sourcePath,
      metadata,
      content,
      assets,
    }))
  }

  return posts.sort(comparePosts)
}

async function readColumn(slug) {
  const column = await scanColumn(slug)
  if (!column) return null

  if (!slugPattern.test(slug) || reservedColumns.has(slug)) {
    throw new Error(`${path.join(markdownDirectory, slug, 'index.md')}: invalid or reserved column slug`)
  }

  const { metadata, content } = await readPage([slug, 'index.md'], 'column')
  const posts = column.hasPosts ? await readPosts(slug) : []

  return { slug, ...metadata, content, posts }
}

export const getHome = cache(async () => {
  const { metadata, content } = await readPage(['home.md'], 'home')
  return { ...metadata, content }
})

export const getColumns = cache(async () => {
  const columns = await Promise.all((await scanColumns()).map(readColumn))
  return columns.filter(Boolean).sort((a, b) => a.slug.localeCompare(b.slug))
})

export async function getColumn(slug) {
  const columns = await getColumns()
  return columns.find((column) => column.slug === slug)
}

export { markdownDirectory }
