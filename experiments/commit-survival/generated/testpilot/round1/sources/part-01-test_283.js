let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.hmac.create', function(done) {
        // Simple HMAC‑SHA256 test vector using a known key and message.
        const key = 'my secret key';
        const message = 'Hello, world!';

        // Create and compute the HMAC using node‑forge.
        const hmac = node_forge.hmac.create();
        hmac.start('sha256', key);
        hmac.update(message);
        const forgeDigestHex = hmac.digest().toHex();

        // Compute the expected value using Node's built‑in crypto module.
        const crypto = require('crypto');
        const expectedHex = crypto.createHmac('sha256', key)
                                 .update(message)
                                 .digest('hex');

        // Verify that both digests match.
        assert.strictEqual(forgeDigestHex, expectedHex);
        done();
    });
});