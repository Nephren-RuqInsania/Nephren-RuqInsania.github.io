import { FieldReject } from './errors.js'

function text({ trim = true } = {}) {
  return {
    accepts: { kind: 'text' },
    docs: {
      allowed: '任意字符串',
      normalize: trim ? 'trim()' : '保留原样',
      reject: '非字符串',
    },
    format(raw) {
      return typeof raw === 'string' ? null : 'must be text'
    },
    parse(raw) {
      if (typeof raw !== 'string') throw new FieldReject('must be text')
      return raw
    },
    finalize(value) {
      return trim ? value.trim() : value
    },
  }
}

function day() {
  return {
    accepts: { kind: 'date', format: 'YYYY-MM-DD' },
    docs: {
      allowed: 'YAML 日期对象，或 YYYY-MM-DD 字符串',
      normalize: '日期对象转 UTC 后取前 10 位',
      reject: '其他类型、格式不符、带时间或时区',
    },
    format(raw) {
      if (raw instanceof Date) {
        const time = raw.getUTCHours() + raw.getUTCMinutes() + raw.getUTCSeconds() + raw.getUTCMilliseconds()
        return time === 0 ? null : 'must be a date without time or timezone; quote it as YYYY-MM-DD'
      }
      if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return 'must use YYYY-MM-DD'
      }
      return null
    },
    parse(raw) {
      return raw instanceof Date ? raw.toISOString().slice(0, 10) : raw
    },
    finalize(value) {
      return value
    },
  }
}

function boolean() {
  return {
    accepts: { kind: 'boolean' },
    docs: {
      allowed: 'true 或 false',
      normalize: '保留原样',
      reject: '非布尔值',
    },
    format(raw) {
      return typeof raw === 'boolean' ? null : 'must be a boolean'
    },
    parse(raw) {
      return raw
    },
    finalize(value) {
      return value
    },
  }
}

function integer({ min = 0 } = {}) {
  return {
    accepts: { kind: 'integer', min },
    docs: {
      allowed: `大于等于 ${min} 的安全整数`,
      normalize: '保留原样',
      reject: `非安全整数或小于 ${min}`,
    },
    format(raw) {
      return Number.isSafeInteger(raw) && raw >= min ? null : `must be an integer >= ${min}`
    },
    parse(raw) {
      return raw
    },
    finalize(value) {
      return value
    },
  }
}

function enumeration({ values, aliases = {}, docs = {} }) {
  const choices = [...values, ...Object.keys(aliases)]

  return {
    accepts: { kind: 'enum', values: choices },
    docs: {
      allowed: `以下值之一：${choices.join('、')}`,
      normalize: 'trim()',
      reject: '非字符串、空串或未注册值',
      ...docs,
    },
    format(raw) {
      if (typeof raw !== 'string' || !raw.trim()) return 'must be a non-empty string'
      const id = raw.trim()
      return Object.hasOwn(aliases, id) || values.includes(id)
        ? null
        : `unknown value ${JSON.stringify(id)}; choose ${choices.join(', ')}`
    },
    parse(raw) {
      const id = raw.trim()
      return Object.hasOwn(aliases, id) ? aliases[id] : id
    },
    finalize(value) {
      return value
    },
  }
}

export const types = { text, day, boolean, integer, enumeration }
