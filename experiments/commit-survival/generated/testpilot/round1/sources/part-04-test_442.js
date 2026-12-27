/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('should generate two different random byte strings', function () {
    // Use forge's high‑level API which guarantees that the RNG is seeded.
    // getBytesSync returns a binary string (type === 'string') with a
    // non‑zero length.
    const bytes1 = forge.random.getBytesSync(32);
    const bytes2 = forge.random.getBytesSync(32);

    // Ensure we actually got data back.
    assert.ok(bytes1, 'First random byte string should be truthy');
    assert.ok(bytes2, 'Second random byte string should be truthy');

    // Verify the type and length.
    assert.strictEqual(typeof bytes1, 'string', 'Random data should be a string');
    assert.strictEqual(typeof bytes2, 'string', 'Random data should be a string');
    assert.ok(bytes1.length > 0, 'First random string should not be empty');
    assert.ok(bytes2.length > 0, 'Second random string should not be empty');

    // The two values should differ (very high probability).
    assert.notStrictEqual(bytes1, bytes2, 'Two consecutive random strings should not be identical');
  });
});