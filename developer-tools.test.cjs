const test = require('node:test');
const assert = require('node:assert/strict');
const { formatJSON, encodeBase64, decodeBase64 } = require('./developer-tools.js');
test('JSON pretty-print and minify', () => {
  assert.equal(formatJSON('{"a":1}'), '{\n  "a": 1\n}');
  assert.equal(formatJSON(' { "a": 1 } ', 0), '{"a":1}');
});
test('invalid and empty JSON rejected', () => {
  assert.throws(() => formatJSON('{broken}'));
  assert.throws(() => formatJSON('  '));
});
test('Base64 UTF-8 round trip', () => {
  for (const s of ['', 'hello', 'नमस्ते 🌟', 'a\nb']) assert.equal(decodeBase64(encodeBase64(s)), s);
  assert.equal(encodeBase64('hello'), 'aGVsbG8=');
});
test('invalid Base64 and invalid UTF-8 rejected', () => {
  assert.throws(() => decodeBase64('!bad'));
  assert.throws(() => decodeBase64('/w=='));
});
