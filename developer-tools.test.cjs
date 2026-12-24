const test = require('node:test');
const assert = require('node:assert/strict');
const { formatJSON, encodeBase64, decodeBase64, encodeURLComponent, decodeURLComponent, epochToUTC } = require('./developer-tools.js');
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

test('URL component encoding preserves Unicode and reserved characters', () => {
  const input = 'a+b & café / नमस्ते';
  assert.equal(encodeURLComponent('a+b &'), 'a%2Bb%20%26');
  assert.equal(decodeURLComponent(encodeURLComponent(input)), input);
  assert.equal(decodeURLComponent('a+b'), 'a+b');
});
test('malformed percent escapes are rejected', () => {
  assert.throws(() => decodeURLComponent('%ZZ'));
  assert.throws(() => decodeURLComponent('%FF'));
});
test('Unix timestamps use explicit units and return UTC', () => {
  assert.equal(epochToUTC('0', 'seconds'), '1970-01-01T00:00:00.000Z');
  assert.equal(epochToUTC('1700000000', 'seconds'), '2023-11-14T22:13:20.000Z');
  assert.equal(epochToUTC('1700000000123', 'milliseconds'), '2023-11-14T22:13:20.123Z');
  assert.equal(epochToUTC('-1', 'seconds'), '1969-12-31T23:59:59.000Z');
});
test('invalid and out-of-range timestamps are rejected', () => {
  for (const input of ['', '1.2', 'abc', '1e3', '9007199254740999', '8640000000001']) {
    assert.throws(() => epochToUTC(input, 'seconds'));
  }
  assert.throws(() => epochToUTC('1', 'minutes'));
});
