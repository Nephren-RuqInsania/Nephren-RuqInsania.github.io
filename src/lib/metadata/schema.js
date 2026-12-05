export function defineField(spec) {
  return Object.freeze({
    output: spec.key,
    required: false,
    ...spec,
    pages: Object.freeze([...spec.pages]),
  })
}

export function createSchema(fields, { pages }) {
  const keys = new Set()
  const outputs = new Set()

  for (const field of fields) {
    if (keys.has(field.key)) throw new Error(`duplicate metadata field: ${field.key}`)
    if (outputs.has(field.output)) throw new Error(`duplicate metadata output: ${field.output}`)
    if (field.required && field.default !== undefined) {
      throw new Error(`${field.key}: a required field cannot define a default`)
    }
    if (!field.required && field.default === undefined) {
      throw new Error(`${field.key}: an optional field needs a default`)
    }
    if (!field.pages.length) throw new Error(`${field.key}: applies to no page`)
    for (const page of field.pages) {
      if (!Object.hasOwn(pages, page)) throw new Error(`${field.key}: unknown page ${page}`)
    }

    for (const stage of ['format', 'parse', 'finalize']) {
      if (typeof field.type?.[stage] !== 'function') {
        throw new Error(`${field.key}: type must expose ${stage}()`)
      }
    }
    if (!field.type.docs) {
      throw new Error(`${field.key}: type must expose docs for the validation table`)
    }

    keys.add(field.key)
    outputs.add(field.output)
  }

  const fieldsFor = (page) => fields.filter((field) => field.pages.includes(page))
  const field = (key) => {
    const match = fields.find((candidate) => candidate.key === key)
    if (!match) throw new Error(`unknown metadata field: ${key}`)
    return match
  }

  return Object.freeze({
    fields: Object.freeze([...fields]),
    pages: Object.freeze({ ...pages }),
    fieldOrder: Object.freeze(fields.map((entry) => entry.key)),
    fieldsFor,
    field,
    describe: () => fields.map((entry) => ({
      key: entry.key,
      output: entry.output,
      pages: entry.pages,
      required: entry.required,
      allowed: entry.type.docs.allowed,
      normalize: entry.type.docs.normalize,
      default: entry.default,
      reject: entry.type.docs.reject,
      accepts: entry.type.accepts,
    })),
  })
}
