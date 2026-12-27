let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.random.pools[16].update', function(done) {
    const pool = node_forge.random.pools[16];
    // verify the update method exists
    assert.strictEqual(typeof pool.update, 'function');

    // get a baseline length (should be unchanged by an empty update)
    const mdBase = pool.update('', undefined);
    const baseLen = mdBase.messageLength;

    // update with a simple ASCII string and check length increment
    const mdAscii = pool.update('abc', undefined);
    assert.strictEqual(mdAscii.messageLength, baseLen + 3, 'ASCII string length should be added');

    // update with a UTF‑8 string containing a multibyte character
    const beforeUtf8 = mdAscii.messageLength;
    const mdUtf8 = pool.update('é', 'utf8'); // 'é' is 2 bytes in UTF‑8
    assert.strictEqual(mdUtf8.messageLength, beforeUtf8 + 2, 'UTF‑8 multibyte character length should be added');

    done();
  });
});