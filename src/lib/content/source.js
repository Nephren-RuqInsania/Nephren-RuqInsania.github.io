import { readFile } from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import { MetadataError } from '../metadata/errors.js'
import { contentDir, markdownDirectory } from './scan.js'

export async function readSource(segments) {
  const file = path.join(markdownDirectory, ...segments)
  const source = await readFile(path.join(contentDir, ...segments), 'utf8')

  try {
    const { data, content } = matter(source)
    return { file, data, content }
  } catch (error) {
    throw new MetadataError(file, null, `invalid YAML: ${error.message}`, { cause: error })
  }
}
