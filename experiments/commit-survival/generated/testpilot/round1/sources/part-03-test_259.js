let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.md.algorithms.sha512.sha224.create', function(done) {
    // Sample data to hash
    const data = 'The quick brown fox jumps over the lazy dog';

    // Compute expected hash using Node's built‑in crypto (which supports sha512-224)
    const crypto = require('crypto');
    const expected = crypto.createHash('sha512-224').update(data).digest('hex');

    // Create the forge SHA‑512/224 message‑digest object
    const mdFactory = node_forge.md.sha512 && node_forge.md.sha512.sha224 && node_forge.md.sha512.sha224.create
      ? node_forge.md.sha512.sha224.create
      : (node_forge.md.algorithms && node_forge.md.algorithms.sha512 && node_forge.md.algorithms.sha512.sha224 && node_forge.md.algorithms.sha512.sha224.create);
    assert.ok(typeof mdFactory === 'function', 'SHA‑512/224 factory not found');

    const md = mdFactory();
    md.update(data);
    const actual = md.digest().toHex();

    // Verify that forge's output matches the crypto output
    assert.strictEqual(actual, expected, 'SHA‑512/224 hash does not match expected value');

    done();
  });
});