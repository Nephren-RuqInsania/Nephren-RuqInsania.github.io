import { FieldReject, MetadataError } from '../errors.js'

function defaultValue(field) {
  return typeof field.default === 'function' ? field.default() : field.default
}

function readValue(field, raw, file) {
  const reason = field.type.format(raw)
  if (reason) throw new MetadataError(file, field.key, reason)

  let value
  try {
    value = field.type.parse(raw)
  } catch (error) {
    if (error instanceof FieldReject) throw new MetadataError(file, field.key, error.message)
    throw error
  }

  value = field.type.finalize(value)
  if (field.required && value === '') {
    throw new MetadataError(file, field.key, 'must not be empty')
  }
  return value
}

export function createParser(schema) {
  const known = new Set(schema.fieldOrder)

  function parseField(field, data, file) {
    const raw = data[field.key]
    if (raw === undefined || raw === null) {
      if (field.required) throw new MetadataError(file, field.key, 'is required')
      return defaultValue(field)
    }
    return readValue(field, raw, file)
  }

  function parse(page, data, file, options = {}) {
    const { unregistered = 'error', misplaced = 'warn' } = options
    const active = schema.fieldsFor(page)
    const activeKeys = new Set(active.map((field) => field.key))
    const normalized = {}

    for (const field of active) {
      normalized[field.output] = parseField(field, data, file)
    }

    for (const key of Object.keys(data)) {
      if (activeKeys.has(key)) continue

      if (!known.has(key)) {
        if (unregistered === 'error') {
          throw new MetadataError(file, key, 'is not a registered metadata field')
        }
        if (unregistered === 'warn') {
          console.warn(`${file}: ${key} is not a registered metadata field`)
        }
        continue
      }

      if (misplaced === 'error') {
        throw new MetadataError(file, key, `is not supported on the ${page} page`)
      }
      if (misplaced === 'warn') {
        console.warn(`${file}: ${key} is registered but not used on the ${page} page`)
      }
    }

    return normalized
  }

  return Object.freeze({
    parse,
    parserFor: (page) => (data, file, options) => parse(page, data, file, options),
    parseField: (key, data, file) => parseField(schema.field(key), data, file),
  })
}
