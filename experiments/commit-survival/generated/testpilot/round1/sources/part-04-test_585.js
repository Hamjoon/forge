// test/node_forge.test.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge', function () {
  // Simple sanity‑check: generate a random 16‑byte key
  it('should generate a random 16‑byte key', function () {
    const key = forge.random.getBytesSync(16);
    // forge returns a binary string, its length should be 16 bytes
    assert.strictEqual(key.length, 16);
  });

  // More realistic test: encrypt and decrypt a message with AES‑CBC
  