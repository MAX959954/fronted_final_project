// Checkout field rules, kept free of Vue so they can be unit-tested and reused by any future form.

/** Something@something.tld with no spaces. Deliverability is the mail server's job, not the form's. */
export function isValidEmail(value: string): boolean {
  return /^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(value.trim())
}

/**
 * Accepts the ways people actually type phone numbers: "+49 30 1234567", "(030) 123-45-67", "8 900 123 45 67".
 * Only digits, spaces, brackets, dots, dashes and one leading plus are allowed, and the number itself
 * must have 7 to 15 digits (15 is the E.164 maximum).
 */
export function isValidPhone(value: string): boolean {
  const trimmed = value.trim()
  if (!/^[+]?[0-9 ().-]+$/.test(trimmed)) return false
  const digits = trimmed.replace(/[^0-9]/g, '').length
  return digits >= 7 && digits <= 15
}
