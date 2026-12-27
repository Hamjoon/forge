let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.des.Algorithm.prototype.initialize', function(done) {
    // Create an instance of the Algorithm prototype and set a 3DES name.
    const alg = Object.create(node_forge.des.Algorithm.prototype);
    alg.name = '3DES-CBC';

    // ---- Valid key (24 bytes) -------------------------------------------------
    const validKey = '123456789012345678901234'; // 24 characters → 24 bytes
    // First initialization should succeed.
    alg.initialize({ key: validKey });
    assert.strictEqual(alg._init, true, 'algorithm should be marked as initialized');
    assert.ok(alg._keys, 'sub‑keys should be generated');

    // Re‑initializing should be a no‑op (early return).
    const keysBefore = alg._keys;
    alg.initialize({ key: validKey });
    assert.strictEqual(alg._keys, keysBefore, 'keys should not be regenerated on second init');

    // ---- Invalid key (not 24 bytes) -------------------------------------------
    const badAlg = Object.create(node_forge.des.Algorithm.prototype);
    badAlg.name = '3DES-CBC';
    const invalidKey = '1234567890123456'; // 16 characters → 16 bytes
    assert.throws(() => {
      badAlg.initialize({ key: invalidKey });
    }, /Invalid Triple-DES key size/);

    done();
  });
});