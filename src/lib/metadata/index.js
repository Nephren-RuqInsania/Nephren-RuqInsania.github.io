import { fields, pageLabels } from './fields.js'
import { createParser } from './runtime/parser.js'
import { createSchema } from './schema.js'

export const metadataSchema = createSchema(fields, { pages: pageLabels })
export const metadataParser = createParser(metadataSchema)

export { FieldReject, MetadataError } from './errors.js'
export { createSchema, defineField } from './schema.js'
export { createParser } from './runtime/parser.js'
export { pageLabels }
