export function resolveRecommendedTheme(columnTheme, postTheme) {
  return postTheme ?? columnTheme ?? null
}
