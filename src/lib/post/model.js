export function createPost({ slug, sourcePath, metadata, content, assets }) {
  return {
    slug,
    sourcePath,
    ...metadata,
    content,
    assets,
  }
}
