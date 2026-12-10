import { describe, it, expect } from 'vitest'
import { isValidEmail, isValidPhone } from '@/utils/validation'

describe('isValidEmail', () => {
  it.each(['buyer@example.com', 'first.last+tag@mail.example.co.uk', '  padded@example.com  '])('accepts %s', (v) => {
    expect(isValidEmail(v)).toBe(true)
  })

  it.each(['', 'plain', 'no-at.example.com', 'two@@example.com', 'missing@tld', 'spa ce@example.com'])(
    'rejects "%s"',
    (v) => {
      expect(isValidEmail(v)).toBe(false)
    },
  )
})

describe('isValidPhone', () => {
  it.each(['+49 30 1234567', '(030) 123-45-67', '8 900 123 45 67', '+1.415.555.0100', '1234567'])('accepts %s', (v) => {
    expect(isValidPhone(v)).toBe(true)
  })

  it.each([
    ['letters', 'call me'],
    ['too few digits', '12-34'],
    ['too many digits', '+1234567890123456'],
    ['plus in the middle', '49+301234567'],
    ['empty', ''],
  ])('rejects %s', (_, v) => {
    expect(isValidPhone(v)).toBe(false)
  })
})
