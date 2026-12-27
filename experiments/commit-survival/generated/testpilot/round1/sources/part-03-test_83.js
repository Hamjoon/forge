/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.util.binary.base58.encode / decode (round‑trip & line‑breaks)', function () {
    // Helper to convert a UTF‑8 string to a binary string that forge expects
    const toBinary = (str) => forge.util.encodeUtf8(str);
    const fromBinary = (bin) => forge.util.decodeUtf8(bin);

    // -----------------------------------------------------------------
    // 1️⃣  Round‑trip tests without line breaks
    // -----------------------------------------------------------------
    const testStrings = [
      '',
      'Hello World',
      'The quick brown fox jumps over the lazy dog',
    ];

    testStrings.forEach((original) => {
      // Convert to binary, encode, decode, then back to UTF‑8
      const binary = toBinary(original);
      const encoded = forge.util.binary.base58.encode(binary);
      const decodedBinary = forge.util.binary.base58.decode(encoded);
      const decoded = fromBinary(decodedBinary);

      assert.strictEqual(
        decoded,
        original,
        `Round‑trip failed for "${original}"`
      );
    });

    // -----------------------------------------------------------------
    // 2️⃣  Test the maxline argument – ensure line breaks are inserted
    // -----------------------------------------------------------------
    const longStr = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const maxline = 10; // insert a newline after every 10 characters

    // Encode with line‑breaks (still using binary input)
    const encodedWithLines = forge.util.binary.base58.encode(
      toBinary(longStr),
      maxline
    );

    // Split on newline characters – forge inserts '\n' as the line separator
    const lines = encodedWithLines.spl