let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.util.binary.baseN.encode', function() {
    // 1. Invalid alphabet (not a string) should throw TypeError
    assert.throws(() => {
      node_forge.util.binary.baseN.encode(new Uint8Array([1, 2, 3]), 123);
    }, TypeError, '"alphabet" must be a string.');

    // 2. Invalid maxline (not a number) should throw TypeError
    assert.throws(() => {
      node_forge.util.binary.baseN.encode(new Uint8Array([1]), '01', 'not-a-number');
    }, TypeError, '"maxline" must be a number.');

    // 3. Basic binary (base‑2) encoding
    const binAlphabet = '01';
    const input = new Uint8Array([0xFF]); // 255 decimal => '11111111' in binary
    const encoded = node_forge.util.binary.baseN.encode(input, binAlphabet);
    assert.strictEqual(encoded, '11111111');

    // 4. Leading zero handling – each leading zero byte (except the last) should be
    //    represented by the first character of the alphabet.
    const inputWithLeadingZero = new Uint8Array([0x00, 0x01]); // one leading zero byte
    const encodedLeadingZero = node_forge.util.binary.baseN.encode(inputWithLeadingZero, binAlphabet);
    // Expected: one '0' for the leading zero, then binary of 1 => '1'
    assert.strictEqual(encodedLeadingZero, '01');

    // 5. maxline option – output should be split into lines of the given length.
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const data = new Uint8Array([0, 0, 0]); // arbitrary data
    const raw = node_forge.util.binary.baseN.encode(data, alphabet);
    const maxline = 5;
    const withMaxline = node_forge.util.binary.baseN.encode(data, alphabet, maxline);
    const expected = raw.match(new RegExp('.{1,' + maxline + '}', 'g')).join('\r\n');
    assert.strictEqual(withMaxline, expected);
  });
});