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
          for (let j = 0```javascript
let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  