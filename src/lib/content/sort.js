export function comparePosts(a, b) {
  const aSequence = a.sequence ?? Infinity
  const bSequence = b.sequence ?? Infinity
  if (aSequence !== bSequence) return aSequence - bSequence

  return b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)
}
