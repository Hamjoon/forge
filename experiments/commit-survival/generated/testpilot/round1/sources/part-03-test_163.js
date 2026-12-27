let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.gcm.prototype.generateHashTable', function(done) {
    // Helper: convert a Uint8Array to a binary string (forge expects binary strings)
    function bytesToBinary(bytes) {
      return String.fromCharCode.apply(null, bytes);
    }

    // Helper: convert a binary string to a Uint8Array
    function binaryToBytes(str) {
      const arr = new Uint8Array(str.length);
      for (let i = 0; i < str.length; ++i) {
        arr[i] = str.charCodeAt(i);
      }
      return arr;
    }

    // GCM multiplication in GF(2^128) (NIST SP800‑38D)
    function gcmMultiply(aBytes, bBytes) {
      const R = 0xe1; // reduction polynomial constant
      const Z = new Uint8Array(16); // 0^128
      const V = aBytes.slice(); // copy of a

      for (let i = 0; i < 128; ++i) {
        // test the i‑th bit of b (big‑endian)
        const byteIdx = Math.floor(i / 8);
        const bitMask = 0x80 >> (i % 8);
        if (bBytes[byteIdx] & bitMask) {
          for (let j = 0; j < 16; ++j) {
            Z[j] ^= V[j];
          }
        }

        // shift V right by 1 bit
        const lsb = V[15] & 1;
        for (let j = 15; j > 0; --j) {
          V[j] = (V[j] >> 1) | ((V[j - 1] & 1) << 7);
        }
        V[0] >>= 1;
        if (lsb) {
          V[0] ^= R;
        }
      }
      return Z;
    }

    // Convert an integer (0‑255) to a 128‑bit block (binary string)
    function intToBlock(i) {
      const block = new Uint8Array(16);
      block[15] = i; // least‑significant byte holds the integer
      return bytesToBinary(block);
    }

    // Known subkey H (16‑byte value)
    const H = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff');

    // Generate the hash table with 16 bits (256 entries)
    // The GCM implementation in forge builds a table of size 2^(bits/2),
    // so to obtain 256 entries we need bits = 16.
    const bits = 16;
    const table = node_forge.cipher.modes.gcm.prototype.generateHashTable(H, bits);

    // Basic sanity checks
    assert.strictEqual(Array.isArray(table), true, 'result should be an array');
    assert.strictEqual(table.length, 256, 'table should contain 256 entries');

    // Verify a few selected entries against a reference multiplication implementation
    const testIndices = [0, 1, 2, 3, 5, 255];
    testIndices.forEach(idx => {
      const expectedBytes = gcmMultiply(binaryToBytes(H), binaryToBytes(intToBlock(idx)));
      const expectedHex = node_forge.util.bytesToHex(bytesToBinary(expectedBytes));
      const actualHex = node_forge.util.bytesToHex(table[idx]);
      assert.strictEqual(actualHex, expectedHex,
        `hash table entry ${idx} does not match expected multiplication result`);
    });

    done();
  });
});