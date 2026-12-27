let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[15].update', function(done) {
        // Grab the 16th entropy pool (index 15)
        const pool = node_forge.random.pools[15];

        // The pool must expose an update function
        assert.strictEqual(typeof pool.update, 'function');

        // 1. Update with a UTF‑8 string
        const ret1 = pool.update('hello world', 'utf8');
        // update returns undefined (it mutates the pool in‑place)
        assert.strictEqual(ret1, undefined);

        // 2. Update with a Buffer (no encoding argument needed)
        const buf = Buffer.from([0x00, 0xFF, 0x7A, 0x13]);
        const ret2 = pool.update(buf);
        assert.strictEqual(ret2, undefined);

        // 3. Ensure that calling update with an unsupported encoding throws
        assert.throws(() => {
            pool.update('test', 'unsupported-encoding');
        }, /unsupported|invalid|encoding/i);

        done();
    });
});