export class FieldReject extends Error {
  constructor(message) {
    super(message)
    this.name = 'FieldReject'
  }
}

export class MetadataError extends Error {
  constructor(file, field, reason, options) {
    super(`${file}: ${field ?? 'front matter'} ${reason}`, options)
    this.name = 'MetadataError'
    this.file = file
    this.field = field
    this.reason = reason
  }
}
