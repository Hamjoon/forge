let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.hmac.create', function(done) {
        // Known HMAC‑SHA256 test vector (RFC 4231, Test Case 2)
        const key = 'Jefe';
        const data = 'what do ya want for nothing?';
        const expected = '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843';

        const hmac = node_forge.hmac.create();
        hmac.start('sha256', key);
        hmac.update(data);
        const result = hmac.digest().toHex();

        assert.strictEqual(result, expected);
        done();
    });
});