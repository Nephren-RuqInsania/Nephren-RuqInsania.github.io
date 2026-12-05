import { defaultThemeId, themeIds } from '../../themes/theme-registry.js'
import { inlineLinksType } from './contact.js'
import { defineField } from './schema.js'
import { types } from './types.js'

export const pageLabels = Object.freeze({
  home: '首页',
  column: '专栏',
  post: '文章',
})

export const fields = [
  defineField({
    key: 'title',
    pages: ['home', 'column', 'post'],
    required: true,
    type: types.text(),
  }),
  defineField({
    key: 'date',
    pages: ['post'],
    type: types.day(),
    default: '',
  }),
  defineField({
    key: 'summary',
    pages: ['post'],
    type: types.text(),
    default: '',
  }),
  defineField({
    key: 'author',
    pages: ['post'],
    type: types.text(),
    default: '',
  }),
  defineField({
    key: 'contact-us',
    output: 'contactUs',
    pages: ['post'],
    type: inlineLinksType(),
    default: () => [],
  }),
  defineField({
    key: 'sequence',
    pages: ['post'],
    type: types.integer({ min: 0 }),
    default: null,
  }),
  defineField({
    key: 'visible',
    pages: ['post'],
    type: types.boolean(),
    default: true,
  }),
  defineField({
    key: 'theme',
    pages: ['column', 'post'],
    type: types.enumeration({
      values: themeIds,
      aliases: { default: defaultThemeId },
      docs: { normalize: `trim()；default → ${defaultThemeId}` },
    }),
    default: null,
  }),
]
