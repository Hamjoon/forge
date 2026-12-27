let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[8].update', function(done) {
    // Create a fresh random instance so the pool state is deterministic
    const rng = node_forge.random.createInstance();
    const pool = rng.pools[8];

    // First update – simple UTF‑8 string
    const msg1 = 'abc';
    const md1 = pool.update(msg1, 'utf8');

    // The message length should equal the UTF‑8 byte length (3)
    assert.strictEqual(md1.messageLength, 3);
    // fullMessageLength is a two‑element array [high, low] representing a 64‑bit length
    // After a single 3‑byte update it should be [0, 3]
    assert.deepStrictEqual(md1.fullMessageLength, [0, 3]);

    // Second update – another UTF‑8 string
    const msg2 = 'defg';
    const md2 = pool.update(msg2, 'utf8');

    // Total length should now be 7 bytes (3 + 4)
    assert.strictEqual(md2.messageLength, 7);
    // fullMessageLength should reflect the cumulative length: [0, 7]
    assert.deepStrictEqual(md2.fullMessageLength, [0, 7]);

    // Ensure the same md object is returned on successive calls
    assert.strictEqual(md1, md2);

    done();
  });
});