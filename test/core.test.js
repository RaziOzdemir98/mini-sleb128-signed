import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode } from '../src/index.js';

test('encode zero', () => {
  assert.deepEqual(encode(0), [0x00]);
});

test('encode positive small', () => {
  assert.deepEqual(encode(1), [0x01]);
  assert.deepEqual(encode(63), [0x3f]);
  assert.deepEqual(encode(64), [0xc0, 0x00]);
});

test('encode negative small', () => {
  assert.deepEqual(encode(-1), [0x7f]);
  assert.deepEqual(encode(-64), [0x40]);
  assert.deepEqual(encode(-65), [0xbf, 0x7f]);
});

test('encode large positive', () => {
  assert.deepEqual(encode(128), [0x80, 0x01]);
  assert.deepEqual(encode(0x7fffffff), [0xff, 0xff, 0xff, 0xff, 0x07]);
});

test('encode large negative', () => {
  assert.deepEqual(encode(-128), [0x80, 0x7f]);
  assert.deepEqual(encode(-0x80000000), [0x80, 0x80, 0x80, 0x80, 0x78]);
});

test('decode zero', () => {
  assert.equal(decode([0x00]), 0);
});

test('decode positive', () => {
  assert.equal(decode([0x01]), 1);
  assert.equal(decode([0x3f]), 63);
  assert.equal(decode([0xc0, 0x00]), 64);
  assert.equal(decode([0x80, 0x01]), 128);
  assert.equal(decode([0xff, 0xff, 0xff, 0xff, 0x07]), 0x7fffffff);
});

test('decode negative', () => {
  assert.equal(decode([0x7f]), -1);
  assert.equal(decode([0x40]), -64);
  assert.equal(decode([0xbf, 0x7f]), -65);
  assert.equal(decode([0x80, 0x7f]), -128);
  assert.equal(decode([0x80, 0x80, 0x80, 0x80, 0x78]), -0x80000000);
});

test('round-trip random values', () => {
  const values = [0, 1, -1, 63, 64, -64, -65, 127, 128, -128, -129, 8191, 8192, -8192, -8193, 1048575, 1048576, -1048576, -1048577];
  for (const v of values) {
    assert.equal(decode(encode(v)), v);
  }
});

test('decode truncated', () => {
  assert.throws(() => decode([0x80]), /truncated/);
});

test('decode invalid byte', () => {
  assert.throws(() => decode([0x100]), /byte values/);
  assert.throws(() => decode([-1]), /byte values/);
  assert.throws(() => decode([1.5]), /byte values/);
});

test('encode non-integer', () => {
  assert.throws(() => encode(1.5), /safe integer/);
  assert.throws(() => encode('1'), /safe integer/);
});

test('decode overflow', () => {
  // 11 bytes all with continuation, then a final byte that would overflow safe integer
  const bytes = Array(11).fill(0x80);
  bytes.push(0x7f);
  assert.throws(() => decode(bytes), /overflow/);
});
