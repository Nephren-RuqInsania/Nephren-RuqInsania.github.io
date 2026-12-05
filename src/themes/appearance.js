import { defaultThemeId, themeIds } from './theme-registry.js'

export const appearanceStorageKey = 'blog-appearance'
export const codeThemeOptions = [
  { id: 'auto', label: '跟随站点主题' },
  { id: 'light', label: 'GitHub Light' },
  { id: 'dark', label: 'GitHub Dark' },
]
export const defaultAppearance = { follow: true, theme: defaultThemeId, codeTheme: 'auto' }

// Start with the static HTML defaults, then apply valid saved preferences before paint.
export const appearanceInit = `try {
  const saved = JSON.parse(localStorage.getItem(${JSON.stringify(appearanceStorageKey)}));
  const { dataset } = document.documentElement;
  if (typeof saved?.follow === 'boolean') dataset.followTheme = String(saved.follow);
  if (${JSON.stringify(themeIds)}.includes(saved?.theme)) {
    dataset.selectedTheme = saved.theme;
  }
  if (${JSON.stringify(codeThemeOptions.map(({ id }) => id))}.includes(saved?.codeTheme)) {
    dataset.codeTheme = saved.codeTheme;
  }
} catch {}`
