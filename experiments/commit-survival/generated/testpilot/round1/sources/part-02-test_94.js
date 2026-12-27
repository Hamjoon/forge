let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.text.utf16.decode', function(done) {
    // Helper to create a Uint8Array that represents UTF‑16 code units of a string
    function utf16BytesFromString(s) {
      // Create a Uint16Array where each element is the UTF‑16 code unit of the string.
      // This works for BMP characters and surrogate pairs because charCodeAt returns
      // the high surrogate followed by the low surrogate.
      const uint16 = new Uint16Array(s.length);
      for (let i = 0; i < s.length; ++i) {
        uint16[i] = s.charCodeAt(i);
      }
      // Return a Uint8Array view over the same buffer.
      return new Uint8Array(uint16.buffer);
    }

    // Test case 1: simple ASCII string
    const str1 = 'Hello, World!';
    const bytes1 = utf16BytesFromString(str1);
    const decoded1 = node_forge.util.text.utf16.decode(bytes1);
    assert.strictEqual(decoded1, str1, 'ASCII string should decode correctly');

    // Test case 2: string containing characters outside the BMP (surrogate pair)
    const str2 = 'Hello 🌍!';
    const bytes2 = utf16BytesFromString(str2);
    const decoded2 = node_forge.util.text.utf16.decode(bytes2);
    assert.strictEqual(decoded2, str2, 'String with surrogate pair should decode correctly');

    // Test case 3: empty input should return an empty string
    const bytes3 = new Uint8Array(0);
    const decoded3 = node_forge.util.text.utf16.decode(bytes3);
    assert.strictEqual(decoded3, '', 'Empty byte array should decode to empty string');

    done();
  });
});