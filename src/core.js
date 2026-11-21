const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
const MIN_SAFE_INTEGER = Number.MIN_SAFE_INTEGER;

/**
 * Encodes a signed integer into a SLEB128 byte array.
 * @param {number} value - The integer to encode. Must be a safe integer.
 * @returns {number[]} Array of bytes (0-255) representing the SLEB128 encoding.
 */
export function encode(value) {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError('value must be a safe integer');
  }
  const bytes = [];
  let more = true;
  while (more) {
    let byte = value & 0x7f;
    value >>= 7; // arithmetic shift keeps sign
    const signBit = byte & 0x40;
    if ((value === 0 && signBit === 0) || (value === -1 && signBit !== 0)) {
      more = false;
    } else {
      byte |= 0x80;
    }
    bytes.push(byte);
  }
  return bytes;
}

/**
 * Decodes a SLEB128 byte array back into a signed integer.
 * @param {number[]|Uint8Array} bytes - The SLEB128 encoded bytes.
 * @returns {number} The decoded signed integer.
 * @throws {TypeError} If the input is not an array-like of bytes.
 * @throws {Error} If the encoding is truncated (no terminating byte) or overflows safe integer range.
 */
export function decode(bytes) {
  if (!Array.isArray(bytes) && !(bytes instanceof Uint8Array)) {
    throw new TypeError('bytes must be an array or Uint8Array');
  }
  let result = 0;
  let shift = 0;
  let i = 0;
  const len = bytes.length;
  while (i < len) {
    const byte = bytes[i++];
    if (typeof byte !== 'number' || !Number.isInteger(byte) || byte < 0 || byte > 255) {
      throw new TypeError('byte values must be integers between 0 and 255');
    }
    result |= (byte & 0x7f) << shift;
    shift += 7;
    if ((byte & 0x80) === 0) {
      // Sign extend if the sign bit (0x40) is set and we haven't filled the word.
      if (shift < 32 && (byte & 0x40)) {
        result |= -(1 << shift);
      }
      if (!Number.isSafeInteger(result)) {
        throw new Error('decoded value exceeds safe integer range');
      }
      return result;
    }
    if (shift > 53) {
      throw new Error('SLEB128 encoding too long; would overflow safe integer');
    }
  }
  throw new Error('truncated SLEB128 encoding: missing terminating byte');
}
