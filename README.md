# mini-sleb128-signed

Encode and decode signed little-endian base-128 integers (SLEB128) with two's complement sign extension.

```js
import { encode, decode } from 'mini-sleb128-signed';

const bytes = encode(-12345); // [0xc7, 0x9f, 0x7f]
const value = decode(bytes);   // -12345
```

## Why this exists

SLEB128 is the signed counterpart to LEB128, used in DWARF, WebAssembly, and protobuf for compact variable-length integer storage. The tricky part is the sign extension rule: the final byte's bit 6 (0x40) is the sign bit, and a decoder must extend the sign to fill the remaining bits of the integer word. Getting that wrong produces off-by-one errors for values near powers of two (e.g., -64, 63, 64).

This library makes one clear trade-off: it only supports JavaScript safe integers (|value| ≤ 2^53 - 1). It does not attempt to handle arbitrary-precision integers. This keeps the API simple and the implementation fast, and it covers the vast majority of real-world use cases. If you need BigInt support, this is not the library for you.

## Edge cases

The encoder throws a `TypeError` for non-safe-integer inputs. The decoder throws a `TypeError` for invalid byte values and an `Error` for truncated or overflowing encodings. A truncated encoding is one that ends before a byte with the high bit (0x80) cleared. An overflow occurs when the decoded value would exceed `Number.MAX_SAFE_INTEGER`.

## API

### `encode(value: number): number[]`

Encodes a signed integer into an array of bytes (0–255). Throws if `value` is not a safe integer.

### `decode(bytes: number[] | Uint8Array): number`

Decodes an array of SLEB128 bytes back into a signed integer. Throws if the input is not an array-like of bytes, if any byte is outside 0–255, if the encoding is truncated, or if the decoded value exceeds the safe integer range.
