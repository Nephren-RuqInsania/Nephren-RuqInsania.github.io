import { readdir } from 'node:fs/promises'
import path from 'node:path'

export const markdownDirectory = 'markdown-blog'
export const contentDir = path.join(process.cwd(), markdownDirectory)
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const reservedColumns = new Set(['404', '500'])

export async function readAssetFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const relative = `${prefix}${entry.name}`

    if (entry.isDirectory()) {
      files.push(...await readAssetFiles(path.join(directory, entry.name), `${relative}/`))
    } else if (entry.isFile()) {
      files.push(relative)
    } else {
      throw new Error(`${path.join(directory, entry.name)}: assets must be regular files or directories`)
    }
  }

  return files
}

export async function scanPostCandidates(column) {
  const base = [column, 'posts']
  const directory = path.join(contentDir, ...base)
  const entries = await readdir(directory, { withFileTypes: true })
  const candidates = []

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const standalone = entry.isFile() && entry.name.endsWith('.md')
    if (!standalone && !entry.isDirectory()) continue

    const slug = standalone ? entry.name.slice(0, -3) : entry.name
    const segments = standalone ? [...base, entry.name] : [...base, slug, 'index.md']
    const sourcePath = path.join(markdownDirectory, ...segments)
    const postDirectory = path.join(directory, slug)
    let hasAssets = false

    if (!standalone) {
      const postEntries = await readdir(postDirectory, { withFileTypes: true })
      if (!postEntries.some((file) => file.isFile() && file.name === 'index.md')) continue
      hasAssets = postEntries.some((file) => file.isDirectory() && file.name === 'assets')
    }

    candidates.push({
      slug,
      segments,
      sourcePath,
      assetsDirectory: path.join(postDirectory, 'assets'),
      hasAssets,
    })
  }

  return candidates
}

export async function scanColumn(slug) {
  const entries = await readdir(path.join(contentDir, slug), { withFileTypes: true })
  if (!entries.some((entry) => entry.isFile() && entry.name === 'index.md')) return null

  return {
    hasPosts: entries.some((entry) => entry.isDirectory() && entry.name === 'posts'),
  }
}

export async function scanColumns() {
  const entries = await readdir(contentDir, { withFileTypes: true })
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
}
